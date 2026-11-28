/* CRDP Horas: aplicación principal */
(function () {
  "use strict";
  const CFG = window.CRDP_CONFIG;
  const root = document.getElementById("root");
  let me = null;
  let charts = [];
  const UI = { semana: 0, filasExtra: {}, socioTab: "resumen", socioPeriodo: "mes", repPeriodo: "mes", filtroProyCliente: "", filtroProyEstado: "activo" };

  /* ---------- Utilidades ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const r2 = n => Math.round(n * 100) / 100;
  const fH = n => r2(n || 0).toLocaleString("es-MX", { maximumFractionDigits: 2 }) + " h";
  const fN = n => r2(n || 0).toLocaleString("es-MX", { maximumFractionDigits: 2 });
  const fM = n => (n || 0).toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
  const fP = n => (isFinite(n) ? Math.round(n * 100) : 0) + "%";
  const pad = n => String(n).padStart(2, "0");
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const parse = s => new Date(s + "T12:00:00");
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const lunes = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); const w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return x; };
  const hoy = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
  const hoyISO = () => iso(hoy());
  const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  const DIAS_L = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const MESES_L = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const fFecha = s => { const d = parse(s); return DIAS[d.getDay()] + " " + d.getDate() + " " + MESES[d.getMonth()] + " " + d.getFullYear(); };
  const fFechaHora = s => { if (!s) return ""; const d = new Date(s); return d.getDate() + " " + MESES[d.getMonth()] + " " + d.getFullYear() + ", " + pad(d.getHours()) + ":" + pad(d.getMinutes()); };
  const semanaAbierta = fecha => iso(lunes(parse(fecha))) === iso(lunes(hoy()));
  const esLaboral = d => d.getDay() !== 0 && d.getDay() !== 6;
  const finMes = d => new Date(d.getFullYear(), d.getMonth() + 1, 0, 12);
  const PALETA = ["#143A61", "#236EB6", "#EF7D00", "#6A7F96", "#7FA7D3", "#F4B26B", "#A9C3DD", "#B7C6D6", "#3F556E", "#FFCF99"];

  const ICON = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
    left: '<path d="M15 18l-6-6 6-6"/>', right: '<path d="M9 18l6-6-6-6"/>'
  };
  const ic = n => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICON[n] + "</svg>";

  function toast(msg, ms = 4500) {
    const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
    $("#toasts").appendChild(t); setTimeout(() => t.remove(), ms);
  }
  function modal(html, onMount) {
    const bg = document.createElement("div"); bg.className = "modal-bg";
    bg.innerHTML = '<div class="modal">' + html + "</div>";
    document.body.appendChild(bg);
    const close = () => bg.remove();
    bg.addEventListener("click", e => { if (e.target === bg || e.target.closest("[data-close]")) close(); });
    if (onMount) onMount(bg, close);
    return close;
  }
  function confirmar(titulo, texto, boton = "Confirmar") {
    return new Promise(res => {
      modal('<h2>' + esc(titulo) + '</h2><p>' + texto + '</p><div class="m-actions"><button class="btn ghost" data-close>Cancelar</button><button class="btn orange" id="okc">' + esc(boton) + "</button></div>",
        (el, close) => { $("#okc", el).onclick = () => { close(); res(true); }; el.addEventListener("click", e => { if (e.target.closest("[data-close]") || e.target === el) res(false); }); });
    });
  }
  async function sha256(txt) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  }
  function exportar(nombre, hojas) {
    if (!window.XLSX) { toast("No se pudo cargar el exportador de Excel. Revisa tu conexión."); return; }
    const wb = XLSX.utils.book_new();
    Object.entries(hojas).forEach(([n, filas]) => {
      const ws = XLSX.utils.json_to_sheet(filas.length ? filas : [{ "Sin datos": "" }]);
      const cols = Object.keys(filas[0] || { a: 1 }).map(k => ({ wch: Math.max(12, Math.min(48, k.length + 4)) }));
      ws["!cols"] = cols;
      XLSX.utils.book_append_sheet(wb, ws, n.slice(0, 31));
    });
    XLSX.writeFile(wb, nombre + " " + hoyISO() + ".xlsx");
  }
  function chart(id, cfg) {
    const el = document.getElementById(id); if (!el || !window.Chart) return;
    Chart.defaults.font.family = '"Albert Sans", system-ui, sans-serif';
    Chart.defaults.font.weight = 500;
    Chart.defaults.color = "#3F556E";
    cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { boxWidth: 10, boxHeight: 10, useBorderRadius: true, borderRadius: 3 } } } }, cfg.options || {});
    charts.push(new Chart(el, cfg));
  }
  const gridScales = (stacked, money) => ({
    x: { stacked, grid: { display: false } },
    y: { stacked, beginAtZero: true, grid: { color: "#EEF4FA" }, ticks: money ? { callback: v => "$" + (v / 1000).toLocaleString("es-MX") + "k" } : {} }
  });

  /* ---------- Consultas de datos ---------- */
  const tarifas = () => Store.ajuste("tarifas", CFG.TARIFAS_COSTO);
  const jornada = () => Number(Store.ajuste("jornada", CFG.JORNADA_HORAS));
  const horaAlerta = () => Store.ajuste("horaAlerta", CFG.HORA_ALERTA);
  const usuario = id => Store.get("usuarios", id) || { nombre: "Usuario", puesto: "Staff" };
  const proyecto = id => Store.get("proyectos", id);
  const cliente = id => Store.get("clientes", id);
  const finanza = id => Store.get("finanzas", id) || { precio: 0, presupuestoCosto: 0 };
  const nombreProy = p => { const c = cliente(p.clienteId); return (c ? c.nombre : "") + " / " + p.nombre; };
  const tarifaDe = uId => Number(tarifas()[usuario(uId).puesto] || 0);
  const costoEntrada = e => e.horas * tarifaDe(e.usuarioId);
  const horas = (f = {}) => Store.all("horas").filter(e => e.horas > 0
    && (!f.usuarioId || e.usuarioId === f.usuarioId)
    && (!f.proyectoId || e.proyectoId === f.proyectoId)
    && (!f.desde || e.fecha >= f.desde) && (!f.hasta || e.fecha <= f.hasta)
    && (!f.clienteId || (proyecto(e.proyectoId) || {}).clienteId === f.clienteId));
  const suma = arr => arr.reduce((a, e) => a + e.horas, 0);
  const esCliente = e => (proyecto(e.proyectoId) || {}).categoria === "cliente";

  function esperadas(uId, desde, hasta) {
    const u = usuario(uId);
    let ini = parse(desde);
    if (!u.demo && u.creado) { const c = new Date(u.creado); c.setHours(12, 0, 0, 0); if (c > ini) ini = c; }
    let fin = parse(hasta); if (fin > hoy()) fin = hoy();
    let n = 0; for (let d = new Date(ini); d <= fin; d = addDays(d, 1)) if (esLaboral(d)) n++;
    return n * jornada();
  }
  function periodo(clave) {
    const h = hoy(); let desde, hasta = iso(h), nombre;
    if (clave === "semana") { desde = iso(lunes(h)); nombre = "esta semana"; }
    else if (clave === "mes") { desde = iso(new Date(h.getFullYear(), h.getMonth(), 1, 12)); nombre = MESES_L[h.getMonth()] + " " + h.getFullYear(); }
    else if (clave === "mesant") { const a = new Date(h.getFullYear(), h.getMonth() - 1, 1, 12); desde = iso(a); hasta = iso(finMes(a)); nombre = MESES_L[a.getMonth()] + " " + a.getFullYear(); }
    else if (clave === "trim") { const q = Math.floor(h.getMonth() / 3) * 3; desde = iso(new Date(h.getFullYear(), q, 1, 12)); nombre = "trimestre actual"; }
    else if (clave === "anio") { desde = h.getFullYear() + "-01-01"; nombre = "año " + h.getFullYear(); }
    else { desde = "2000-01-01"; nombre = "todo el historial"; }
    return { desde, hasta, nombre };
  }
  function statsProyecto(p) {
    const es = horas({ proyectoId: p.id });
    const h = suma(es); const costo = es.reduce((a, e) => a + costoEntrada(e), 0);
    const f = finanza(p.id);
    const avanceH = p.presupuestoHoras ? h / p.presupuestoHoras : 0;
    const avanceC = f.presupuestoCosto ? costo / f.presupuestoCosto : 0;
    const avance = Math.max(avanceH, avanceC);
    const utilidad = (f.precio || 0) - costo;
    let estado = "ok", etiqueta = "En control";
    if (p.categoria !== "cliente") { estado = "neutral"; etiqueta = "Interno"; }
    else if (avance > 1) { estado = "bad"; etiqueta = "Fuera de presupuesto"; }
    else if (avance >= 0.8) { estado = "warn"; etiqueta = "En riesgo"; }
    return { h, costo, precio: f.precio || 0, presupuestoCosto: f.presupuestoCosto || 0, avance, avanceH, avanceC, utilidad, margen: f.precio ? utilidad / f.precio : 0, estado, etiqueta };
  }
  const proyectosActivos = cat => Store.all("proyectos").filter(p => p.estado === "activo" && (!cat || p.categoria === cat) && !(cliente(p.clienteId) || {}).archivado);

  /* ---------- Arranque ---------- */
  async function boot() {
    try { await Store.init(); }
    catch (e) { root.innerHTML = '<div class="screen-center"><div class="login"><h1>No se pudo iniciar</h1><p>' + esc(e.message) + "</p></div></div>"; return; }
    if (Store.modo === "supabase") {
      if (!Store.adapter.session) return pantallaAcceso();
      await Store.reload();
      me = Store.get("usuarios", Store.adapter.session.user.id);
      if (!me) return pantallaRegistro();
    } else {
      let id = null; try { id = localStorage.getItem("crdp.me"); } catch (e) {}
      me = id && Store.get("usuarios", id);
      if (!me) return pantallaRegistro();
    }
    iniciarApp();
  }
  function iniciarApp() {
    shell();
    window.addEventListener("hashchange", ruta);
    ruta();
    iniciarAlertas();
    if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  function pantallaAcceso() {
    root.innerHTML = `<div class="screen-center"><div class="login">
      <img class="logo" src="assets/img/logo-claro.svg" alt="CRDP">
      <h1>Bienvenido a CRDP Horas</h1><p>Entra con tu correo del despacho.</p>
      <form class="form" id="f">
        <label class="field"><span>Correo</span><input type="email" name="email" required autocomplete="username"></label>
        <label class="field"><span>Contraseña</span><input type="password" name="pass" required minlength="8" autocomplete="current-password"></label>
        <button class="btn" type="submit">Entrar</button>
        <button class="btn ghost" type="button" id="alta">Crear mi cuenta</button>
      </form></div></div>`;
    const f = $("#f");
    f.onsubmit = async e => { e.preventDefault(); try { await Store.adapter.signIn(f.email.value, f.pass.value); boot(); } catch (er) { toast("No se pudo entrar: " + er.message); } };
    $("#alta").onclick = async () => { if (!f.reportValidity()) return; try { await Store.adapter.signUp(f.email.value, f.pass.value); toast("Cuenta creada. Si se te pidió confirmar tu correo, hazlo y vuelve a entrar."); boot(); } catch (er) { toast(er.message); } };
  }

  function pantallaRegistro() {
    const demos = Store.modo === "demo" ? Store.all("usuarios").filter(u => u.demo) : [];
    root.innerHTML = `<div class="screen-center"><div class="login">
      <img class="logo" src="assets/img/logo-claro.svg" alt="CRDP">
      <h1>Configura tu perfil</h1><p>Guardamos tu nombre y cargo una sola vez. Con ellos se identifican tus registros de horas.</p>
      <form class="form" id="f">
        <label class="field"><span>Nombre completo</span><input name="nombre" required minlength="5" placeholder="Nombre y apellidos"></label>
        <label class="field"><span>Cargo</span><select name="puesto" required><option value="">Selecciona tu cargo</option>${CFG.CARGOS.map(c => `<option>${c}</option>`).join("")}</select></label>
        <button class="btn" type="submit">Guardar y entrar</button>
      </form>
      ${demos.length ? `<div class="mt"><p class="muted" style="margin:16px 0 8px">Modo demo: también puedes entrar como un usuario de ejemplo.</p>
        <select id="demoU"><option value="">Usuarios de ejemplo</option>${demos.map(u => `<option value="${u.id}">${esc(u.nombre)}, ${esc(u.puesto)}</option>`).join("")}</select></div>` : ""}
    </div></div>`;
    const f = $("#f");
    f.onsubmit = async e => {
      e.preventDefault();
      const u = { nombre: f.nombre.value.trim(), puesto: f.puesto.value };
      if (Store.modo === "supabase") { u.id = Store.adapter.session.user.id; u.email = Store.adapter.session.user.email; }
      me = await Store.save("usuarios", u);
      await Store.log(me.id, "Alta de usuario", me.nombre + ", " + me.puesto);
      try { localStorage.setItem("crdp.me", me.id); } catch (er) {}
      iniciarApp();
    };
    const d = $("#demoU"); if (d) d.onchange = () => { if (!d.value) return; me = Store.get("usuarios", d.value); try { localStorage.setItem("crdp.me", me.id); } catch (er) {} iniciarApp(); };
  }

  /* ---------- Estructura ---------- */
  const MENU = [
    ["inicio", "Inicio", "home"], ["cargar", "Cargar horas", "clock"], ["historial", "Mi historial", "list"], ["reportes", "Mis reportes", "chart"],
    ["gastos", "Gastos por recuperar", "receipt"], ["correcciones", "Correcciones", "edit"], ["sugerencias", "Sugerencias y reportes", "shield"]
  ];
  function shell() {
    const socio = me.puesto === "Socio";
    root.innerHTML = `<div class="app" id="app">
      <aside class="sidebar">
        <img class="logo" src="assets/img/logo-oscuro.svg" alt="CRDP">
        <nav>${MENU.map(([r, t, i]) => `<a href="#/${r}" data-r="${r}">${ic(i)}<span>${t}</span></a>`).join("")}
          ${socio ? `<div class="sep">Socios</div><a href="#/socios" data-r="socios">${ic("lock")}<span>Dashboard de socios</span></a>` : ""}
        </nav>
        <div class="me"><div class="name">${esc(me.nombre)}</div><div style="color:#B7C6D6">${esc(me.puesto)}${Store.modo === "demo" ? '<span class="demo-flag">demo</span>' : ""}</div>
          <a href="#" id="salir">Cambiar de usuario</a></div>
      </aside>
      <div>
        <div class="topbar"><img src="assets/img/logo-oscuro.svg" alt="CRDP"><button id="burger" aria-label="Menú" style="width:28px">${ic("menu")}</button></div>
        <main class="main" id="view"></main>
      </div></div>`;
    $("#burger").onclick = () => $("#app").classList.toggle("menu-open");
    $("#salir").onclick = async e => {
      e.preventDefault();
      try { localStorage.removeItem("crdp.me"); sessionStorage.removeItem("crdp.socios"); } catch (er) {}
      if (Store.modo === "supabase") await Store.adapter.signOut();
      location.hash = ""; location.reload();
    };
  }
  const VISTAS = {};
  function ruta() {
    const r = (location.hash.replace(/^#\/?/, "") || "inicio").split("?")[0];
    const v = VISTAS[r] ? r : "inicio";
    charts.forEach(c => c.destroy()); charts = [];
    $$(".sidebar nav a").forEach(a => a.classList.toggle("active", a.dataset.r === v));
    $("#app").classList.remove("menu-open");
    const view = $("#view"); view.innerHTML = "";
    VISTAS[v](view);
    window.scrollTo(0, 0);
  }
  const head = (t, sub, acciones = "") => `<div class="page-head"><div><h1>${t}</h1>${sub ? `<p>${sub}</p>` : ""}</div><div class="actions">${acciones}</div></div>`;

  /* ---------- Portada ---------- */
  VISTAS.inicio = view => {
    const h = hoy(), hi = hoyISO();
    const pm = periodo("mes"), ps = periodo("semana");
    const hHoy = suma(horas({ usuarioId: me.id, desde: hi, hasta: hi }));
    const sem = horas({ usuarioId: me.id, ...ps }); const hSem = suma(sem);
    const mes = horas({ usuarioId: me.id, ...pm }); const hMes = suma(mes);
    const espMes = esperadas(me.id, pm.desde, pm.hasta), espSem = esperadas(me.id, ps.desde, ps.hasta);
    const noCarg = Math.max(0, espMes - hMes);
    const hCli = suma(mes.filter(esCliente));
    const clientesMes = new Set(mes.filter(esCliente).map(e => proyecto(e.proyectoId).clienteId)).size;
    const proysMes = new Set(mes.map(e => e.proyectoId)).size;
    const j = jornada();
    const hora = new Date().getHours();
    const saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
    let alerta = "";
    if (esLaboral(h)) {
      if (hHoy === 0) alerta = `<div class="alert warn">${ic("bell")}<div class="a-body"><div class="a-title">Hoy no has registrado horas</div>Tu jornada es de ${j} h. Regístralas antes de cerrar el día; la semana se cierra el domingo y después ya no se pueden modificar.</div><a class="btn orange sm" href="#/cargar">Cargar horas</a></div>`;
      else if (hHoy < j) alerta = `<div class="alert info">${ic("bell")}<div class="a-body"><div class="a-title">Hoy llevas ${fH(hHoy)} de ${j} h</div>Te faltan ${fH(j - hHoy)} por registrar en el día.</div><a class="btn sm" href="#/cargar">Completar</a></div>`;
      else alerta = `<div class="alert ok">${ic("bell")}<div class="a-body"><div class="a-title">Día completo: ${fH(hHoy)} registradas hoy</div>Gracias por mantener tus horas al día.</div></div>`;
    }
    const permiso = ("Notification" in window) && Notification.permission === "default"
      ? `<button class="btn ghost sm" id="notif">${ic("bell")} Activar recordatorio diario</button>` : "";
    view.innerHTML = head(`${saludo}, ${esc(me.nombre.split(" ")[0])}`, `${DIAS_L[h.getDay()]} ${h.getDate()} de ${MESES_L[h.getMonth()]} de ${h.getFullYear()}`, permiso + `<a class="btn orange" href="#/cargar">${ic("plus")} Cargar horas</a>`)
      + alerta
      + `<div class="grid g6">
        <div class="kpi accent"><div class="k-label">Hoy</div><div class="k-value">${fH(hHoy)}</div><div class="k-sub">de ${j} h de jornada</div></div>
        <div class="kpi"><div class="k-label">Esta semana</div><div class="k-value">${fH(hSem)}</div><div class="k-sub">de ${fH(espSem)} esperadas</div></div>
        <div class="kpi"><div class="k-label">Cargadas en el mes</div><div class="k-value">${fH(hMes)}</div><div class="k-sub">${MESES_L[h.getMonth()]}</div></div>
        <div class="kpi ${noCarg > 0 ? "bad" : "ok"}"><div class="k-label">No cargadas en el mes</div><div class="k-value">${fH(noCarg)}</div><div class="k-sub">contra ${fH(espMes)} esperadas</div></div>
        <div class="kpi"><div class="k-label">Clientes atendidos</div><div class="k-value">${clientesMes}</div><div class="k-sub">${proysMes} proyectos en el mes</div></div>
        <div class="kpi"><div class="k-label">Horas a clientes</div><div class="k-value">${fP(hMes ? hCli / hMes : 0)}</div><div class="k-sub">${fH(hCli)} cargables</div></div>
      </div>
      <div class="banner">
        <div><span class="tag">Tu voz cuenta</span><h3>Ayúdanos a construir un mejor lugar de trabajo</h3>
        <p>Envía sugerencias de cualquier tipo sobre el despacho. Si viviste o presenciaste un caso de acoso, abuso, conducta inapropiada o una falta de ética, repórtalo. Puedes hacerlo de forma anónima y confidencial.</p></div>
        <a class="btn orange" href="#/sugerencias">${ic("shield")} Enviar sugerencia o reporte</a>
      </div>
      <div class="grid g3 mt">
        <div class="card span2"><div class="card-head"><h3>Mis últimos 14 días</h3><span class="muted">horas por día</span></div><div class="chart-box"><canvas id="c14"></canvas></div></div>
        <div class="card"><div class="card-head"><h3>Mis horas por cliente</h3><span class="muted">${MESES_L[h.getMonth()]}</span></div><div class="chart-box"><canvas id="cCli"></canvas></div></div>
      </div>`;
    const dias = []; for (let i = 13; i >= 0; i--) dias.push(iso(addDays(h, -i)));
    const porDia = cat => dias.map(d => suma(horas({ usuarioId: me.id, desde: d, hasta: d }).filter(e => (proyecto(e.proyectoId) || {}).categoria === cat)));
    chart("c14", { type: "bar", data: { labels: dias.map(d => { const x = parse(d); return DIAS[x.getDay()] + " " + x.getDate(); }),
      datasets: [{ label: "Clientes", data: porDia("cliente"), backgroundColor: "#143A61", borderRadius: 4 }, { label: "Administrativo", data: porDia("administrativo"), backgroundColor: "#EF7D00", borderRadius: 4 }] },
      options: { scales: gridScales(true) } });
    const pc = {}; mes.forEach(e => { const c = cliente(proyecto(e.proyectoId).clienteId); const n = c.tipo === "administrativo" ? "Administrativo" : c.nombre; pc[n] = (pc[n] || 0) + e.horas; });
    const ent = Object.entries(pc).sort((a, b) => b[1] - a[1]);
    chart("cCli", { type: "doughnut", data: { labels: ent.map(x => x[0]), datasets: [{ data: ent.map(x => r2(x[1])), backgroundColor: PALETA, borderWidth: 2, borderColor: "#fff" }] }, options: { cutout: "62%", plugins: { legend: { position: "bottom" } } } });
    const nb = $("#notif"); if (nb) nb.onclick = async () => { const p = await Notification.requestPermission(); toast(p === "granted" ? "Listo. Recibirás un recordatorio diario a las " + horaAlerta() + "." : "No se activaron las notificaciones."); ruta(); };
  };

  /* ---------- Cargar horas ---------- */
  VISTAS.cargar = view => {
    const ini = addDays(lunes(hoy()), UI.semana * 7);
    const dias = [...Array(7)].map((_, i) => iso(addDays(ini, i)));
    const abierta = UI.semana === 0;
    const hi = hoyISO();
    const mias = horas({ usuarioId: me.id, desde: dias[0], hasta: dias[6] });
    const kSem = dias[0];
    const ids = new Set(mias.map(e => e.proyectoId));
    (UI.filasExtra[kSem] || []).forEach(id => ids.add(id));
    if (abierta && ids.size === 0) {
      const prev = horas({ usuarioId: me.id, desde: iso(addDays(ini, -7)), hasta: iso(addDays(ini, -1)) });
      prev.forEach(e => { const p = proyecto(e.proyectoId); if (p && p.estado === "activo") ids.add(p.id); });
    }
    const filas = [...ids].map(proyecto).filter(Boolean).sort((a, b) => (a.categoria > b.categoria ? 1 : -1) || nombreProy(a).localeCompare(nombreProy(b)));
    const celda = (p, d) => Store.all("horas").find(e => e.usuarioId === me.id && e.proyectoId === p.id && e.fecha === d);
    const lbl = `${ini.getDate()} ${MESES[ini.getMonth()]} al ${addDays(ini, 6).getDate()} ${MESES[addDays(ini, 6).getMonth()]} ${addDays(ini, 6).getFullYear()}`;
    const j = jornada();

    view.innerHTML = head("Cargar horas", "Registra el tiempo dedicado a cada cliente o a trabajo administrativo. Tu semana se puede editar hasta el domingo a las 23:59.")
      + `<div class="card"><div class="card-head"><h3>Registro rápido</h3>${abierta ? '<span class="pill ok">Semana abierta</span>' : '<span class="pill neutral">Solo semana actual</span>'}</div>
        ${abierta ? `<form class="form" id="rapido">
          <div class="grid g4">
            <label class="field"><span>Día</span><select name="fecha">${dias.filter(d => d <= hi).reverse().map(d => `<option value="${d}">${fFecha(d)}${d === hi ? " (hoy)" : ""}</option>`).join("")}</select></label>
            <label class="field"><span>Categoría</span><select name="cat"><option value="cliente">Clientes</option><option value="administrativo">Administrativo</option></select></label>
            <label class="field"><span>Cliente</span><select name="cliente"></select></label>
            <label class="field"><span>Proyecto</span><select name="proyecto" required></select></label>
          </div>
          <div class="grid g4">
            <label class="field"><span>Horas</span><input name="horas" type="number" min="0.25" max="24" step="0.25" required placeholder="0.0"></label>
            <div class="field span2"><span>Atajos</span><div class="chips">${[0.5, 1, 2, 3, 4, 8].map(x => `<button type="button" class="chip" data-h="${x}">${x} h</button>`).join("")}</div></div>
            <div class="field" style="justify-content:flex-end"><button class="btn orange" type="submit">${ic("plus")} Agregar horas</button></div>
          </div>
          <label class="field"><span>Descripción de la actividad (opcional)</span><input name="nota" maxlength="240" placeholder="Por ejemplo: conciliaciones bancarias de octubre"></label>
        </form>` : `<p class="muted" style="margin:0">Esta semana ya está cerrada y es de solo lectura. Si necesitas corregir algo, envía una <a href="#/correcciones">solicitud de corrección</a>.</p>`}
      </div>
      <div class="card"><div class="card-head">
        <div class="week-nav"><button class="btn ghost sm" id="prev">${ic("left")}</button><span class="label">${lbl}</span><button class="btn ghost sm" id="next" ${UI.semana >= 0 ? "disabled" : ""}>${ic("right")}</button>
        ${UI.semana !== 0 ? '<button class="btn ghost sm" id="hoyb">Esta semana</button>' : ""}</div>
        ${abierta ? '<span class="pill ok">Abierta, editable</span>' : '<span class="pill neutral">' + ic("lock").replace("<svg", '<svg width="12" height="12"') + " Cerrada, solo lectura</span>"}
      </div>
      <div class="table-wrap"><table class="sheet"><thead><tr><th class="proj">Proyecto</th>
        ${dias.map(d => { const x = parse(d); return `<th class="day ${d === hi ? "today" : ""}">${DIAS[x.getDay()]}<span class="d">${x.getDate()}</span></th>`; }).join("")}<th class="num">Total</th></tr></thead>
        <tbody>${filas.length ? filas.map(p => {
          const cerrado = p.estado !== "activo";
          return `<tr><td class="proj"><span class="cat-tag ${p.categoria === "cliente" ? "cli" : "adm"}">${p.categoria === "cliente" ? "Cliente" : "Admin"}</span>
            <span class="c">${esc((cliente(p.clienteId) || {}).nombre)}</span><div class="p">${esc(p.nombre)} ${cerrado ? '<span class="pill neutral">cerrado</span>' : ""}</div></td>
            ${dias.map(d => { const e = celda(p, d); const v = e && e.horas ? e.horas : "";
              const dis = !abierta || cerrado || d > hi;
              return `<td class="cell ${d === hi ? "today" : ""}"><input type="number" min="0" max="24" step="0.25" value="${v}" class="${v ? "has" : ""}" data-p="${p.id}" data-d="${d}" ${dis ? "disabled" : ""} title="${e && e.nota ? esc(e.nota) : ""}"></td>`; }).join("")}
            <td class="num" data-tp="${p.id}"></td></tr>`;
        }).join("") : `<tr><td colspan="9" class="empty">Sin horas en esta semana.${abierta ? " Usa el registro rápido o agrega un proyecto a la hoja." : ""}</td></tr>`}</tbody>
        <tfoot><tr><td>Total del día</td>${dias.map(d => `<td class="num" data-td="${d}"></td>`).join("")}<td class="num" id="tsem"></td></tr></tfoot>
      </table></div>
      ${abierta ? `<div class="actions mt"><select id="addP" style="max-width:420px"><option value="">Agregar un proyecto a la hoja</option>
        <optgroup label="Clientes">${proyectosActivos("cliente").sort((a, b) => nombreProy(a).localeCompare(nombreProy(b))).map(p => `<option value="${p.id}">${esc(nombreProy(p))}</option>`).join("")}</optgroup>
        <optgroup label="Administrativo">${proyectosActivos("administrativo").map(p => `<option value="${p.id}">${esc(p.nombre)}</option>`).join("")}</optgroup></select></div>` : ""}
      </div>`;

    const totales = () => {
      let ts = 0;
      dias.forEach(d => { const t = suma(horas({ usuarioId: me.id, desde: d, hasta: d })); ts += t; const c = $(`[data-td="${d}"]`); c.textContent = t ? fN(t) : ""; const dx = parse(d); c.className = "num " + (esLaboral(dx) && d <= hi ? (t >= j ? "full" : "low") : ""); });
      filas.forEach(p => { const c = $(`[data-tp="${p.id}"]`); if (c) c.textContent = fN(suma(horas({ usuarioId: me.id, proyectoId: p.id, desde: dias[0], hasta: dias[6] }))); });
      $("#tsem").textContent = fH(ts);
    };
    totales();

    $$("td.cell input").forEach(inp => inp.addEventListener("change", async () => {
      let v = parseFloat(inp.value); if (isNaN(v) || v < 0) v = 0; v = Math.round(v * 4) / 4;
      const res = await registrar(inp.dataset.p, inp.dataset.d, v, null, true);
      if (!res) { const e = celda(proyecto(inp.dataset.p), inp.dataset.d); inp.value = e && e.horas ? e.horas : ""; return; }
      inp.value = v || ""; inp.classList.toggle("has", v > 0); totales();
    }));
    $("#prev").onclick = () => { UI.semana--; ruta(); };
    $("#next").onclick = () => { if (UI.semana < 0) { UI.semana++; ruta(); } };
    const hb = $("#hoyb"); if (hb) hb.onclick = () => { UI.semana = 0; ruta(); };
    const ap = $("#addP"); if (ap) ap.onchange = () => { if (!ap.value) return; (UI.filasExtra[kSem] = UI.filasExtra[kSem] || []).push(ap.value); ruta(); };

    const f = $("#rapido");
    if (f) {
      const llenarClientes = () => {
        const cat = f.cat.value;
        const cs = Store.all("clientes").filter(c => !c.archivado && (cat === "cliente" ? c.tipo === "cliente" : c.tipo === "administrativo")).sort((a, b) => a.nombre.localeCompare(b.nombre));
        f.cliente.innerHTML = (cat === "cliente" ? '<option value="">Selecciona el cliente</option>' : "") + cs.map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join("");
        f.cliente.disabled = cat !== "cliente";
        llenarProy();
      };
      const llenarProy = () => {
        const ps = proyectosActivos(f.cat.value).filter(p => p.clienteId === f.cliente.value);
        f.proyecto.innerHTML = ps.length ? ps.map(p => `<option value="${p.id}">${esc(p.nombre)}</option>`).join("") : '<option value="">Primero elige un cliente</option>';
      };
      f.cat.onchange = llenarClientes; f.cliente.onchange = llenarProy; llenarClientes();
      $$("[data-h]", f).forEach(b => b.onclick = () => { f.horas.value = b.dataset.h; $$("[data-h]", f).forEach(x => x.classList.toggle("on", x === b)); });
      f.onsubmit = async e => {
        e.preventDefault();
        if (!f.proyecto.value) { toast("Elige un proyecto."); return; }
        const add = Math.round(parseFloat(f.horas.value) * 4) / 4;
        const prev = celda(proyecto(f.proyecto.value), f.fecha.value);
        const ok = await registrar(f.proyecto.value, f.fecha.value, (prev ? prev.horas : 0) + add, f.nota.value.trim(), false);
        if (ok) { toast("Se registraron " + fH(add) + " en " + nombreProy(proyecto(f.proyecto.value)) + "."); ruta(); }
      };
    }
  };

  async function registrar(proyectoId, fecha, valor, nota, reemplazo) {
    const p = proyecto(proyectoId);
    if (!p || p.estado !== "activo") { toast("El proyecto está cerrado; no admite horas."); return false; }
    if (!semanaAbierta(fecha)) { toast("La semana ya está cerrada. Envía una solicitud de corrección."); return false; }
    if (fecha > hoyISO()) { toast("No se pueden registrar horas en días futuros."); return false; }
    if (valor > 24) { toast("Un día no puede tener más de 24 horas."); return false; }
    let e = Store.all("horas").find(x => x.usuarioId === me.id && x.proyectoId === proyectoId && x.fecha === fecha);
    const otras = suma(horas({ usuarioId: me.id, desde: fecha, hasta: fecha }).filter(x => x !== e));
    if (otras + valor > 24) { toast("El total del día superaría 24 horas."); return false; }
    const t = new Date().toISOString();
    const antes = e ? e.horas : 0;
    if (!e) { if (!valor) return true; e = { usuarioId: me.id, proyectoId, fecha, horas: 0, nota: "", historial: [] }; }
    e.horas = valor;
    if (nota) e.nota = e.nota ? e.nota + "; " + nota : nota;
    e.historial = (e.historial || []).concat([{ fecha: t, horas: valor }]);
    try {
      await Store.save("horas", e);
      await Store.log(me.id, reemplazo ? "Modificó horas" : "Registró horas", `${nombreProy(p)}, ${fecha}: ${fN(antes)} h a ${fN(valor)} h`);
    } catch (er) { toast("No se pudo guardar: " + er.message); return false; }
    return true;
  }

  /* ---------- Historial ---------- */
  VISTAS.historial = view => {
    const pm = periodo("mes");
    const st = UI.hist = UI.hist || { desde: pm.desde, hasta: pm.hasta, cliente: "" };
    const clientes = Store.all("clientes").slice().sort((a, b) => a.nombre.localeCompare(b.nombre));
    view.innerHTML = head("Mi historial", "Todo el tiempo que has cargado, con la fecha y hora exactas en que lo registraste.", `<button class="btn ghost" id="xls">${ic("download")} Exportar a Excel</button>`)
      + `<div class="card"><div class="grid g4">
        <label class="field"><span>Desde</span><input type="date" id="hd" value="${st.desde}"></label>
        <label class="field"><span>Hasta</span><input type="date" id="hh" value="${st.hasta}"></label>
        <label class="field"><span>Cliente</span><select id="hc"><option value="">Todos</option>${clientes.map(c => `<option value="${c.id}" ${st.cliente === c.id ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></label>
        <div class="field" style="justify-content:flex-end"><button class="btn" id="hf">Aplicar</button></div></div></div>
      <div class="grid g3 mt" id="hres"></div>
      <div class="card mt"><div class="card-head"><h3>Detalle de registros</h3><a href="#/correcciones">¿Algo incorrecto en una semana cerrada? Solicita una corrección</a></div><div class="table-wrap" id="htab"></div></div>`;
    const pintar = () => {
      const es = horas({ usuarioId: me.id, desde: st.desde, hasta: st.hasta, clienteId: st.cliente }).sort((a, b) => b.fecha.localeCompare(a.fecha) || nombreProy(proyecto(a.proyectoId)).localeCompare(nombreProy(proyecto(b.proyectoId))));
      const tot = suma(es); const cli = suma(es.filter(esCliente));
      const porP = {}; es.forEach(e => { porP[e.proyectoId] = (porP[e.proyectoId] || 0) + e.horas; });
      $("#hres").innerHTML = `<div class="kpi accent"><div class="k-label">Horas en el periodo</div><div class="k-value">${fH(tot)}</div><div class="k-sub">${es.length} registros</div></div>
        <div class="kpi"><div class="k-label">A clientes</div><div class="k-value">${fH(cli)}</div><div class="k-sub">${fP(tot ? cli / tot : 0)} del total</div></div>
        <div class="kpi"><div class="k-label">Administrativo</div><div class="k-value">${fH(tot - cli)}</div><div class="k-sub">${fP(tot ? (tot - cli) / tot : 0)} del total</div></div>
        <div class="card span2" style="margin:0"><h3>Por cliente y proyecto</h3><div class="table-wrap"><table><thead><tr><th>Cliente</th><th>Proyecto</th><th class="num">Horas</th><th class="num">%</th></tr></thead><tbody>
        ${Object.entries(porP).sort((a, b) => b[1] - a[1]).map(([id, h]) => { const p = proyecto(id); return `<tr><td>${esc(cliente(p.clienteId).nombre)}</td><td>${esc(p.nombre)}</td><td class="num">${fN(h)}</td><td class="num">${fP(h / tot)}</td></tr>`; }).join("") || '<tr><td colspan="4" class="empty">Sin registros</td></tr>'}
        </tbody></table></div></div>`;
      $("#htab").innerHTML = `<table><thead><tr><th>Fecha trabajada</th><th>Cliente</th><th>Proyecto</th><th class="num">Horas</th><th>Descripción</th><th>Registrado el</th><th>Última modificación</th><th>Semana</th></tr></thead><tbody>
        ${es.map(e => { const p = proyecto(e.proyectoId); return `<tr><td>${fFecha(e.fecha)}</td><td>${esc(cliente(p.clienteId).nombre)}</td><td>${esc(p.nombre)}</td><td class="num">${fN(e.horas)}</td><td>${esc(e.nota || "")}</td><td>${fFechaHora(e.creado)}</td><td>${fFechaHora(e.actualizado)}</td><td>${semanaAbierta(e.fecha) ? '<span class="pill ok">Abierta</span>' : '<span class="pill neutral">Cerrada</span>'}</td></tr>`; }).join("") || '<tr><td colspan="8" class="empty">Sin registros en el periodo</td></tr>'}
        </tbody></table>`;
      UI.histRows = es;
    };
    pintar();
    $("#hf").onclick = () => { st.desde = $("#hd").value; st.hasta = $("#hh").value; st.cliente = $("#hc").value; pintar(); };
    $("#xls").onclick = () => exportar("Historial de horas " + me.nombre, { Detalle: UI.histRows.map(filaHoras) });
  };
  const filaHoras = e => { const p = proyecto(e.proyectoId); const c = cliente(p.clienteId); const u = usuario(e.usuarioId); const d = parse(e.fecha);
    return { "Colaborador": u.nombre, "Cargo": u.puesto, "Fecha trabajada": e.fecha, "Día": DIAS_L[d.getDay()], "Categoría": p.categoria === "cliente" ? "Clientes" : "Administrativo", "Cliente": c.nombre, "Proyecto": p.nombre, "Horas": r2(e.horas), "Descripción": e.nota || "", "Registrado el": fFechaHora(e.creado), "Última modificación": fFechaHora(e.actualizado), "Cambios": (e.historial || []).length }; };

  /* ---------- Mis reportes ---------- */
  VISTAS.reportes = view => {
    const P = periodo(UI.repPeriodo);
    const es = horas({ usuarioId: me.id, desde: P.desde, hasta: P.hasta });
    const tot = suma(es), cli = suma(es.filter(esCliente)), esp = esperadas(me.id, P.desde, P.hasta);
    const opts = [["semana", "Semana"], ["mes", "Mes"], ["mesant", "Mes anterior"], ["trim", "Trimestre"], ["anio", "Año"]];
    view.innerHTML = head("Mis reportes", "Resumen de tu carga de horas, " + P.nombre + ".",
      `<div class="seg">${opts.map(([k, t]) => `<button data-p="${k}" class="${UI.repPeriodo === k ? "on" : ""}">${t}</button>`).join("")}</div><button class="btn ghost" id="xls">${ic("download")} Exportar a Excel</button>`)
      + `<div class="grid g4">
        <div class="kpi accent"><div class="k-label">Horas cargadas</div><div class="k-value">${fH(tot)}</div><div class="k-sub">de ${fH(esp)} esperadas</div></div>
        <div class="kpi ${esp - tot > 0 ? "bad" : "ok"}"><div class="k-label">Horas no cargadas</div><div class="k-value">${fH(Math.max(0, esp - tot))}</div><div class="k-sub">${fP(esp ? tot / esp : 0)} de cumplimiento</div></div>
        <div class="kpi"><div class="k-label">Horas a clientes</div><div class="k-value">${fH(cli)}</div><div class="k-sub">${fP(tot ? cli / tot : 0)} cargable</div></div>
        <div class="kpi"><div class="k-label">Administrativo</div><div class="k-value">${fH(tot - cli)}</div><div class="k-sub">trabajo interno</div></div></div>
      <div class="grid g2 mt">
        <div class="card"><h3>Horas por semana</h3><div class="chart-box"><canvas id="cw"></canvas></div></div>
        <div class="card"><h3>Horas por cliente</h3><div class="chart-box"><canvas id="cc"></canvas></div></div></div>`;
    $$("[data-p]").forEach(b => b.onclick = () => { UI.repPeriodo = b.dataset.p; ruta(); });
    const sem = {}; es.forEach(e => { const k = iso(lunes(parse(e.fecha))); sem[k] = sem[k] || { c: 0, a: 0 }; sem[k][esCliente(e) ? "c" : "a"] += e.horas; });
    const ks = Object.keys(sem).sort();
    chart("cw", { type: "bar", data: { labels: ks.map(k => { const d = parse(k); return d.getDate() + " " + MESES[d.getMonth()]; }), datasets: [{ label: "Clientes", data: ks.map(k => r2(sem[k].c)), backgroundColor: "#143A61", borderRadius: 4 }, { label: "Administrativo", data: ks.map(k => r2(sem[k].a)), backgroundColor: "#EF7D00", borderRadius: 4 }] }, options: { scales: gridScales(true) } });
    const pc = {}; es.forEach(e => { const n = cliente(proyecto(e.proyectoId).clienteId).nombre; pc[n] = (pc[n] || 0) + e.horas; });
    const ent = Object.entries(pc).sort((a, b) => b[1] - a[1]);
    chart("cc", { type: "bar", data: { labels: ent.map(x => x[0]), datasets: [{ label: "Horas", data: ent.map(x => r2(x[1])), backgroundColor: "#236EB6", borderRadius: 4 }] }, options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, grid: { color: "#EEF4FA" } }, y: { grid: { display: false } } } } });
    $("#xls").onclick = () => {
      const porP = {}; es.forEach(e => { porP[e.proyectoId] = (porP[e.proyectoId] || 0) + e.horas; });
      exportar("Reporte de horas " + me.nombre, {
        Resumen: [{ "Colaborador": me.nombre, "Cargo": me.puesto, "Periodo": P.desde + " a " + P.hasta, "Horas cargadas": r2(tot), "Horas esperadas": r2(esp), "Horas no cargadas": r2(Math.max(0, esp - tot)), "Horas a clientes": r2(cli), "Horas administrativas": r2(tot - cli), "Porcentaje cargable": tot ? r2(cli / tot) : 0 }],
        "Por proyecto": Object.entries(porP).map(([id, h]) => { const p = proyecto(id); return { "Categoría": p.categoria === "cliente" ? "Clientes" : "Administrativo", "Cliente": cliente(p.clienteId).nombre, "Proyecto": p.nombre, "Horas": r2(h) }; }),
        Detalle: es.map(filaHoras)
      });
    };
  };

  /* ---------- Gastos por recuperar ---------- */
  const CAT_GASTO = ["Comida", "Transporte", "Impresiones y papelería", "Otros"];
  const limiteFactura = fecha => { const d = parse(fecha); const a = addDays(d, 10); const f = finMes(d); return iso(a < f ? a : f); };
  VISTAS.gastos = view => {
    const mios = Store.all("gastos").filter(g => g.usuarioId === me.id).sort((a, b) => b.creado.localeCompare(a.creado));
    view.innerHTML = head("Gastos por recuperar", "Solicita el reembolso de gastos hechos para un cliente o proyecto.")
      + `<div class="note"><b>Importante.</b> Adjunta el PDF de la factura emitida a nombre de <b>${esc(CFG.RAZON_SOCIAL)}</b> por cada gasto, a más tardar 10 días después de la fecha del gasto, sin que exceda el último día del mes en que se realizó. Las solicitudes fuera de plazo no se pueden enviar.</div>
      <div class="grid g2 mt"><div class="card"><h3>Nueva solicitud</h3>
        <form class="form" id="fg">
          <div class="grid g2">
            <label class="field"><span>Fecha del gasto</span><input type="date" name="fecha" max="${hoyISO()}" value="${hoyISO()}" required></label>
            <label class="field"><span>Monto total (MXN, IVA incluido)</span><input type="number" name="monto" min="1" step="0.01" required placeholder="0.00"></label>
          </div>
          <div class="grid g2">
            <label class="field"><span>Tipo de gasto</span><select name="categoria" required>${CAT_GASTO.map(c => `<option>${c}</option>`).join("")}</select></label>
            <label class="field" id="otroF" style="display:none"><span>Especifica el gasto</span><input name="otro" maxlength="80" placeholder="Describe el tipo de gasto"></label>
          </div>
          <div class="grid g2">
            <label class="field"><span>Cliente</span><select name="cliente" required><option value="">Selecciona</option>${Store.all("clientes").filter(c => !c.archivado).sort((a, b) => a.nombre.localeCompare(b.nombre)).map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join("")}</select></label>
            <label class="field"><span>Proyecto</span><select name="proyecto" required><option value="">Primero elige un cliente</option></select></label>
          </div>
          <label class="field"><span>Descripción</span><input name="descripcion" required maxlength="240" placeholder="Motivo del gasto"></label>
          <label class="field"><span>Factura en PDF a nombre de ${esc(CFG.RAZON_SOCIAL)}</span><input type="file" name="pdf" accept="application/pdf,.pdf" required></label>
          <div id="plazo" class="muted"></div>
          <button class="btn orange" type="submit">${ic("send")} Enviar solicitud</button>
        </form></div>
        <div class="card"><h3>Mis solicitudes</h3><div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Tipo</th><th>Proyecto</th><th class="num">Monto</th><th>Estado</th></tr></thead><tbody>
          ${mios.map(g => { const p = proyecto(g.proyectoId); return `<tr><td>${fFecha(g.fecha)}</td><td>${esc(g.categoria === "Otros" ? "Otros: " + g.otro : g.categoria)}</td><td>${p ? esc(nombreProy(p)) : ""}</td><td class="num">${fM(g.monto)}</td><td>${pillGasto(g.estado)}</td></tr>`; }).join("") || '<tr><td colspan="5" class="empty">Aún no tienes solicitudes</td></tr>'}
        </tbody></table></div></div></div>`;
    const f = $("#fg");
    f.categoria.onchange = () => { $("#otroF").style.display = f.categoria.value === "Otros" ? "" : "none"; f.otro.required = f.categoria.value === "Otros"; };
    f.cliente.onchange = () => { const ps = Store.all("proyectos").filter(p => p.clienteId === f.cliente.value && p.estado === "activo"); f.proyecto.innerHTML = ps.map(p => `<option value="${p.id}">${esc(p.nombre)}</option>`).join("") || '<option value="">Sin proyectos activos</option>'; };
    const plazo = () => { if (!f.fecha.value) return; const l = limiteFactura(f.fecha.value); const fuera = hoyISO() > l; $("#plazo").innerHTML = fuera ? `<span class="pill bad">Fuera de plazo</span> El límite para esta factura era el ${fFecha(l)}.` : `Fecha límite para enviar esta factura: <b>${fFecha(l)}</b>.`; return !fuera; };
    f.fecha.onchange = plazo; plazo();
    f.onsubmit = async e => {
      e.preventDefault();
      if (!plazo()) { toast("La solicitud está fuera de plazo. Si hay una razón especial, escríbenos desde Correcciones."); return; }
      const file = f.pdf.files[0];
      if (!file || !/pdf$/i.test(file.type || file.name)) { toast("Adjunta la factura en formato PDF."); return; }
      const btn = f.querySelector("button[type=submit]"); btn.disabled = true;
      try {
        const id = Store.uid();
        const archivo = await Store.adapter.subirArchivo(file, me.id + "/" + id + ".pdf");
        archivo.nombre = file.name;
        const g = await Store.save("gastos", { id, usuarioId: me.id, fecha: f.fecha.value, categoria: f.categoria.value, otro: f.otro.value.trim(), monto: Number(f.monto.value), proyectoId: f.proyecto.value, descripcion: f.descripcion.value.trim(), archivo, estado: "Enviada" });
        await Store.log(me.id, "Solicitud de reembolso", `${fM(g.monto)}, ${g.categoria}, ${nombreProy(proyecto(g.proyectoId))}`);
        toast("Solicitud enviada. Administración la revisará."); ruta();
      } catch (er) { toast("No se pudo enviar: " + er.message); btn.disabled = false; }
    };
  };
  const pillGasto = s => `<span class="pill ${s === "Pagada" || s === "Aprobada" ? "ok" : s === "Rechazada" ? "bad" : "blue"}">${esc(s)}</span>`;

  /* ---------- Mensajes a administración ---------- */
  async function enviarMensaje(m) {
    m.creado = new Date().toISOString();
    if (!m.anonimo) { m.usuarioId = me.id; m.remitente = me.nombre + ", " + me.puesto; }
    if (Store.modo === "demo") { await Store.save("mensajes", m); return; }
    await Store.adapter.enviarMensaje(m);
    if (!m.anonimo) Store.all("mensajes").push(m);
  }

  VISTAS.correcciones = view => {
    const semanas = []; for (let i = 1; i <= 12; i++) { const l = addDays(lunes(hoy()), -7 * i); semanas.push(iso(l)); }
    const mias = Store.all("mensajes").filter(m => m.tipo === "Corrección de horas" && m.usuarioId === me.id).sort((a, b) => b.creado.localeCompare(a.creado));
    view.innerHTML = head("Correcciones de periodos anteriores", "Las semanas cerradas ya no se pueden editar. Si detectas un error, envía aquí tu solicitud; llega directamente al área de administración.")
      + `<div class="grid g2"><div class="card"><h3>Nueva solicitud</h3><form class="form" id="fc">
        <label class="field"><span>Semana a corregir</span><select name="semana" required>${semanas.map(s => { const d = parse(s), f = addDays(d, 6); return `<option value="${s}">${d.getDate()} ${MESES[d.getMonth()]} al ${f.getDate()} ${MESES[f.getMonth()]} ${f.getFullYear()}</option>`; }).join("")}</select></label>
        <label class="field"><span>Proyecto relacionado (opcional)</span><select name="proyecto"><option value="">No aplica</option>${Store.all("proyectos").map(p => `<option value="${p.id}">${esc(nombreProy(p))}</option>`).join("")}</select></label>
        <label class="field"><span>Qué se debe corregir</span><textarea name="cuerpo" required placeholder="Por ejemplo: el martes 11 registré 6 h en Empresa B, pero correspondían a Empresa C."></textarea></label>
        <button class="btn orange" type="submit">${ic("send")} Enviar a administración</button></form></div>
        <div class="card"><h3>Solicitudes enviadas</h3>${mias.length ? `<div class="table-wrap"><table><thead><tr><th>Enviada</th><th>Semana</th><th>Detalle</th></tr></thead><tbody>${mias.map(m => `<tr><td>${fFechaHora(m.creado)}</td><td>${m.semana}</td><td>${esc(m.cuerpo)}</td></tr>`).join("")}</tbody></table></div>` : '<div class="empty">Aún no has enviado solicitudes.</div>'}</div></div>`;
    const f = $("#fc");
    f.onsubmit = async e => {
      e.preventDefault();
      const p = f.proyecto.value ? proyecto(f.proyecto.value) : null;
      try {
        await enviarMensaje({ tipo: "Corrección de horas", anonimo: false, semana: f.semana.value, proyecto: p ? nombreProy(p) : "", asunto: "Corrección de horas, semana del " + f.semana.value, cuerpo: f.cuerpo.value.trim() });
        toast("Solicitud enviada a administración."); ruta();
      } catch (er) { toast("No se pudo enviar: " + er.message); }
    };
  };

  VISTAS.sugerencias = view => {
    const tipos = ["Sugerencia sobre el lugar de trabajo", "Reporte de acoso", "Reporte de abuso", "Conducta inapropiada", "Falta de ética o integridad", "Otro"];
    view.innerHTML = head("Sugerencias y reportes", "Un canal confidencial para mejorar el despacho y para reportar cualquier situación que atente contra nuestros valores.")
      + `<div class="grid g3"><div class="card span2"><form class="form" id="fs">
        <label class="field"><span>Tipo</span><select name="tipo">${tipos.map(t => `<option>${t}</option>`).join("")}</select></label>
        <label class="check"><input type="checkbox" name="anonimo" checked><span><b>Enviar de forma anónima.</b> No se guardará tu nombre ni tu usuario con este mensaje.</span></label>
        <label class="field"><span>Asunto</span><input name="asunto" required maxlength="120"></label>
        <label class="field"><span>Descripción</span><textarea name="cuerpo" required placeholder="Cuéntanos qué pasó o qué propones. Incluye los detalles que consideres útiles."></textarea></label>
        <div class="grid g2" id="extra">
          <label class="field"><span>Fecha aproximada (opcional)</span><input type="date" name="fecha" max="${hoyISO()}"></label>
          <label class="field"><span>Lugar (opcional)</span><input name="lugar" maxlength="120"></label>
        </div>
        <label class="field"><span>Personas involucradas o testigos (opcional)</span><input name="personas" maxlength="240"></label>
        <button class="btn orange" type="submit">${ic("send")} Enviar</button></form></div>
        <div class="card"><h3>Cómo tratamos tu mensaje</h3>
          <p>Tu mensaje llega directamente a la persona responsable, fuera de esta aplicación. Ningún compañero puede verlo desde aquí.</p>
          <p>Si eliges el envío anónimo, no se registra quién lo envió.</p>
          <p>CRDP no tolera represalias contra quien reporte de buena fe.</p>
          <p class="muted">Si estás en una situación de riesgo inmediato, llama al 911.</p></div></div>`;
    const f = $("#fs");
    f.onsubmit = async e => {
      e.preventDefault();
      const anon = f.anonimo.checked;
      try {
        await enviarMensaje({ tipo: f.tipo.value, anonimo: anon, asunto: f.asunto.value.trim(), cuerpo: f.cuerpo.value.trim(), fechaHechos: f.fecha.value, lugar: f.lugar.value.trim(), personas: f.personas.value.trim() });
        f.reset(); toast("Gracias. Tu mensaje se envió de forma " + (anon ? "anónima" : "confidencial") + ".");
      } catch (er) { toast("No se pudo enviar: " + er.message); }
    };
  };

  /* ---------- Socios ---------- */
  const socioDesbloqueado = () => { try { return Number(sessionStorage.getItem("crdp.socios") || 0) > Date.now(); } catch (e) { return false; } };
  VISTAS.socios = view => {
    if (me.puesto !== "Socio") { view.innerHTML = head("Dashboard de socios") + '<div class="card empty">Este módulo es exclusivo para socios.</div>'; return; }
    if (!socioDesbloqueado()) {
      view.innerHTML = `<div class="card" style="max-width:440px;margin:40px auto"><h2>${ic("lock").replace("<svg", '<svg width="22" height="22" style="vertical-align:-4px;color:#EF7D00"')} Acceso de socios</h2>
        <p class="muted">Este módulo contiene información de costos, precios y utilidad. Confirma tu contraseña para continuar.</p>
        <form class="form" id="fp"><label class="field"><span>Contraseña</span><input type="password" name="p" required autocomplete="current-password" autofocus></label>
        <button class="btn" type="submit">Entrar</button>${Store.modo === "demo" ? '<p class="muted" style="margin:0;font-size:13px">Modo demo: la contraseña inicial es crdp2026.</p>' : ""}</form></div>`;
      $("#fp").onsubmit = async e => {
        e.preventDefault(); const v = e.target.p.value; let ok = false;
        if (Store.modo === "demo") ok = (await sha256(v)) === Store.ajuste("sociosHash", CFG.SOCIOS_PASSWORD_SHA256);
        else { try { await Store.adapter.signIn(Store.adapter.session.user.email, v); ok = true; } catch (er) { ok = false; } }
        if (!ok) { toast("Contraseña incorrecta."); return; }
        try { sessionStorage.setItem("crdp.socios", String(Date.now() + 30 * 60 * 1000)); } catch (er) {}
        await Store.log(me.id, "Acceso a dashboard de socios", ""); ruta();
      };
      return;
    }
    const tabs = [["resumen", "Resumen"], ["proyectos", "Proyectos"], ["clientes", "Clientes"], ["equipo", "Equipo"], ["gastos", "Gastos"], ["bitacora", "Bitácora de registros"], ["config", "Configuración"]];
    if (Store.modo === "demo") tabs.splice(6, 0, ["mensajes", "Buzón demo"]);
    view.innerHTML = head("Dashboard de socios", "Horas, costos, precio y utilidad por proyecto y por cliente.", `<button class="btn ghost" id="xall">${ic("download")} Exportar todo a Excel</button>`)
      + `<div class="tabs">${tabs.map(([k, t]) => `<button data-t="${k}" class="${UI.socioTab === k ? "on" : ""}">${t}</button>`).join("")}</div><div id="stab"></div>`;
    $$("[data-t]").forEach(b => b.onclick = () => { UI.socioTab = b.dataset.t; ruta(); });
    $("#xall").onclick = exportarTodo;
    SOCIO[UI.socioTab]($("#stab"));
  };

  const SOCIO = {};
  const segPeriodo = () => `<div class="seg">${[["mes", "Mes"], ["mesant", "Mes anterior"], ["trim", "Trimestre"], ["anio", "Año"], ["todo", "Todo"]].map(([k, t]) => `<button data-sp="${k}" class="${UI.socioPeriodo === k ? "on" : ""}">${t}</button>`).join("")}</div>`;
  const bindPeriodo = () => $$("[data-sp]").forEach(b => b.onclick = () => { UI.socioPeriodo = b.dataset.sp; ruta(); });

  SOCIO.resumen = el => {
    const P = periodo(UI.socioPeriodo);
    const es = horas({ desde: P.desde, hasta: P.hasta });
    const tot = suma(es), cli = suma(es.filter(esCliente)), costo = es.reduce((a, e) => a + costoEntrada(e), 0);
    const proys = Store.all("proyectos").filter(p => p.categoria === "cliente");
    const st = proys.map(p => ({ p, s: statsProyecto(p) }));
    const activos = st.filter(x => x.p.estado === "activo");
    const fuera = activos.filter(x => x.s.estado === "bad"), riesgo = activos.filter(x => x.s.estado === "warn");
    const precioT = st.reduce((a, x) => a + x.s.precio, 0), costoT = st.reduce((a, x) => a + x.s.costo, 0);
    const equipo = Store.all("usuarios");
    const esp = equipo.reduce((a, u) => a + esperadas(u.id, P.desde, P.hasta), 0);
    el.innerHTML = `<div class="page-head" style="margin-bottom:14px"><div><h3>Periodo: ${P.nombre}</h3></div>${segPeriodo()}</div>
      <div class="grid g6">
        <div class="kpi accent"><div class="k-label">Horas cargadas</div><div class="k-value">${fN(tot)}</div><div class="k-sub">${fP(esp ? tot / esp : 0)} de ${fN(esp)} esperadas</div></div>
        <div class="kpi"><div class="k-label">Horas cargables</div><div class="k-value">${fP(tot ? cli / tot : 0)}</div><div class="k-sub">${fH(cli)} a clientes</div></div>
        <div class="kpi"><div class="k-label">Costo del periodo</div><div class="k-value">${fM(costo)}</div><div class="k-sub">a tarifa interna</div></div>
        <div class="kpi"><div class="k-label">Proyectos activos</div><div class="k-value">${activos.length}</div><div class="k-sub">${Store.all("clientes").filter(c => c.tipo === "cliente" && !c.archivado).length} clientes activos</div></div>
        <div class="kpi ${fuera.length ? "bad" : "ok"}"><div class="k-label">Fuera de presupuesto</div><div class="k-value">${fuera.length}</div><div class="k-sub">${riesgo.length} en riesgo (80% o más)</div></div>
        <div class="kpi ${precioT - costoT < 0 ? "bad" : ""}"><div class="k-label">Utilidad acumulada</div><div class="k-value">${fM(precioT - costoT)}</div><div class="k-sub">margen ${fP(precioT ? (precioT - costoT) / precioT : 0)}</div></div>
      </div>
      ${fuera.length || riesgo.length ? `<div class="card mt"><div class="card-head"><h3>Proyectos que requieren atención</h3><button class="btn ghost sm" data-go="proyectos">Ver todos los proyectos</button></div>${tablaProyectos(fuera.concat(riesgo).map(x => x.p), false)}</div>` : ""}
      <div class="grid g2 mt">
        <div class="card"><h3>Precio contra costo por proyecto</h3><div class="chart-box tall"><canvas id="sPC"></canvas></div></div>
        <div class="card"><h3>Horas por cliente</h3><div class="chart-box tall"><canvas id="sHC"></canvas></div></div>
        <div class="card"><h3>Horas por semana</h3><div class="chart-box"><canvas id="sHS"></canvas></div></div>
        <div class="card"><h3>Horas por cargo</h3><div class="chart-box"><canvas id="sHP"></canvas></div></div>
      </div>`;
    bindPeriodo();
    $$("[data-go]", el).forEach(b => b.onclick = () => { UI.socioTab = b.dataset.go; ruta(); });
    bindAccionesProyecto(el);
    const top = st.filter(x => x.s.precio || x.s.costo).sort((a, b) => b.s.precio - a.s.precio).slice(0, 10);
    chart("sPC", { type: "bar", data: { labels: top.map(x => [cliente(x.p.clienteId).nombre, x.p.nombre.length > 22 ? x.p.nombre.slice(0, 21) + "…" : x.p.nombre]),
      datasets: [{ label: "Precio al cliente", data: top.map(x => x.s.precio), backgroundColor: "#143A61", borderRadius: 4 }, { label: "Costo incurrido", data: top.map(x => Math.round(x.s.costo)), backgroundColor: top.map(x => x.s.costo > x.s.precio ? "#C0392B" : "#EF7D00"), borderRadius: 4 }] },
      options: { scales: gridScales(false, true), plugins: { tooltip: { callbacks: { label: c => c.dataset.label + ": " + fM(c.raw) } } } } });
    const pc = {}; es.forEach(e => { const c = cliente(proyecto(e.proyectoId).clienteId); const n = c.tipo === "administrativo" ? "Administrativo" : c.nombre; pc[n] = (pc[n] || 0) + e.horas; });
    const ent = Object.entries(pc).sort((a, b) => b[1] - a[1]);
    chart("sHC", { type: "bar", data: { labels: ent.map(x => x[0]), datasets: [{ label: "Horas", data: ent.map(x => r2(x[1])), backgroundColor: ent.map(x => x[0] === "Administrativo" ? "#EF7D00" : "#236EB6"), borderRadius: 4 }] }, options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, grid: { color: "#EEF4FA" } }, y: { grid: { display: false } } } } });
    const ks = []; for (let i = 7; i >= 0; i--) ks.push(iso(addDays(lunes(hoy()), -7 * i)));
    const ser = cat => ks.map(k => r2(suma(horas({ desde: k, hasta: iso(addDays(parse(k), 6)) }).filter(e => (proyecto(e.proyectoId) || {}).categoria === cat))));
    chart("sHS", { type: "line", data: { labels: ks.map(k => { const d = parse(k); return d.getDate() + " " + MESES[d.getMonth()]; }), datasets: [{ label: "Clientes", data: ser("cliente"), borderColor: "#143A61", backgroundColor: "rgba(20,58,97,.12)", fill: true, tension: .3 }, { label: "Administrativo", data: ser("administrativo"), borderColor: "#EF7D00", backgroundColor: "rgba(239,125,0,.12)", fill: true, tension: .3 }] }, options: { scales: gridScales(false) } });
    const pp = {}; es.forEach(e => { const p = usuario(e.usuarioId).puesto; pp[p] = (pp[p] || 0) + e.horas; });
    const ep = CFG.CARGOS.filter(c => pp[c]);
    chart("sHP", { type: "doughnut", data: { labels: ep, datasets: [{ data: ep.map(c => r2(pp[c])), backgroundColor: PALETA, borderColor: "#fff", borderWidth: 2 }] }, options: { cutout: "60%", plugins: { legend: { position: "right" } } } });
  };

  function tablaProyectos(lista, conAcciones = true) {
    if (!lista.length) return '<div class="empty">Sin proyectos con este filtro.</div>';
    return `<div class="table-wrap"><table><thead><tr><th>Cliente</th><th>Proyecto</th><th>Avance de horas</th><th class="num">Horas</th><th class="num">Presup. horas</th><th class="num">Costo</th><th class="num">Presup. costo</th><th class="num">Precio</th><th class="num">Utilidad</th><th class="num">Margen</th><th>Estado</th><th></th></tr></thead><tbody>
    ${lista.map(p => { const s = statsProyecto(p); const pct = Math.min(1, s.avanceH);
      const cls = s.avanceH > 1 ? "bad" : s.avanceH >= .8 ? "warn" : "";
      return `<tr><td style="white-space:nowrap">${esc(cliente(p.clienteId).nombre)}</td><td style="min-width:170px">${esc(p.nombre)}</td>
        <td>${p.presupuestoHoras ? `<div class="bar ${cls}"><i style="width:${pct * 100}%"></i></div><small>${fP(s.avanceH)}</small>` : '<small class="muted">sin presupuesto</small>'}</td>
        <td class="num">${fN(s.h)}</td><td class="num">${p.presupuestoHoras ? fN(p.presupuestoHoras) : ""}</td>
        <td class="num">${fM(s.costo)}</td><td class="num">${s.presupuestoCosto ? fM(s.presupuestoCosto) : ""}</td>
        <td class="num">${s.precio ? fM(s.precio) : ""}</td><td class="num" style="color:${s.utilidad < 0 ? "var(--bad)" : "inherit"}">${s.precio ? fM(s.utilidad) : ""}</td><td class="num">${s.precio ? fP(s.margen) : ""}</td>
        <td>${p.estado === "cerrado" ? `<span class="pill neutral" title="Cerrado el ${fFechaHora(p.cerradoEn)} por ${esc(usuario(p.cerradoPor).nombre)}">Cerrado</span>` : `<span class="pill ${s.estado}">${s.etiqueta}</span>`}</td>
        <td style="white-space:nowrap">${p.estado === "activo" ? `<button class="btn ghost sm" data-edit="${p.id}">Editar</button> <button class="btn danger sm" data-cerrar="${p.id}">Cerrar</button>` : `<small class="muted">${fFechaHora(p.cerradoEn)}</small>`}</td></tr>`; }).join("")}
    </tbody></table></div>`;
  }
  function bindAccionesProyecto(el) {
    $$("[data-edit]", el).forEach(b => b.onclick = () => modalProyecto(proyecto(b.dataset.edit)));
    $$("[data-cerrar]", el).forEach(b => b.onclick = async () => {
      const p = proyecto(b.dataset.cerrar);
      const ok = await confirmar("Cerrar proyecto", `Vas a cerrar <b>${esc(nombreProy(p))}</b>. Quedará inactivo: ya no se podrá cambiar su nombre ni cargar o modificar horas. Esta acción no se puede deshacer desde la app.`, "Cerrar proyecto");
      if (!ok) return;
      p.estado = "cerrado"; p.cerradoEn = new Date().toISOString(); p.cerradoPor = me.id;
      await Store.save("proyectos", p); await Store.log(me.id, "Cerró proyecto", nombreProy(p));
      toast("Proyecto cerrado."); ruta();
    });
  }
  function modalProyecto(p) {
    const nuevo = !p; const f0 = p ? finanza(p.id) : { precio: "", presupuestoCosto: "" };
    const clientes = Store.all("clientes").filter(c => !c.archivado).sort((a, b) => a.nombre.localeCompare(b.nombre));
    modal(`<h2>${nuevo ? "Nuevo proyecto" : "Editar proyecto"}</h2><form class="form" id="fpj">
      <label class="field"><span>Cliente</span><select name="cliente" ${nuevo ? "" : "disabled"} required>${clientes.map(c => `<option value="${c.id}" ${p && p.clienteId === c.id ? "selected" : ""}>${esc(c.nombre)}${c.tipo === "administrativo" ? " (administrativo)" : ""}</option>`).join("")}</select></label>
      <label class="field"><span>Nombre del proyecto</span><input name="nombre" required maxlength="100" value="${p ? esc(p.nombre) : ""}"></label>
      <div class="grid g3">
        <label class="field"><span>Presupuesto de horas</span><input name="ph" type="number" min="0" step="1" value="${p ? p.presupuestoHoras || "" : ""}"></label>
        <label class="field"><span>Presupuesto de costo</span><input name="pc" type="number" min="0" step="100" value="${f0.presupuestoCosto || ""}"></label>
        <label class="field"><span>Precio al cliente</span><input name="precio" type="number" min="0" step="100" value="${f0.precio || ""}"></label>
      </div>
      <p class="muted" style="margin:0;font-size:13px">El precio es el honorario total pactado con el cliente, sin IVA. Con él se calcula la utilidad del proyecto.</p>
      <div class="m-actions"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn" type="submit">Guardar</button></div></form>`,
    (el, close) => {
      $("#fpj", el).onsubmit = async e => {
        e.preventDefault(); const f = e.target;
        const c = cliente(f.cliente.value);
        const obj = p || { clienteId: c.id, categoria: c.tipo === "administrativo" ? "administrativo" : "cliente", estado: "activo" };
        if (obj.estado !== "activo") { toast("El proyecto está cerrado."); return; }
        const antes = p ? p.nombre : "";
        obj.nombre = f.nombre.value.trim(); obj.presupuestoHoras = Number(f.ph.value || 0);
        await Store.save("proyectos", obj);
        await Store.save("finanzas", { id: obj.id, precio: Number(f.precio.value || 0), presupuestoCosto: Number(f.pc.value || 0) });
        await Store.log(me.id, nuevo ? "Creó proyecto" : "Editó proyecto", nombreProy(obj) + (antes && antes !== obj.nombre ? " (antes: " + antes + ")" : ""));
        close(); toast("Proyecto guardado."); ruta();
      };
    });
  }

  SOCIO.proyectos = el => {
    const clientes = Store.all("clientes").slice().sort((a, b) => a.nombre.localeCompare(b.nombre));
    const lista = Store.all("proyectos").filter(p => (!UI.filtroProyCliente || p.clienteId === UI.filtroProyCliente) && (!UI.filtroProyEstado || p.estado === UI.filtroProyEstado))
      .sort((a, b) => nombreProy(a).localeCompare(nombreProy(b)));
    el.innerHTML = `<div class="card"><div class="card-head"><div class="actions">
        <select id="fpc" style="width:auto"><option value="">Todos los clientes</option>${clientes.map(c => `<option value="${c.id}" ${UI.filtroProyCliente === c.id ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select>
        <select id="fpe" style="width:auto"><option value="">Todos los estados</option><option value="activo" ${UI.filtroProyEstado === "activo" ? "selected" : ""}>Activos</option><option value="cerrado" ${UI.filtroProyEstado === "cerrado" ? "selected" : ""}>Cerrados</option></select></div>
        <div class="actions"><button class="btn ghost" id="xp">${ic("download")} Excel</button><button class="btn orange" id="np">${ic("plus")} Nuevo proyecto</button></div></div>
      ${tablaProyectos(lista)}</div>
      <p class="muted" style="font-size:13px">El semáforo compara horas y costo contra su presupuesto: en control hasta 79%, en riesgo de 80% a 100%, fuera de presupuesto arriba de 100%. El costo se calcula con la tarifa interna por cargo de Configuración.</p>`;
    $("#fpc").onchange = e => { UI.filtroProyCliente = e.target.value; ruta(); };
    $("#fpe").onchange = e => { UI.filtroProyEstado = e.target.value; ruta(); };
    $("#np").onclick = () => modalProyecto(null);
    $("#xp").onclick = () => exportar("Proyectos CRDP", { Proyectos: lista.map(filaProyecto) });
    bindAccionesProyecto(el);
  };
  const filaProyecto = p => { const s = statsProyecto(p); return { "Cliente": cliente(p.clienteId).nombre, "Proyecto": p.nombre, "Categoría": p.categoria === "cliente" ? "Clientes" : "Administrativo", "Estado": p.estado === "activo" ? s.etiqueta : "Cerrado", "Horas": r2(s.h), "Presupuesto de horas": p.presupuestoHoras || 0, "Avance de horas": r2(s.avanceH), "Costo": Math.round(s.costo), "Presupuesto de costo": s.presupuestoCosto, "Precio al cliente": s.precio, "Utilidad": Math.round(s.utilidad), "Margen": r2(s.margen), "Cerrado el": p.cerradoEn ? fFechaHora(p.cerradoEn) : "", "Cerrado por": p.cerradoPor ? usuario(p.cerradoPor).nombre : "" }; };

  SOCIO.clientes = el => {
    const lista = Store.all("clientes").slice().sort((a, b) => (a.archivado - b.archivado) || a.nombre.localeCompare(b.nombre));
    const sc = c => { const ps = Store.all("proyectos").filter(p => p.clienteId === c.id); const ss = ps.map(statsProyecto); return { n: ps.filter(p => p.estado === "activo").length, h: ss.reduce((a, s) => a + s.h, 0), costo: ss.reduce((a, s) => a + s.costo, 0), precio: ss.reduce((a, s) => a + s.precio, 0) }; };
    el.innerHTML = `<div class="card"><div class="card-head"><h3>Clientes</h3><div class="actions"><button class="btn ghost" id="xc">${ic("download")} Excel</button><button class="btn orange" id="nc">${ic("plus")} Nuevo cliente</button></div></div>
      <div class="table-wrap"><table><thead><tr><th>Cliente</th><th>RFC</th><th>Tipo</th><th class="num">Proyectos activos</th><th class="num">Horas</th><th class="num">Costo</th><th class="num">Precio</th><th class="num">Utilidad</th><th class="num">Margen</th><th>Estado</th><th></th></tr></thead><tbody>
      ${lista.map(c => { const s = sc(c); const u = s.precio - s.costo; return `<tr style="${c.archivado ? "opacity:.6" : ""}"><td><b>${esc(c.nombre)}</b></td><td>${esc(c.rfc || "")}</td><td>${c.tipo === "cliente" ? "Cliente" : "Administrativo"}</td><td class="num">${s.n}</td><td class="num">${fN(s.h)}</td><td class="num">${fM(s.costo)}</td><td class="num">${s.precio ? fM(s.precio) : ""}</td><td class="num" style="color:${u < 0 && s.precio ? "var(--bad)" : "inherit"}">${s.precio ? fM(u) : ""}</td><td class="num">${s.precio ? fP(u / s.precio) : ""}</td>
        <td>${c.archivado ? '<span class="pill neutral">Archivado</span>' : '<span class="pill ok">Activo</span>'}</td>
        <td style="white-space:nowrap"><button class="btn ghost sm" data-vp="${c.id}">Proyectos</button> <button class="btn ghost sm" data-ec="${c.id}">Editar</button> ${c.tipo === "cliente" ? `<button class="btn ghost sm" data-ac="${c.id}">${c.archivado ? "Reactivar" : "Archivar"}</button>` : ""}</td></tr>`; }).join("")}
      </tbody></table></div></div>
      <p class="muted" style="font-size:13px">Los clientes no se eliminan; se archivan para conservar su historial. Un cliente archivado no aparece al cargar horas.</p>`;
    const editar = c => modal(`<h2>${c ? "Editar cliente" : "Nuevo cliente"}</h2><form class="form" id="fcl">
        <label class="field"><span>Nombre o razón social</span><input name="nombre" required maxlength="120" value="${c ? esc(c.nombre) : ""}"></label>
        <label class="field"><span>RFC (opcional)</span><input name="rfc" maxlength="13" value="${c ? esc(c.rfc || "") : ""}" style="text-transform:uppercase"></label>
        <label class="field"><span>Tipo</span><select name="tipo" ${c ? "disabled" : ""}><option value="cliente">Cliente</option><option value="administrativo" ${c && c.tipo === "administrativo" ? "selected" : ""}>Administrativo (interno)</option></select></label>
        <div class="m-actions"><button type="button" class="btn ghost" data-close>Cancelar</button><button class="btn" type="submit">Guardar</button></div></form>`,
      (m, close) => { $("#fcl", m).onsubmit = async e => { e.preventDefault(); const f = e.target; const o = c || { tipo: f.tipo.value, archivado: false }; const antes = c ? c.nombre : ""; o.nombre = f.nombre.value.trim(); o.rfc = f.rfc.value.trim().toUpperCase(); await Store.save("clientes", o); await Store.log(me.id, c ? "Editó cliente" : "Creó cliente", o.nombre + (antes && antes !== o.nombre ? " (antes: " + antes + ")" : "")); close(); toast("Cliente guardado."); ruta(); }; });
    $("#nc").onclick = () => editar(null);
    $$("[data-ec]", el).forEach(b => b.onclick = () => editar(cliente(b.dataset.ec)));
    $$("[data-vp]", el).forEach(b => b.onclick = () => { UI.filtroProyCliente = b.dataset.vp; UI.filtroProyEstado = ""; UI.socioTab = "proyectos"; ruta(); });
    $$("[data-ac]", el).forEach(b => b.onclick = async () => { const c = cliente(b.dataset.ac); c.archivado = !c.archivado; await Store.save("clientes", c); await Store.log(me.id, c.archivado ? "Archivó cliente" : "Reactivó cliente", c.nombre); ruta(); });
    $("#xc").onclick = () => exportar("Clientes CRDP", { Clientes: lista.map(c => { const s = sc(c); return { "Cliente": c.nombre, "RFC": c.rfc || "", "Tipo": c.tipo, "Estado": c.archivado ? "Archivado" : "Activo", "Proyectos activos": s.n, "Horas": r2(s.h), "Costo": Math.round(s.costo), "Precio": s.precio, "Utilidad": Math.round(s.precio - s.costo), "Margen": s.precio ? r2((s.precio - s.costo) / s.precio) : "" }; }) });
  };

  const filasEquipo = P => Store.all("usuarios").map(u => {
    const es = horas({ usuarioId: u.id, desde: P.desde, hasta: P.hasta }); const t = suma(es), c = suma(es.filter(esCliente)), esp = esperadas(u.id, P.desde, P.hasta);
    const ult = Store.all("horas").filter(e => e.usuarioId === u.id).reduce((a, e) => (e.actualizado > a ? e.actualizado : a), "");
    return { u, t, c, esp, costo: es.reduce((a, e) => a + costoEntrada(e), 0), ult };
  }).sort((a, b) => CFG.CARGOS.indexOf(a.u.puesto) - CFG.CARGOS.indexOf(b.u.puesto) || a.u.nombre.localeCompare(b.u.nombre));
  SOCIO.equipo = el => {
    const P = periodo(UI.socioPeriodo); const filas = filasEquipo(P);
    el.innerHTML = `<div class="page-head" style="margin-bottom:14px"><h3>Equipo, ${P.nombre}</h3><div class="actions">${segPeriodo()}<button class="btn ghost" id="xe">${ic("download")} Excel</button></div></div>
      <div class="card"><div class="chart-box tall"><canvas id="sEq"></canvas></div></div>
      <div class="card"><div class="table-wrap"><table><thead><tr><th>Colaborador</th><th>Cargo</th><th class="num">Horas</th><th class="num">Clientes</th><th class="num">Admin</th><th class="num">% cargable</th><th class="num">Esperadas</th><th class="num">No cargadas</th><th class="num">Costo</th><th>Último registro</th></tr></thead><tbody>
      ${filas.map(x => `<tr><td>${esc(x.u.nombre)}</td><td>${esc(x.u.puesto)}</td><td class="num">${fN(x.t)}</td><td class="num">${fN(x.c)}</td><td class="num">${fN(x.t - x.c)}</td><td class="num">${fP(x.t ? x.c / x.t : 0)}</td><td class="num">${fN(x.esp)}</td><td class="num" style="color:${x.esp - x.t > 0 ? "var(--bad)" : "inherit"}">${fN(Math.max(0, x.esp - x.t))}</td><td class="num">${fM(x.costo)}</td><td>${fFechaHora(x.ult)}</td></tr>`).join("")}
      </tbody></table></div></div>`;
    bindPeriodo();
    chart("sEq", { type: "bar", data: { labels: filas.map(x => x.u.nombre.split(" ").slice(0, 2).join(" ")), datasets: [
      { label: "Clientes", data: filas.map(x => r2(x.c)), backgroundColor: "#143A61", borderRadius: 3 }, { label: "Administrativo", data: filas.map(x => r2(x.t - x.c)), backgroundColor: "#EF7D00", borderRadius: 3 },
      { label: "No cargadas", data: filas.map(x => r2(Math.max(0, x.esp - x.t))), backgroundColor: "#D6E2EE", borderRadius: 3 }] }, options: { scales: gridScales(true) } });
    $("#xe").onclick = () => exportar("Equipo CRDP", { Equipo: filas.map(x => ({ "Colaborador": x.u.nombre, "Cargo": x.u.puesto, "Periodo": P.desde + " a " + P.hasta, "Horas": r2(x.t), "Horas a clientes": r2(x.c), "Horas administrativas": r2(x.t - x.c), "Porcentaje cargable": x.t ? r2(x.c / x.t) : 0, "Horas esperadas": x.esp, "Horas no cargadas": r2(Math.max(0, x.esp - x.t)), "Costo": Math.round(x.costo), "Último registro": fFechaHora(x.ult) })) });
  };

  SOCIO.gastos = el => {
    const lista = Store.all("gastos").slice().sort((a, b) => b.creado.localeCompare(a.creado));
    const filaG = g => ({ "Colaborador": usuario(g.usuarioId).nombre, "Fecha del gasto": g.fecha, "Tipo": g.categoria === "Otros" ? "Otros: " + g.otro : g.categoria, "Cliente": cliente((proyecto(g.proyectoId) || {}).clienteId || "") ? cliente(proyecto(g.proyectoId).clienteId).nombre : "", "Proyecto": (proyecto(g.proyectoId) || {}).nombre || "", "Descripción": g.descripcion, "Monto": g.monto, "Estado": g.estado, "Enviada el": fFechaHora(g.creado), "Factura": g.archivo ? g.archivo.nombre : "" });
    el.innerHTML = `<div class="card"><div class="card-head"><h3>Solicitudes de reembolso</h3><button class="btn ghost" id="xg">${ic("download")} Excel</button></div>
      <div class="table-wrap"><table><thead><tr><th>Enviada</th><th>Colaborador</th><th>Fecha</th><th>Tipo</th><th>Proyecto</th><th>Descripción</th><th class="num">Monto</th><th>Factura</th><th>Estado</th></tr></thead><tbody>
      ${lista.map(g => { const p = proyecto(g.proyectoId); return `<tr><td>${fFechaHora(g.creado)}</td><td>${esc(usuario(g.usuarioId).nombre)}</td><td>${fFecha(g.fecha)}</td><td>${esc(g.categoria === "Otros" ? "Otros: " + g.otro : g.categoria)}</td><td>${p ? esc(nombreProy(p)) : ""}</td><td>${esc(g.descripcion)}</td><td class="num">${fM(g.monto)}</td>
        <td>${g.archivo ? `<button class="btn ghost sm" data-pdf="${g.id}">Ver PDF</button>` : '<small class="muted">sin archivo</small>'}</td>
        <td><select data-eg="${g.id}" style="width:auto">${["Enviada", "Aprobada", "Rechazada", "Pagada"].map(s => `<option ${g.estado === s ? "selected" : ""}>${s}</option>`).join("")}</select></td></tr>`; }).join("") || '<tr><td colspan="9" class="empty">Sin solicitudes</td></tr>'}
      </tbody></table></div></div>`;
    $$("[data-pdf]", el).forEach(b => b.onclick = async () => { const u = await Store.adapter.urlArchivo(Store.get("gastos", b.dataset.pdf)); if (!u) return toast("No se encontró el archivo."); const w = window.open(); if (w) w.document.write('<iframe src="' + u + '" style="border:0;width:100%;height:100vh"></iframe>'); });
    $$("[data-eg]", el).forEach(s => s.onchange = async () => { const g = Store.get("gastos", s.dataset.eg); g.estado = s.value; await Store.save("gastos", g); await Store.log(me.id, "Cambió estado de gasto", usuario(g.usuarioId).nombre + ", " + fM(g.monto) + ": " + g.estado); toast("Estado actualizado."); });
    $("#xg").onclick = () => exportar("Gastos por recuperar", { Gastos: lista.map(filaG) });
  };

  SOCIO.bitacora = el => {
    const st = UI.bit = UI.bit || { usuario: "", desde: iso(addDays(hoy(), -30)) };
    const es = Store.all("horas").filter(e => (!st.usuario || e.usuarioId === st.usuario) && e.fecha >= st.desde).sort((a, b) => (b.actualizado || "").localeCompare(a.actualizado || ""));
    const acc = Store.all("bitacora").filter(b => (!st.usuario || b.usuarioId === st.usuario) && b.fecha.slice(0, 10) >= st.desde).sort((a, b) => b.fecha.localeCompare(a.fecha));
    el.innerHTML = `<div class="card"><div class="card-head"><div class="actions">
        <select id="bu" style="width:auto"><option value="">Todo el equipo</option>${Store.all("usuarios").map(u => `<option value="${u.id}" ${st.usuario === u.id ? "selected" : ""}>${esc(u.nombre)}</option>`).join("")}</select>
        <label class="actions"><span class="muted">Desde</span><input type="date" id="bd" value="${st.desde}" style="width:auto"></label></div>
        <button class="btn ghost" id="xb">${ic("download")} Excel</button></div>
      <h3>Registros de horas</h3><p class="muted" style="margin-top:-6px">Cada registro conserva el día trabajado y la fecha y hora exactas en que se capturó y se modificó.</p>
      <div class="table-wrap" style="max-height:460px;overflow:auto"><table><thead><tr><th>Colaborador</th><th>Día trabajado</th><th>Proyecto</th><th class="num">Horas</th><th>Registrado el</th><th>Última modificación</th><th class="num">Cambios</th></tr></thead><tbody>
      ${es.slice(0, 400).map(e => { const p = proyecto(e.proyectoId); return `<tr><td>${esc(usuario(e.usuarioId).nombre)}</td><td>${fFecha(e.fecha)}</td><td>${p ? esc(nombreProy(p)) : ""}</td><td class="num">${fN(e.horas)}</td><td>${fFechaHora(e.creado)}</td><td>${fFechaHora(e.actualizado)}</td><td class="num">${(e.historial || []).length}</td></tr>`; }).join("") || '<tr><td colspan="7" class="empty">Sin registros</td></tr>'}
      </tbody></table></div></div>
      <div class="card"><h3>Movimientos en la app</h3><div class="table-wrap" style="max-height:360px;overflow:auto"><table><thead><tr><th>Fecha y hora</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>
      ${acc.slice(0, 300).map(b => `<tr><td>${fFechaHora(b.fecha)}</td><td>${esc(usuario(b.usuarioId).nombre)}</td><td>${esc(b.accion)}</td><td>${esc(b.detalle)}</td></tr>`).join("") || '<tr><td colspan="4" class="empty">Sin movimientos</td></tr>'}
      </tbody></table></div></div>`;
    $("#bu").onchange = e => { st.usuario = e.target.value; ruta(); };
    $("#bd").onchange = e => { st.desde = e.target.value; ruta(); };
    $("#xb").onclick = () => exportar("Bitácora de registros", { "Registros de horas": es.map(filaHoras), "Movimientos": acc.map(b => ({ "Fecha y hora": fFechaHora(b.fecha), "Usuario": usuario(b.usuarioId).nombre, "Acción": b.accion, "Detalle": b.detalle })) });
  };

  SOCIO.mensajes = el => {
    const lista = Store.all("mensajes").slice().sort((a, b) => b.creado.localeCompare(a.creado));
    el.innerHTML = `<div class="alert info"><div class="a-body"><div class="a-title">Solo en modo demo</div>En producción estos mensajes no se muestran en la app: se envían por correo a administración desde el servidor, sin que la dirección sea visible para nadie.</div></div>
      <div class="card"><div class="table-wrap"><table><thead><tr><th>Recibido</th><th>Tipo</th><th>Remitente</th><th>Asunto</th><th>Mensaje</th></tr></thead><tbody>
      ${lista.map(m => `<tr><td>${fFechaHora(m.creado)}</td><td>${esc(m.tipo)}</td><td>${m.anonimo ? "<i>Anónimo</i>" : esc(m.remitente)}</td><td>${esc(m.asunto)}</td><td>${esc(m.cuerpo)}${m.proyecto ? "<br><small>" + esc(m.proyecto) + "</small>" : ""}</td></tr>`).join("") || '<tr><td colspan="5" class="empty">Sin mensajes</td></tr>'}
      </tbody></table></div></div>`;
  };

  SOCIO.config = el => {
    const t = tarifas();
    el.innerHTML = `<div class="grid g2"><div class="card"><h3>Tarifa interna de costo por hora</h3><p class="muted" style="margin-top:-6px">Costo para el despacho de una hora de cada cargo. Se usa para calcular el costo y la utilidad de cada proyecto.</p>
      <form class="form" id="ft">${CFG.CARGOS.map(c => `<label class="field"><span>${c}</span><input type="number" min="0" step="10" name="${c}" value="${t[c] || 0}"></label>`).join("")}
      <button class="btn" type="submit">Guardar tarifas</button></form></div>
      <div><div class="card"><h3>Jornada y recordatorios</h3><form class="form" id="fj">
        <label class="field"><span>Horas de jornada diaria</span><input type="number" name="j" min="1" max="12" step="0.5" value="${jornada()}"></label>
        <label class="field"><span>Hora del recordatorio diario</span><input type="time" name="h" value="${horaAlerta()}"></label>
        <button class="btn" type="submit">Guardar</button></form></div>
      ${Store.modo === "demo" ? `<div class="card"><h3>Contraseña del módulo de socios</h3><form class="form" id="fpw">
        <label class="field"><span>Nueva contraseña</span><input type="password" name="a" minlength="8" required></label>
        <label class="field"><span>Confirmar</span><input type="password" name="b" minlength="8" required></label>
        <button class="btn" type="submit">Cambiar contraseña</button></form></div>
        <div class="card"><h3>Datos de demostración</h3><p class="muted">Borra todo lo capturado en este navegador y vuelve a cargar los datos de ejemplo.</p><button class="btn danger" id="rst">Reiniciar demo</button></div>`
      : `<div class="card"><h3>Contraseña</h3><p class="muted">En producción cada socio entra con su propia cuenta. Para cambiarla usa la opción de recuperar contraseña de la pantalla de acceso.</p></div>`}</div></div>`;
    $("#ft").onsubmit = async e => { e.preventDefault(); const o = {}; CFG.CARGOS.forEach(c => (o[c] = Number(e.target[c].value || 0))); await Store.setAjuste("tarifas", o); await Store.log(me.id, "Actualizó tarifas", JSON.stringify(o)); toast("Tarifas guardadas."); };
    $("#fj").onsubmit = async e => { e.preventDefault(); await Store.setAjuste("jornada", Number(e.target.j.value)); await Store.setAjuste("horaAlerta", e.target.h.value); toast("Configuración guardada."); };
    const fpw = $("#fpw"); if (fpw) fpw.onsubmit = async e => { e.preventDefault(); if (e.target.a.value !== e.target.b.value) return toast("Las contraseñas no coinciden."); await Store.setAjuste("sociosHash", await sha256(e.target.a.value)); await Store.log(me.id, "Cambió contraseña de socios", ""); e.target.reset(); toast("Contraseña actualizada."); };
    const rst = $("#rst"); if (rst) rst.onclick = async () => { if (await confirmar("Reiniciar demo", "Se borrarán todos los datos capturados en este navegador.", "Reiniciar")) { Store.adapter.reset(); localStorage.removeItem("crdp.me"); location.hash = ""; location.reload(); } };
  };

  function exportarTodo() {
    const P = periodo(UI.socioPeriodo);
    exportar("CRDP reporte general", {
      "Proyectos": Store.all("proyectos").map(filaProyecto),
      "Equipo": filasEquipo(P).map(x => ({ "Colaborador": x.u.nombre, "Cargo": x.u.puesto, "Periodo": P.desde + " a " + P.hasta, "Horas": r2(x.t), "Horas a clientes": r2(x.c), "Horas no cargadas": r2(Math.max(0, x.esp - x.t)), "Costo": Math.round(x.costo) })),
      "Horas detalle": Store.all("horas").filter(e => e.horas > 0).sort((a, b) => a.fecha.localeCompare(b.fecha)).map(e => Object.assign(filaHoras(e), { "Costo": Math.round(costoEntrada(e)) })),
      "Gastos": Store.all("gastos").map(g => ({ "Colaborador": usuario(g.usuarioId).nombre, "Fecha": g.fecha, "Tipo": g.categoria, "Proyecto": proyecto(g.proyectoId) ? nombreProy(proyecto(g.proyectoId)) : "", "Monto": g.monto, "Estado": g.estado }))
    });
  }

  /* ---------- Recordatorios diarios ---------- */
  function notificar(titulo, cuerpo) {
    toast(cuerpo, 9000);
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const opts = { body: cuerpo, icon: "assets/img/icon-192.png", tag: "crdp-diario" };
    if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification(titulo, opts)).catch(() => new Notification(titulo, opts));
    else new Notification(titulo, opts);
  }
  function iniciarAlertas() {
    const revisar = () => {
      const ahora = new Date(); if (!esLaboral(ahora)) return;
      const [hh, mm] = String(horaAlerta()).split(":").map(Number);
      const marca = new Date(); marca.setHours(hh, mm || 0, 0, 0);
      let ultima = ""; try { ultima = localStorage.getItem("crdp.alerta." + me.id) || ""; } catch (e) {}
      if (ahora < marca || ultima === hoyISO()) return;
      try { localStorage.setItem("crdp.alerta." + me.id, hoyISO()); } catch (e) {}
      const h = suma(horas({ usuarioId: me.id, desde: hoyISO(), hasta: hoyISO() }));
      const j = jornada();
      notificar("CRDP Horas", h === 0 ? "Hoy no has registrado horas. Cárgalas antes de terminar tu día." : h < j ? `Hoy registraste ${fH(h)}. Te faltan ${fH(j - h)} para completar tu jornada.` : `Hoy registraste ${fH(h)}. Tu día está completo.`);
    };
    // Al abrir: aviso si el día laboral anterior de esta semana quedó sin horas
    const ayer = addDays(hoy(), -1);
    if (esLaboral(ayer) && semanaAbierta(iso(ayer)) && suma(horas({ usuarioId: me.id, desde: iso(ayer), hasta: iso(ayer) })) === 0)
      setTimeout(() => toast("Ayer no registraste horas. Aún puedes cargarlas porque la semana sigue abierta.", 9000), 800);
    revisar(); setInterval(revisar, 60 * 1000);
  }

  boot();
})();
