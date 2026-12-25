/**
 * El video con voz de «Cómo trabajamos», entero, a partir de data/guion-proceso.json.
 *
 *   MODELOS=carpeta PYTHON=…/bin/python node scripts/video/proceso.mjs
 *
 * Graba la voz (voz.py), compone la música (musica-proceso.py), dibuja los cuadros (proceso.html) y deja
 * public/media/proceso.mp4, .webp y .vtt, y data/video-proceso.json con los capítulos que usa el reproductor.
 *
 *   --mira 0,120,300   solo una hoja con esos cuadros, para revisar (usa la última voz)
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bucles, dibujante, ffmpeg, hoja, montar } from "./cuadros.mjs";
import { RAIZ } from "./servidor.mjs";

const TALLER = process.env.TALLER ?? join(tmpdir(), "video-proceso");
const GUION = join(RAIZ, "data/guion-proceso.json");
const DIBUJOS = ["hola", "charla", "piezas", "productos", "entrega", "compromisos", "cierre"];
for (const { capitulo, escena } of JSON.parse(readFileSync(GUION, "utf8")).escenas)
  if (!DIBUJOS.includes(escena)) throw new Error(`«${capitulo}»: la escena tiene que ser una de estas: ${DIBUJOS.join(", ")}.`);

const python = (...a) => {
  const r = spawnSync(process.env.PYTHON ?? "python3", a, { stdio: "inherit" });
  if (r.status) throw new Error(`falló ${a[0]}`);
};
const i = process.argv.indexOf("--mira");
const mira = i > 0 && process.argv[i + 1].split(",").map(Number);

mkdirSync(TALLER, { recursive: true });
if (!mira || !existsSync(join(TALLER, "tiempos.json"))) python(join(RAIZ, "scripts/video/voz.py"), GUION, TALLER);
const carpeta = mkdtempSync(join(tmpdir(), "proceso-"));
const deBucles = bucles(carpeta);
const d = await dibujante("/scripts/video/proceso.html", (ruta) => (ruta === "/tiempos.json" ? join(TALLER, "tiempos.json") : deBucles(ruta)));

const media = join(RAIZ, "public/media");
if (mira) {
  if (process.argv.includes("--cartel")) await d.imagen(() => window.pintarCartel(), join(TALLER, "cartel.png"));
  await d.cuadros(mira, carpeta);
  hoja(carpeta, mira.length, process.env.SALIDA ?? join(TALLER, "hoja.png"));
} else {
  await d.cuadros(Array.from({ length: d.total }, (_, n) => n), carpeta);
  const cartel = join(carpeta, "cartel.png");
  await d.imagen(() => window.pintarCartel(), cartel);
  ffmpeg("-i", cartel, "-vf", "scale=720:-1:flags=lanczos", "-c:v", "libwebp", "-quality", "88", join(media, "proceso.webp"));
  const sonido = join(TALLER, "sonido.wav");
  python(join(RAIZ, "scripts/video/musica-proceso.py"), TALLER, sonido);
  const { textos, ...capitulos } = d.datos;
  montar(carpeta, sonido, join(media, "proceso.mp4"), { calidad: 25, claves: capitulos.capitulos.map((c) => c.desde) });
  const hora = (s) => new Date(Math.max(0, s) * 1000).toISOString().slice(11, 23);
  writeFileSync(join(media, "proceso.vtt"), `WEBVTT\n\n${textos.map((t) => `${hora(t.desde)} --> ${hora(t.hasta)}\n${t.texto}`).join("\n\n")}\n`);
  writeFileSync(join(RAIZ, "data/video-proceso.json"), `${JSON.stringify(capitulos, null, 2)}\n`);
  if (process.env.COPIA) copyFileSync(join(media, "proceso.mp4"), process.env.COPIA);
}
await d.cerrar();
rmSync(carpeta, { recursive: true });
