// Service worker: permite instalar la app y abrirla sin conexión (los datos se sincronizan al reconectar).
const CACHE = "crdp-horas-v2";
const SHELL = ["./", "./index.html", "./config.js", "./assets/styles.css", "./assets/store.js", "./assets/app.js",
  "./assets/img/logo-claro.svg", "./assets/img/logo-oscuro.svg", "./assets/img/isotipo.svg", "./assets/img/pattern.svg", "./assets/img/pattern-franja.svg", "./assets/img/icon-192.png",
  "./assets/fonts/AlbertSans-Regular.ttf", "./assets/fonts/AlbertSans-Medium.ttf", "./assets/fonts/AlbertSans-SemiBold.ttf"];

self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(ws => ws.length ? ws[0].focus() : self.clients.openWindow("./index.html#/cargar")));
});
