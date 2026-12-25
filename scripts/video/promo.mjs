/**
 * Dibuja el video promocional cuadro a cuadro con los datos reales del catálogo:
 * si cambia un precio, se vuelve a ejecutar y el video sale al día.
 *
 *   node scripts/video/promo.mjs                 public/media/promo.mp4 y promo.webp
 *   node scripts/video/promo.mjs --mira 0,40,80  una hoja con esos cuadros, para revisar
 *
 * Necesita ffmpeg y Playwright con Chromium. La música la hace musica.py.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { cpus, tmpdir } from "node:os";
import { join } from "node:path";
import { RAIZ, servir } from "./servidor.mjs";

const require = createRequire(import.meta.url);
const mira = process.argv.includes("--mira") && process.argv[process.argv.indexOf("--mira") + 1].split(",").map(Number);
const trabajo = mkdtempSync(join(tmpdir(), "promo-"));
const ffmpeg = (...a) => {
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...a], { stdio: "inherit" });
  if (r.status) throw new Error("ffmpeg falló");
};

// Los cuadros de cada bucle 3D: los originales si se indican, o sacados de sus videos.
let cuadros = process.env.CUADROS;
if (!cuadros) {
  cuadros = join(trabajo, "cuadros");
  for (const s of ["bots", "web", "reels", "video", "medida"]) {
    mkdirSync(join(cuadros, s), { recursive: true });
    ffmpeg("-i", join(RAIZ, `public/media/${s}.mp4`), "-start_number", "0", join(cuadros, s, "%04d.png"));
  }
}
/** En qué cuadro del bucle empieza cada video (ver scripts/3d/servicios.sh). */
const INICIO = { bots: 58, web: 20, reels: 2, video: 62, medida: 58 };

const servidor = await servir((ruta) => {
  const [, bucle, n] = ruta.match(/^\/cuadros\/(\w+)\/(\d+)\.png$/) ?? [];
  if (!bucle) return;
  const i = process.env.CUADROS ? Number(n) : (Number(n) - INICIO[bucle] + 96) % 96;
  return join(cuadros, bucle, `${String(i).padStart(4, "0")}.png`);
});

const { chromium } = require("playwright");
const navegador = await chromium.launch();
async function abrir() {
  const p = await navegador.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("pageerror", (e) => console.error(e.message));
  p.on("console", (m) => m.type() === "error" && console.error(m.text(), m.location().url));
  await p.goto(`${servidor.url}/scripts/video/promo.html`);
  await p.waitForFunction("window.listo", null, { timeout: 30000 });
  return p;
}
async function dibujar(p, n, archivo) {
  await p.evaluate((x) => window.pintar(x), n);
  await p.screenshot({ path: archivo, type: archivo.endsWith("png") ? "png" : "jpeg", ...(archivo.endsWith("png") ? {} : { quality: 100 }) });
}

const obreros = Math.max(1, Math.min(3, cpus().length - 1));
const paginas = await Promise.all(Array.from({ length: obreros }, abrir));
const total = await paginas[0].evaluate(() => window.TOTAL);
const lista = mira || Array.from({ length: total }, (_, i) => i);
const nombre = (i) => join(trabajo, `${String(i).padStart(4, "0")}.jpg`);
const t0 = Date.now();
// Cada página toma un tramo seguido: así aprovecha los cuadros 3D que ya cargó.
const parte = Math.ceil(lista.length / obreros);
await Promise.all(paginas.map(async (p, k) => {
  for (let i = k * parte; i < Math.min(lista.length, (k + 1) * parte); i++) await dibujar(p, lista[i], nombre(i));
}));
console.log(`${lista.length} cuadros en ${((Date.now() - t0) / 1000).toFixed(1)} s`);

const salida = process.env.SALIDA ?? join(RAIZ, "public/media");
if (mira) {
  const columnas = Math.min(8, lista.length);
  ffmpeg("-framerate", "1", "-i", join(trabajo, "%04d.jpg"), "-vf", `scale=${process.env.ANCHO ?? 270}:-1,tile=${columnas}x${Math.ceil(lista.length / columnas)}:padding=6:color=gray`, "-frames:v", "1", join(salida, "promo-hoja.png"));
} else {
  await dibujar(paginas[0], 0, join(trabajo, "cartel.png"));
  ffmpeg("-i", join(trabajo, "cartel.png"), "-c:v", "libwebp", "-quality", "86", join(salida, "promo.webp"));
  const musica = join(trabajo, "musica.wav");
  const python = spawnSync(process.env.PYTHON ?? "python3", [join(RAIZ, "scripts/video/musica.py"), musica], { stdio: "inherit" });
  const suena = python.status === 0 && existsSync(musica);
  ffmpeg("-framerate", "30", "-i", join(trabajo, "%04d.jpg"), ...(suena ? ["-i", musica] : []),
    "-vf", "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "20", "-g", "60",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", ...(suena ? ["-c:a", "aac", "-b:a", "160k", "-shortest"] : []), "-movflags", "+faststart", join(salida, "promo.mp4"));
}
await navegador.close();
servidor.cerrar();
rmSync(trabajo, { recursive: true });
