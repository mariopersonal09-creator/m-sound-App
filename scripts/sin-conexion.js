// El compilador antepone la versión y las rutas del paquete.
const prefijo = "msound-web-";
const nombre = prefijo + version;

self.addEventListener("install", evento => {
  // «no-cache» pregunta al servidor por cada archivo: no entra ninguno viejo y no se baja otra vez lo que no cambió.
  evento.waitUntil(caches.open(nombre).then(cache => cache.addAll(rutas.map(ruta => new Request(ruta, { cache: "no-cache" })))));
});

self.addEventListener("activate", evento => {
  evento.waitUntil((async () => {
    for (const clave of await caches.keys()) {
      if (clave.startsWith(prefijo) && clave !== nombre) await caches.delete(clave);
    }
    await self.clients.claim();
  })());
});

// La página lo pide cuando la persona pulsa «Actualizar» (frontend/version-nueva.ts).
self.addEventListener("message", evento => {
  if (evento.data?.tipo === "activar") evento.waitUntil(self.skipWaiting());
});

const recursos = new Set(rutas);
self.addEventListener("fetch", evento => {
  const url = new URL(evento.request.url);
  if (evento.request.method !== "GET" || url.origin !== self.location.origin) return;
  const ruta = url.pathname.slice(1) || "index.html";
  if (!recursos.has(ruta)) return;
  evento.respondWith((async () => {
    const cache = await caches.open(nombre);
    return await cache.match(ruta) ?? fetch(evento.request);
  })());
});
