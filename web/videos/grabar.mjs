/**
 * Graba los videos con voz de la web, en el mundo de papel, y los deja en web/publico/media.
 *
 *   npm run web:videos                                los dos
 *   npm run web:videos -- proceso                     solo «Cómo trabajamos»
 *   npm run web:videos -- servicios --mira 0,120,300  una hoja con esos cuadros, para revisar
 *   npm run web:videos -- servicios --tramo 160-735,900-960   solo dibuja de nuevo esos tramos, sobre los cuadros de CARPETA
 *   npm run web:videos -- proceso --portada          solo la imagen que se ve antes de reproducir
 *
 * La voz y la música son las mismas de los videos de la app (public/media): aquí solo cambia lo que se ve. Los dibujos
 * están puestos con los tiempos de web/videos/tiempos.json; si la voz es otra, toma los que dejó `npm run explicacion` o
 * `npm run proceso` en su TALLER y los acomoda. Se dibuja a una vez y media y después se reduce: así las letras quedan
 * limpias. Necesita ffmpeg. En OBREROS va cuántos navegadores dibujan a la vez, en TRABAJO dónde guardar los cuadros y en
 * SALIDA dónde dejar el resultado.
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { cpus, tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";
import { ffmpeg, montar } from "../../scripts/video/cuadros.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const [WEB, RAIZ] = [path.dirname(AQUI), path.resolve(AQUI, "../..")];
const pedido = process.argv.slice(2);
const mira = pedido.includes("--mira") ? pedido[pedido.indexOf("--mira") + 1].split(",").map(Number) : null;
const rangos = pedido.includes("--tramo") ? pedido[pedido.indexOf("--tramo") + 1].split(",").map((r) => r.split("-").map(Number)) : null;
const cuales = ["servicios", "proceso"].filter((c) => pedido.includes(c) || !pedido.some((x) => x === "servicios" || x === "proceso"));
const TRABAJO = process.env.TRABAJO ?? path.join(RAIZ, "node_modules/.cache/videos-web");
const SALIDA = process.env.SALIDA ?? path.join(WEB, "publico/media");
/** Qué cuadro queda de portada antes de reproducir. */
const PORTADA = { servicios: 150, proceso: 196 };
/** Lo que no va en la portada: los subtítulos y, donde el telón a medio abrir la cortaría, la bajada. */
const SIN = { servicios: ".dicho", proceso: ".dicho, .bajada" };
const soloPortada = pedido.includes("--portada");
const PORTATILES = { ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp" };

const leer = (...x) => JSON.parse(readFileSync(path.join(...x), "utf8"));
/** Los tiempos de cada palabra, si no son los de tiempos.json. Se sabe por los subtítulos y los capítulos del video. */
function otraVoz(cual) {
  const { capitulos } = leer(RAIZ, `data/video-${cual}.json`);
  const dice = readFileSync(path.join(RAIZ, `public/media/${cual}.vtt`), "utf8").split("\n").filter((x) => x && !/^WEBVTT|-->/.test(x)).join(" ");
  const calza = (v) => v.escenas.every((e, i) => Math.abs(e.desde / 30 - capitulos[i].desde) < 0.02) && v.escenas.flatMap((e) => e.frases.flat().filter((x) => typeof x === "string")).join(" ") === dice;
  const taller = path.join(process.env.TALLER ?? path.join(tmpdir(), `video-${cual}`), "tiempos.json");
  if (existsSync(taller)) {
    const v = leer(taller);
    const nueva = {
      cuadros: v.cuadros,
      escenas: v.escenas.map((e) => ({
        desde: e.desde, dura: e.dura, calla: e.calla - e.desde, mundo: e.mundo, servicio: e.servicio,
        frases: [...new Set(e.palabras.map((p) => p.frase))].map((n) => e.palabras.filter((p) => p.frase === n).flatMap((p) => [p.en - e.desde, p.t])),
      })),
    };
    if (calza(nueva)) return nueva;
  }
  if (calza(leer(AQUI, "tiempos.json")[cual])) return null;
  throw new Error(`La voz de public/media/${cual}.mp4 cambió y faltan sus tiempos: indica en TALLER la carpeta donde se grabó.`);
}

const { outputFiles } = await build({
  entryPoints: [path.join(AQUI, "pelicula.ts"), path.join(AQUI, "pelicula.css")],
  bundle: true, write: false, outdir: "/", format: "esm", target: "chrome130", jsx: "automatic", logLevel: "warning",
  alias: { "@": RAIZ }, define: { "process.env.NODE_ENV": '"production"', VISTA_PREVIA: "false" }, external: ["./fuentes/*", "./img/*"],
});
const [guion, estilo] = [".js", ".css"].map((x) => outputFiles.find((f) => f.path.endsWith(x)).text);
let [hojas, voz] = ["", null];
const servidor = createServer((q, r) => {
  const ruta = new URL(q.url, "http://x").pathname;
  const da = (tipo, que) => r.writeHead(200, { "content-type": tipo, "cache-control": "max-age=600" }).end(que);
  if (ruta === "/") return da("text/html; charset=utf-8", '<!doctype html><html lang="es-CL" data-theme="light"><link rel="stylesheet" href="/pelicula.css"><body><script type="module" src="/pelicula.js"></script>');
  if (ruta === "/pelicula.js") return da("text/javascript", guion);
  if (ruta === "/voz.json") return da("application/json", JSON.stringify(voz));
  if (ruta === "/pelicula.css") return da("text/css", estilo);
  const archivo = ruta.startsWith("/hojas/") ? path.join(hojas, path.basename(ruta)) : ruta.startsWith("/fuentes/") ? path.join(WEB, ruta) : path.join(WEB, "publico", ruta);
  try {
    da(PORTATILES[path.extname(archivo)] ?? "application/octet-stream", readFileSync(archivo));
  } catch {
    r.writeHead(404).end();
  }
});
await new Promise((r) => servidor.listen(0, "127.0.0.1", r));

const { chromium } = createRequire(import.meta.url)("playwright");
const obreros = Number(process.env.OBREROS) || Math.max(1, Math.min(3, cpus().length - 1));
/** Cada obrero es un navegador aparte: así se reparten los núcleos. */
async function abrir(cual) {
  const navegador = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await navegador.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: Number(process.env.PUNTOS) || 1.5 });
  const falla = new Promise((_, corta) => p.on("pageerror", (e) => (console.error(e.stack), corta(e))));
  falla.catch(() => {});
  p.on("console", (m) => m.type() === "error" && !/favicon/.test(m.location().url) && console.error(m.text(), m.location().url));
  await p.goto(`http://127.0.0.1:${servidor.address().port}/?cual=${cual}`);
  await Promise.race([p.waitForFunction("window.listo", null, { timeout: 90000 }), falla]);
  return { p, navegador };
}
const foto = (p, archivo) => p.screenshot({ path: archivo, ...(archivo.endsWith("png") ? { type: "png" } : { type: "jpeg", quality: 100 }) });

async function portada(p, cual) {
  await p.evaluate((x) => window.pintar(x, true), PORTADA[cual]);
  await p.addStyleTag({ content: `:is(${SIN[cual]}) { display: none !important }` });
  await sharp(await p.screenshot()).resize(900).webp({ quality: 80, effort: 6 }).toFile(path.join(SALIDA, `${cual}.webp`));
}

for (const cual of cuales) {
  voz = otraVoz(cual);
  if (soloPortada) {
    const { p, navegador } = await abrir(cual);
    await portada(p, cual);
    await navegador.close();
    continue;
  }
  const carpeta = (rangos && process.env.CARPETA) || path.join(TRABAJO, `${cual}-${Date.now()}`);
  hojas = path.join(carpeta, "hojas");
  for (const c of [hojas, path.join(carpeta, "cuadros"), SALIDA]) mkdirSync(c, { recursive: true });
  const taller = await Promise.all(Array.from({ length: obreros }, () => abrir(cual)));
  const { total, vueltas } = await taller[0].p.evaluate(() => ({ total: window.TOTAL, vueltas: window.hojas }));
  /** Reparte la lista en tramos seguidos: dentro de uno, cada cuadro sigue al anterior. */
  const repartir = async (lista, hacer, largo = 24) => {
    let sigue = 0;
    await Promise.all(taller.map(async ({ p }) => {
      while (sigue < lista.length) {
        const desde = sigue;
        sigue += largo;
        for (let i = desde; i < Math.min(lista.length, desde + largo); i++) await hacer(p, lista[i], i);
      }
    }));
  };
  const lista = mira ?? Array.from({ length: total }, (_, i) => i).filter((n) => !rangos || rangos.some(([a, b]) => n >= a && n <= b));
  // Primero, el retrato de cada hoja que después se da vuelta.
  await repartir(vueltas.filter((v) => lista.some((n) => n >= v && n < v + 18)), async (p, n) => {
    await p.evaluate((x) => window.pintar(x, true), n);
    await foto(p, path.join(hojas, `${n}.png`));
  }, 1);
  const t0 = Date.now();
  let hechos = 0;
  await repartir(lista, async (p, n, i) => {
    await p.evaluate((x) => window.pintar(x), n);
    await foto(p, path.join(carpeta, "cuadros", `${String(mira ? i : n).padStart(4, "0")}.jpg`));
    if (++hechos % 300 === 0) console.log(`${cual}: ${hechos} de ${lista.length} · ${((Date.now() - t0) / 1000 / hechos).toFixed(2)} s por cuadro`);
  }, mira ? 1 : 24);
  if (mira) {
    const columnas = Number(process.env.COLUMNAS) || Math.min(8, lista.length);
    const salida = path.join(SALIDA === path.join(WEB, "publico/media") ? carpeta : SALIDA, `mira-${cual}.jpg`);
    ffmpeg("-framerate", "1", "-i", path.join(carpeta, "cuadros/%04d.jpg"), "-vf", `scale=${process.env.LADO ?? 240}:-1:flags=lanczos,tile=${columnas}x${Math.ceil(lista.length / columnas)}:padding=6:color=gray`, "-frames:v", "1", "-q:v", "2", salida);
    console.log(salida, `${((Date.now() - t0) / 1000 / lista.length).toFixed(2)} s por cuadro`);
  } else {
    await portada(taller[0].p, cual);
    const voz = path.join(carpeta, "voz.m4a");
    ffmpeg("-i", path.join(RAIZ, `public/media/${cual}.mp4`), "-map", "0:a:0", "-c:a", "copy", voz);
    const { capitulos } = JSON.parse(readFileSync(path.join(RAIZ, `data/video-${cual}.json`), "utf8"));
    montar(path.join(carpeta, "cuadros"), null, path.join(carpeta, "mudo.mp4"), { calidad: Number(process.env.CALIDAD) || 27, claves: capitulos.map((c) => c.desde), ancho: 720 });
    ffmpeg("-i", path.join(carpeta, "mudo.mp4"), "-i", voz, "-map", "0:v:0", "-map", "1:a:0", "-c", "copy", "-movflags", "+faststart", path.join(SALIDA, `${cual}.mp4`));
    console.log(`${cual}: ${total} cuadros en ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  }
  await Promise.all(taller.map((x) => x.navegador.close()));
}
servidor.close();
