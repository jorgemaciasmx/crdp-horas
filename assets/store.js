// Capa de datos de CRDP Horas.
// Dos adaptadores con la misma interfaz:
//  LocalAdapter: modo demo, guarda en localStorage de este navegador.
//  SupabaseAdapter: modo producción, datos compartidos por todo el despacho.
(function () {
  const CFG = window.CRDP_CONFIG;
  const COLS = ["usuarios", "clientes", "proyectos", "finanzas", "horas", "gastos", "mensajes", "bitacora", "ajustes"];
  const KEY = "crdp.db.v1";

  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
  const nowISO = () => new Date().toISOString();

  /* ---------- Adaptador local (demo) ---------- */
  const LocalAdapter = {
    modo: "demo",
    async init() {
      let raw = null;
      try { raw = localStorage.getItem(KEY); } catch (e) {}
      if (raw) { this.data = JSON.parse(raw); COLS.forEach(c => (this.data[c] = this.data[c] || [])); }
      else { this.data = seed(); this.flush(); }
    },
    flush() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { console.warn("No se pudo guardar", e); } },
    async loadAll() { return this.data; },
    async put(col, obj) { this.flush(); return obj; },
    async enviarMensaje(msg) { return { ok: true, demo: true }; },
    async subirArchivo(file, path) {
      if (file.size > 2.5 * 1024 * 1024) throw new Error("En modo demo el PDF debe pesar menos de 2.5 MB.");
      const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
      return { ruta: path, dataUrl };
    },
    async urlArchivo(g) { return g.archivo && g.archivo.dataUrl; },
    reset() { localStorage.removeItem(KEY); }
  };

  /* ---------- Adaptador Supabase (producción) ---------- */
  const SupabaseAdapter = {
    modo: "supabase",
    async init() {
      this.sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
      const { data } = await this.sb.auth.getSession();
      this.session = data.session;
    },
    async signIn(email, password) {
      const { data, error } = await this.sb.auth.signInWithPassword({ email, password });
      if (error) throw error; this.session = data.session; return data;
    },
    async signUp(email, password) {
      const { data, error } = await this.sb.auth.signUp({ email, password });
      if (error) throw error; this.session = data.session; return data;
    },
    async signOut() { await this.sb.auth.signOut(); this.session = null; },
    async loadAll() {
      const out = {};
      await Promise.all(COLS.map(async c => {
        // Supabase devuelve máximo 1000 filas por consulta: se pagina.
        out[c] = [];
        for (let i = 0; ; i += 1000) {
          const { data, error } = await this.sb.from(c).select("id,data").order("id").range(i, i + 999);
          if (error || !data) break;
          data.forEach(r => out[c].push(Object.assign({}, r.data, { id: r.id })));
          if (data.length < 1000) break;
        }
      }));
      return out;
    },
    async put(col, obj, nuevo) {
      // Alta con insert y edición con update: así las tablas de solo escritura (bitácora) no requieren permiso de lectura.
      const q = this.sb.from(col);
      const { error } = nuevo ? await q.insert({ id: obj.id, data: obj }) : await q.update({ data: obj }).eq("id", obj.id);
      if (error) throw new Error(error.message);
      return obj;
    },
    async enviarMensaje(msg) {
      // La función del servidor guarda el mensaje y lo envía por correo.
      // El destinatario vive como secreto en el servidor, nunca en este código.
      const { data, error } = await this.sb.functions.invoke("enviar-mensaje", { body: msg });
      if (error) throw new Error(error.message);
      return data;
    },
    async subirArchivo(file, path) {
      const { error } = await this.sb.storage.from("facturas").upload(path, file, { upsert: false, contentType: file.type });
      if (error) throw new Error(error.message);
      return { ruta: path };
    },
    async urlArchivo(g) {
      if (!g.archivo) return null;
      const { data } = await this.sb.storage.from("facturas").createSignedUrl(g.archivo.ruta, 600);
      return data && data.signedUrl;
    }
  };

  /* ---------- Store ---------- */
  const Store = {
    db: null, adapter: null,
    async init() {
      this.adapter = CFG.SUPABASE_URL ? SupabaseAdapter : LocalAdapter;
      await this.adapter.init();
      if (this.adapter.modo === "demo") await this.reload();
    },
    async reload() { this.db = await this.adapter.loadAll(); COLS.forEach(c => (this.db[c] = this.db[c] || [])); },
    get modo() { return this.adapter.modo; },
    all(col) { return this.db[col]; },
    get(col, id) { return this.db[col].find(x => x.id === id); },
    async save(col, obj) {
      const t = nowISO();
      if (!obj.id) obj.id = uid();
      if (!obj.creado) obj.creado = t;
      obj.actualizado = t;
      const arr = this.db[col]; const i = arr.findIndex(x => x.id === obj.id);
      if (i >= 0) arr[i] = obj; else arr.push(obj);
      await this.adapter.put(col, obj, i < 0);
      return obj;
    },
    async log(usuarioId, accion, detalle) {
      return this.save("bitacora", { usuarioId, accion, detalle, fecha: nowISO() });
    },
    ajuste(clave, def) { const a = this.db.ajustes.find(x => x.id === clave); return a ? a.valor : def; },
    async setAjuste(clave, valor) { return this.save("ajustes", { id: clave, valor }); },
    uid
  };
  window.Store = Store;

  /* ---------- Datos de ejemplo ---------- */
  function seed() {
    const db = {}; COLS.forEach(c => (db[c] = []));
    const t = nowISO();
    const mk = (col, o) => { o.id = o.id || uid(); o.creado = o.creado || t; o.actualizado = t; db[col].push(o); return o; };

    const gente = [
      ["Ana Lucía Torres Medina", "Socio"], ["Luis Fernando Ramírez Ochoa", "Socio"],
      ["Mariana Gómez Salas", "Gerente"], ["Carlos Pérez Villaseñor", "Gerente"],
      ["Sofía Herrera Campos", "Senior"], ["Diego Morales Ibarra", "Senior"],
      ["Valeria Cruz Medrano", "Staff"], ["Jorge Navarro Ruiz", "Staff"], ["Andrea Lozano Fierro", "Staff"],
      ["Paola Ruiz Contreras", "Especialista administrativo"]
    ].map(([nombre, puesto]) => mk("usuarios", { nombre, puesto, demo: true }));

    const empresas = ["Empresa A", "Empresa B", "Empresa C", "Empresa D", "Empresa E", "Empresa F"]
      .map((n, i) => mk("clientes", { nombre: n, rfc: "EMP" + (200101 + i) + "AB" + i, tipo: "cliente", archivado: false }));
    const interno = mk("clientes", { nombre: "CRDP interno", rfc: "", tipo: "administrativo", archivado: false });

    const defs = [
      [0, "Contabilidad mensual 2026", 240, 330000], [0, "Declaración anual 2025", 220, 290000],
      [1, "Contabilidad mensual 2026", 240, 320000], [1, "Revisión de precios de transferencia", 200, 300000],
      [2, "Dictamen fiscal 2025", 340, 380000], [2, "Contabilidad mensual 2026", 220, 260000],
      [3, "Devolución de IVA", 110, 150000], [3, "Contabilidad mensual 2026", 230, 290000],
      [4, "Due diligence fiscal", 280, 420000], [5, "Contabilidad mensual 2026", 200, 240000]
    ];
    const proys = defs.map(([ci, nombre, ph, precio]) => {
      const p = mk("proyectos", { clienteId: empresas[ci].id, nombre, categoria: "cliente", estado: "activo", presupuestoHoras: ph });
      mk("finanzas", { id: p.id, precio, presupuestoCosto: Math.round(ph * 900) });
      return p;
    });
    const admin = ["Administración interna", "Capacitación", "Desarrollo de negocio", "Reuniones internas", "Sistemas y procesos"]
      .map(n => mk("proyectos", { clienteId: interno.id, nombre: n, categoria: "administrativo", estado: "activo", presupuestoHoras: 0 }));

    // Un proyecto cerrado de ejemplo
    const cerrado = mk("proyectos", { clienteId: empresas[4].id, nombre: "Opinión de cumplimiento 2025", categoria: "cliente", estado: "cerrado", presupuestoHoras: 20, cerradoEn: "2026-10-31T19:00:00.000Z", cerradoPor: gente[0].id });
    mk("finanzas", { id: cerrado.id, precio: 18000, presupuestoCosto: 14000 });

    // Horas de las últimas 6 semanas (generador determinista)
    let s = 7; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const hoy = new Date(); hoy.setHours(12, 0, 0, 0);
    const pesos = proys.map((p, i) => (i === 4 ? 3.2 : i === 8 ? 2.4 : 1));
    const pick = () => { const tot = pesos.reduce((a, b) => a + b, 0); let r = rnd() * tot; for (let i = 0; i < proys.length; i++) { r -= pesos[i]; if (r <= 0) return proys[i]; } return proys[0]; };
    for (let d = 42; d >= 1; d--) {
      const f = new Date(hoy); f.setDate(f.getDate() - d);
      const dow = f.getDay(); if (dow === 0 || dow === 6) continue;
      const fecha = f.toISOString().slice(0, 10);
      gente.forEach((u, ui) => {
        if (rnd() < 0.06) return; // día sin carga
        const esAdmin = u.puesto === "Especialista administrativo";
        const socio = u.puesto === "Socio";
        let total = Math.round((6 + rnd() * 3) * 2) / 2;
        const bloques = [];
        const adminH = esAdmin ? total : (socio ? Math.round(total * (0.3 + rnd() * 0.2) * 2) / 2 : (rnd() < 0.35 ? 1 : 0));
        if (adminH) bloques.push([admin[Math.floor(rnd() * admin.length)], adminH]);
        let resto = total - adminH;
        while (resto > 0) { const h = Math.min(resto, Math.round((1 + rnd() * 4) * 2) / 2); bloques.push([pick(), h]); resto -= h; }
        const reg = new Date(f); reg.setHours(17 + Math.floor(rnd() * 3), Math.floor(rnd() * 59));
        bloques.forEach(([p, h]) => {
          const ya = db.horas.find(x => x.usuarioId === u.id && x.proyectoId === p.id && x.fecha === fecha);
          if (ya) { ya.horas += h; return; }
          mk("horas", { usuarioId: u.id, proyectoId: p.id, fecha, horas: h, nota: "", creado: reg.toISOString(), historial: [{ fecha: reg.toISOString(), horas: h }] });
        });
      });
    }
    // Horas del proyecto cerrado
    mk("horas", { usuarioId: gente[4].id, proyectoId: cerrado.id, fecha: "2026-10-20", horas: 6, creado: "2026-10-20T23:10:00.000Z", historial: [] });
    mk("horas", { usuarioId: gente[6].id, proyectoId: cerrado.id, fecha: "2026-10-21", horas: 9, creado: "2026-10-21T23:40:00.000Z", historial: [] });

    mk("gastos", { usuarioId: gente[6].id, fecha: new Date(hoy.getTime() - 3 * 864e5).toISOString().slice(0, 10), categoria: "Transporte", otro: "", monto: 420, proyectoId: proys[0].id, descripcion: "Taxi a oficinas del cliente para cierre mensual", archivo: null, estado: "Enviada" });
    return db;
  }
})();
