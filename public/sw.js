/**
 * Hace que la web instalada (sobre todo en iPhone) abra sin conexión.
 * - Páginas: primero la red, para ver siempre los últimos precios; sin red, la copia guardada.
 * - Archivos con huella en el nombre e imágenes: primero la copia, porque no cambian.
 * - Video: nunca se guarda (Safari los pide a trozos y pesan demasiado); queda su imagen fija.
 */
const CACHE = "aurora-v3";
const BASICO = ["/", "/servicios/", "/proyectos/", "/cotizar/", "/terminos/", "/privacidad/", "/cookies/"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASICO)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((k) => k.startsWith("aurora-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function guardar(peticion, respuesta) {
  if (respuesta.ok && respuesta.status === 200) (await caches.open(CACHE)).put(peticion, respuesta.clone());
  return respuesta;
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || request.headers.has("range") || url.pathname.endsWith(".mp4")) return;

  if (request.mode === "navigate") {
    e.respondWith(
      fetch(request)
        .then((r) => guardar(request, r))
        .catch(async () => (await caches.match(request, { ignoreSearch: true })) ?? (await caches.match("/")) ?? Response.error()),
    );
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || /\.(webp|png|woff2)$/.test(url.pathname))
    e.respondWith(caches.match(request).then((r) => r ?? fetch(request).then((n) => guardar(request, n))));
});
