/**
 * Lee aurorastudios.shop y deja en data/catalogo.json los servicios, precios,
 * proyectos y textos que muestra la app, y en data/legal.json los términos y las
 * políticas, palabra por palabra. Se vuelve a ejecutar cuando cambia la web:
 *
 *   npm run importar
 *
 * Si algo no está donde se espera, se detiene: es mejor no publicar que inventar.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "node-html-parser";

const WEB = "https://aurorastudios.shop";
const RAIZ = path.resolve(import.meta.dirname, "..");
const PROYECTOS = path.join(RAIZ, "public", "proyectos");
const desdeArchivo = process.argv[2]; // Para probar con una copia guardada.

const pedir = async (ruta) => {
  const r = await fetch(new URL(ruta, WEB), { signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  return r;
};
const html = desdeArchivo ? await readFile(desdeArchivo, "utf8") : await (await pedir("/")).text();
const doc = parse(html);

function falta(que) {
  throw new Error(`No encuentro ${que}. ¿Cambió la web? Revisa scripts/importar-catalogo.mjs.`);
}
/** Texto visible, sin lo que la web añade solo para lectores de pantalla. */
function texto(nodo, que) {
  if (!nodo) falta(que);
  const copia = parse(nodo.outerHTML).firstChild;
  copia.querySelectorAll(".sr-only, svg").forEach((n) => n.remove());
  const t = copia.text.replace(/\s+/g, " ").replace(/ ([.,:;])/g, "$1").trim();
  return t || falta(que);
}
const unico = (raiz, selector, que = selector) => raiz.querySelector(selector) ?? falta(que);
const varios = (raiz, selector, que = selector) => {
  const n = raiz.querySelectorAll(selector);
  return n.length ? n : falta(que);
};
const pesos = (t) => Number(t.replace(/[^\d]/g, "")) || falta(`un precio en «${t}»`);

// ---------- Precios oficiales, en los datos para buscadores ----------
const datos = doc
  .querySelectorAll('script[type="application/ld+json"]')
  .flatMap((s) => JSON.parse(s.text)["@graph"] ?? [])
  .find((g) => g.hasOfferCatalog);
if (!datos) falta("los precios (hasOfferCatalog)");
const oficiales = new Map(datos.hasOfferCatalog.itemListElement.map((o) => [o.itemOffered.name, Number(o.price)]));

// ---------- Servicios ----------
const CUALES = ["bots", "web", "reels", "video"];
const servicios = CUALES.map((id) => {
  const art = unico(doc, `article[aria-labelledby="svc-${id}"]`);
  const nombre = texto(unico(art, "h3"));
  const parrafos = varios(art, "p").map((p) => texto(p, "un párrafo"));
  const notas = varios(art, "dt").map((n) => texto(n));
  const cifras = varios(art, "dd").map((n) => pesos(texto(n)));
  const opciones = notas.map((opcion, i) => {
    const oficial = oficiales.get(`${nombre} (${opcion})`);
    if (oficial !== cifras[i]) throw new Error(`${nombre} (${opcion}): la página dice ${cifras[i]} y los datos para buscadores ${oficial}.`);
    return { id: `${id}-${i + 1}`, nombre: opcion, precio: cifras[i] };
  });
  return {
    id,
    nombre,
    descripcion: parrafos[0],
    beneficio: parrafos.find((p, i) => i > 0 && !/^probar|^ver/i.test(p)) ?? falta(`el beneficio de ${nombre}`),
    incluye: varios(art, "li").map((n) => texto(n)),
    opciones,
  };
});
const sinPrecio = doc.querySelectorAll('article[aria-labelledby^="svc-"]').map((a) => a.getAttribute("aria-labelledby").slice(4)).filter((i) => !CUALES.includes(i));
if (sinPrecio.join() !== "custom") throw new Error(`La web tiene servicios nuevos (${sinPrecio}): añádelos a CUALES.`);
const libre = unico(doc, 'article[aria-labelledby="svc-custom"]');
const [explicacion, alcance] = varios(libre, "p").map((p) => texto(p));
servicios.push({
  id: "medida",
  nombre: texto(varios(doc, "#cotizar dt").at(-1)),
  gancho: texto(unico(libre, "h3")),
  descripcion: explicacion,
  precioTexto: alcance,
  incluye: [],
  opciones: [],
});

// ---------- Proyectos ----------
const imagen = async (img) => {
  const src = img.getAttribute("src");
  const nombre = path.basename(src);
  if (!desdeArchivo) await writeFile(path.join(PROYECTOS, nombre), Buffer.from(await (await pedir(src)).arrayBuffer()));
  return { src: `/proyectos/${nombre}`, ancho: Number(img.getAttribute("width")), alto: Number(img.getAttribute("height")), alt: img.getAttribute("alt") ?? "" };
};
await mkdir(PROYECTOS, { recursive: true });
const proyectos = [];
for (const art of varios(doc, 'article[aria-labelledby^="proj-"]')) {
  const id = art.getAttribute("aria-labelledby").slice(5);
  if (id === "bot") continue; // El bot de demostración va aparte: no es de un cliente.
  const [ancha, movil] = varios(art, "img");
  const parrafos = art.querySelectorAll("p").map((p) => texto(p));
  const detalles = [];
  for (const li of varios(art, "li a"))
    detalles.push({ ...(await imagen(unico(li, "img"))), nombre: texto(li), url: li.getAttribute("href") });
  const [categoria, cliente] = parrafos[0].split(/\. ?Cliente: ?/);
  proyectos.push({
    id,
    nombre: texto(unico(art, "h3")),
    categoria,
    cliente: cliente ?? falta(`el cliente de ${id}`),
    descripcion: parrafos[1],
    resena: {
      texto: texto(unico(art, "blockquote, figure p", "la reseña")).replace(/^“\s*|\s*”$/g, ""),
      autor: texto(varios(art, "figcaption").at(-1)),
      estrellas: Number(unico(art, '[role="img"][aria-label*="estrellas"]', "las estrellas").getAttribute("aria-label")[0]),
    },
    url: unico(art, 'a[target="_blank"][href^="http"]:not(li a)', "el enlace del proyecto").getAttribute("href"),
    ancha: await imagen(ancha),
    movil: await imagen(movil),
    detalles,
  });
}

// ---------- Textos del estudio ----------
const nosotros = unico(doc, "#nosotros");
const wa = new URL(unico(doc, 'a[href^="https://wa.me/"]').getAttribute("href"));
const instagram = unico(doc, 'a[href^="https://instagram.com/"]').getAttribute("href");
const bot = unico(doc, "#demo-bot");
// La web habla de «esta página» y «este sitio»; en la app esos textos apuntan a su propia pantalla.
const enLaApp = (t) => t.replace("el formulario de esta página", "el formulario de la pestaña Cotizar").replace("reales de este sitio", "reales del estudio");
const portada = await Promise.all(varios(unico(doc, "#inicio"), "img").slice(0, 2).map(imagen));
const estudio = {
  titular: texto(unico(doc, "#hero-title")),
  entrada: texto(varios(unico(doc, "#inicio"), "p")[0]),
  presentacion: texto(varios(nosotros, "p")[0]),
  compromisos: varios(nosotros, "li").map((li) => ({ titulo: texto(unico(li, "h4")), texto: texto(unico(li, "p")) })),
  proceso: varios(doc, "#proceso ol > li").map((li) => ({ titulo: texto(unico(li, "h3")), texto: texto(unico(li, "p")) })),
  preguntas: varios(doc, "#preguntas details").map((d) => ({ pregunta: texto(unico(d, "summary")), respuesta: varios(d, "p").map((p) => enLaApp(texto(p))) })),
  bot: {
    saludo: texto(bot.querySelectorAll("div").find((n) => n.childNodes.every((h) => h.nodeType === 3) && n.text.startsWith("Hola")), "el saludo del bot"),
    texto: enLaApp(texto(varios(bot, "h3 ~ p")[0])),
  },
  whatsapp: wa.pathname.slice(1),
  whatsappVisible: texto(varios(doc, "#contacto dd")[0]),
  instagram,
  ubicacion: texto(varios(doc, "#contacto dd").at(-1)),
};

// ---------- Términos y políticas ----------
/** Las piezas de un punto, en su orden: párrafos, listas y tablas. */
const bloques = (nodo) =>
  nodo.childNodes
    .filter((n) => n.nodeType === 1 && n.rawTagName !== "h2")
    .flatMap((n) => {
      if (n.rawTagName === "div") return bloques(n);
      if (n.rawTagName === "p") return { parrafo: texto(n) };
      if (n.rawTagName === "ul") return { lista: varios(n, "li").map((li) => texto(li)) };
      if (n.rawTagName === "table") return { columnas: varios(n, "th").map((c) => texto(c)), filas: varios(n, "tbody tr").map((f) => varios(f, "td").map((c) => texto(c))) };
      return falta(`cómo mostrar <${n.rawTagName}> en los textos legales`);
    });
async function documento(id) {
  const pagina = parse(await (await pedir(`/${id}/`)).text());
  const titulo = unico(pagina, "main h1");
  const [fecha, ...entrada] = varios(titulo.parentNode, "p").map((p) => texto(p));
  const secciones = varios(pagina, "main article section").map((s) => {
    const nodos = bloques(s);
    if (!nodos.length) falta(`el texto de ${texto(unico(s, "h2"))}`);
    return { titulo: texto(varios(s, "h2 span").at(-1)), bloques: nodos };
  });
  return { id, titulo: texto(titulo), fecha: /^Última actualización: (.+)\.$/.exec(fecha)?.[1] ?? falta(`la fecha de ${id}`), entrada, secciones };
}
const documentos = desdeArchivo ? [] : await Promise.all(["terminos", "privacidad", "cookies"].map(documento));

const salida = { actualizado: new Date().toISOString().slice(0, 10), origen: WEB, servicios, proyectos, portada: { ancha: portada[0], movil: portada[1] }, estudio };
await mkdir(path.join(RAIZ, "data"), { recursive: true });
await writeFile(path.join(RAIZ, "data", "catalogo.json"), JSON.stringify(salida, null, 2) + "\n");
if (documentos.length) await writeFile(path.join(RAIZ, "data", "legal.json"), JSON.stringify(documentos, null, 2) + "\n");
console.log(documentos.map((d) => `${d.titulo} (${d.fecha}): ${d.secciones.length} puntos.`).join("\n"));
console.log(`${servicios.length} servicios, ${servicios.flatMap((s) => s.opciones).length} precios, ${proyectos.length} proyectos, ${estudio.preguntas.length} preguntas.`);
