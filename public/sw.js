/**
 * Hace que la web instalada (sobre todo en iPhone) abra sin conexión, aunque se haya abierto una sola vez:
 * al instalarse guarda las páginas que enlaza la portada, con sus estilos, letras, código e imágenes.
 * - Páginas: primero la red, para ver siempre los últimos precios; sin red, la copia guardada.
 * - Archivos con huella en el nombre e imágenes: primero la copia, porque no cambian.
 * - Video: nunca se guarda (Safari los pide a trozos y pesan demasiado); queda su imagen fija.
 */
const CACHE = "aurora-v4";
const PAGINA = /href="(\/(?:[\w-]+\/)+)"/g;
const PIEZA = /\/(?:_next\/static|media|proyectos)\/[\w~./-]+\.(?:js|css|woff2|webp)/g;
/** El anillo quieto, para teléfonos que no pueden con el 3D: lo pone el código, no la página. */
const ANILLO = ["/media/anillo-dia.webp", "/media/anillo-noche.webp"];
/** Algunos servidores dicen que la respuesta depende del navegador: aquí siempre es el mismo. */
const COPIA = { ignoreVary: true };

self.addEventListener("install", (e) => {
  e.waitUntil(instalar().then(() => self.skipWaiting()));
});

async function instalar() {
  const cache = await caches.open(CACHE);
  const leer = async (ruta) => {
    await cache.add(new Request(ruta, { cache: "no-cache" }));
    return (await cache.match(ruta)).text();
  };
  const portada = await leer("/");
  const paginas = await Promise.all([...new Set(Array.from(portada.matchAll(PAGINA), (m) => m[1]))].map(leer));
  const piezas = [...new Set([portada, ...paginas].flatMap((html) => html.match(PIEZA) ?? []))];
  const esImagen = (p) => p.endsWith(".webp");
  // Sin estilos o sin código no hay app: si falta uno, falla la instalación y se repite en la próxima visita.
  await cache.addAll(piezas.filter((p) => !esImagen(p)));
  await Promise.allSettled([...piezas.filter(esImagen), ...ANILLO].map((p) => cache.add(p)));
}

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
        .catch(async () => (await caches.match(request, { ...COPIA, ignoreSearch: true })) ?? (await caches.match("/", COPIA)) ?? Response.error()),
    );
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || /\.(webp|png|woff2)$/.test(url.pathname))
    e.respondWith(caches.match(request, COPIA).then((r) => r ?? fetch(request).then((n) => guardar(request, n))));
});
