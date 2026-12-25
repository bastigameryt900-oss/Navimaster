/**
 * El anuncio a dos voces, entero, a partir de data/guion-anuncio.json. Sale en vertical (1080 × 1920), para redes.
 *
 *   MODELOS=carpeta PYTHON=…/bin/python node scripts/video/anuncio.mjs anuncio.mp4
 *
 * Graba las voces (voz.py), filma la app compilada en out/ (app.mjs), dibuja los cuadros (anuncio.html)
 * y compone la música y los sonidos (musica-anuncio.py). Cada parte queda guardada en TALLER.
 *
 *   --mira 0,120,300   solo una hoja con esos cuadros, para revisar (usa la última voz y la última filmación)
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { filmar } from "./app.mjs";
import { bucles, dibujante, ffmpeg, hoja, montar } from "./cuadros.mjs";
import { RAIZ } from "./servidor.mjs";

const TALLER = process.env.TALLER ?? join(tmpdir(), "video-anuncio");
const python = (...a) => {
  const r = spawnSync(process.env.PYTHON ?? "python3", a, { stdio: "inherit" });
  if (r.status) throw new Error(`falló ${a[0]}`);
};
const i = process.argv.indexOf("--mira");
const mira = i > 0 && process.argv[i + 1].split(",").map(Number);

mkdirSync(TALLER, { recursive: true });
const tiempos = join(TALLER, "tiempos.json");
if (!mira || !existsSync(tiempos)) python(join(RAIZ, "scripts/video/voz.py"), join(RAIZ, "data/guion-anuncio.json"), TALLER);
const de = Object.fromEntries(JSON.parse(readFileSync(tiempos, "utf8")).escenas.map((e) => [e.escena, e.desde]));
const app = join(TALLER, "app");
if (!mira || !existsSync(app)) await filmar(de, de.precio + 12, app);

const carpeta = mkdtempSync(join(tmpdir(), "anuncio-"));
const deBucles = bucles(carpeta);
const d = await dibujante("/scripts/video/anuncio.html", (ruta) => (ruta === "/tiempos.json" ? tiempos : ruta.startsWith("/app/") && existsSync(join(TALLER, ruta)) ? join(TALLER, ruta) : deBucles(ruta)));
writeFileSync(join(TALLER, "golpes.json"), JSON.stringify(d.datos.golpes));
if (mira) {
  await d.cuadros(mira, carpeta);
  hoja(carpeta, mira.length, process.env.SALIDA ?? join(TALLER, "hoja.png"));
} else {
  await d.cuadros(Array.from({ length: d.total }, (_, n) => n), carpeta);
  const sonido = join(TALLER, "sonido.wav");
  python(join(RAIZ, "scripts/video/musica-anuncio.py"), TALLER, sonido);
  montar(carpeta, sonido, process.argv[2], { calidad: 19 });
  ffmpeg("-i", process.argv[2], "-frames:v", "1", "-update", "1", join(TALLER, "primero.png"));
}
await d.cerrar();
rmSync(carpeta, { recursive: true });
