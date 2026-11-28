// Función de Supabase: guarda correcciones, sugerencias y reportes, y los envía por correo.
// El correo de destino vive SOLO como secreto del servidor (ADMIN_EMAIL); nunca llega al navegador.
// Secretos necesarios: ADMIN_EMAIL, RESEND_API_KEY, MAIL_FROM. Opcional: ETICA_EMAIL.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const auth = req.headers.get("Authorization") ?? "";
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "No autenticado" }), { status: 401, headers: cors });

    const m = await req.json();
    const anonimo = Boolean(m.anonimo);
    const registro = {
      tipo: String(m.tipo ?? "Mensaje").slice(0, 80),
      anonimo,
      asunto: String(m.asunto ?? "").slice(0, 160),
      cuerpo: String(m.cuerpo ?? "").slice(0, 5000),
      semana: m.semana ?? "", proyecto: m.proyecto ?? "",
      fechaHechos: m.fechaHechos ?? "", lugar: m.lugar ?? "", personas: m.personas ?? "",
      remitente: anonimo ? "" : String(m.remitente ?? ""),
      usuarioId: anonimo ? null : user.id,
      creado: new Date().toISOString(),
    };

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { error } = await admin.from("mensajes").insert({ id: crypto.randomUUID(), data: registro, owner: anonimo ? null : user.id });
    if (error) throw error;

    const esEtica = !/^(Corrección|Sugerencia)/.test(registro.tipo);
    const to = (esEtica && Deno.env.get("ETICA_EMAIL")) || Deno.env.get("ADMIN_EMAIL")!;
    const filas = [
      ["Tipo", registro.tipo], ["Remitente", anonimo ? "Anónimo" : registro.remitente + " (" + user.email + ")"],
      ["Semana", registro.semana], ["Proyecto", registro.proyecto], ["Fecha de los hechos", registro.fechaHechos],
      ["Lugar", registro.lugar], ["Personas involucradas", registro.personas],
    ].filter(([, v]) => v);
    const html = `<div style="font-family:Arial,sans-serif;color:#12263D">
      <h2 style="color:#143A61;margin:0 0 12px">${esc(registro.asunto || registro.tipo)}</h2>
      <table style="border-collapse:collapse;margin-bottom:16px">${filas.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#6A7F96">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`).join("")}</table>
      <div style="white-space:pre-wrap;border-left:3px solid #EF7D00;padding-left:12px">${esc(registro.cuerpo)}</div>
      <p style="color:#6A7F96;font-size:12px;margin-top:20px">Enviado desde CRDP Horas el ${esc(registro.creado)}.</p></div>`;

    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": "Bearer " + Deno.env.get("RESEND_API_KEY"), "Content-Type": "application/json" },
      body: JSON.stringify({
        from: Deno.env.get("MAIL_FROM"), to: [to],
        subject: "CRDP Horas: " + registro.tipo + (registro.asunto ? ", " + registro.asunto : ""),
        html, ...(anonimo ? {} : { reply_to: user.email }),
      }),
    });
    if (!r.ok) throw new Error("No se pudo enviar el correo: " + (await r.text()));
    return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message ?? e) }), { status: 500, headers: cors });
  }
});
