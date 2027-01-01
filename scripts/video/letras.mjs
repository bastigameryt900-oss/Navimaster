/**
 * «Con todas sus letras»: el video publicitario que explica qué es cada servicio, qué trae y cuánto cuesta, a partir de
 * data/guion-letras.json. Cada servicio es un envase que se da vuelta y muestra su etiqueta. Vertical (1080 × 1920), para redes.
 *
 *   TALLER=carpeta MODELOS=carpeta PYTHON=…/bin/python node scripts/video/letras.mjs letras.mp4
 *
 * Graba las voces (voz.py), dibuja los cuadros (letras.html) y compone la música y los sonidos (musica-letras.py).
 * En TALLER/3d ya tienen que estar los envases girando, los imanes, la lupa y los papeles (scripts/fotos/giros.sh).
 * Junto al video deja su portada, con el mismo nombre.
 *
 *   --mira 0,120,300    solo una hoja con esos cuadros, para revisar (usa la última voz)
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dibujante, ffmpeg, hoja, montar } from "./cuadros.mjs";
import { RAIZ } from "./servidor.mjs";

const TALLER = process.env.TALLER ?? join(tmpdir(), "video-letras");
const python = (...a) => {
  const r = spawnSync(process.env.PYTHON ?? "python3", a, { stdio: "inherit" });
  if (r.status) throw new Error(`falló ${a[0]}`);
};
const mira = process.argv.includes("--mira") && process.argv[process.argv.indexOf("--mira") + 1].split(",").map(Number);

mkdirSync(TALLER, { recursive: true });
if (!existsSync(join(TALLER, "tiempos.json"))) python(join(RAIZ, "scripts/video/voz.py"), join(RAIZ, "data/guion-letras.json"), TALLER);

const carpeta = mkdtempSync(join(tmpdir(), "letras-"));
const d = await dibujante("/scripts/video/letras.html", (ruta) => (/^\/3d\/|^\/tiempos\.json$/.test(ruta) && existsSync(join(TALLER, ruta)) ? join(TALLER, ruta) : undefined), { talla: 2 }); // Al doble y después reducido: así el texto queda parejo también cuando gira.
writeFileSync(join(TALLER, "golpes.json"), JSON.stringify(d.datos.golpes));
if (mira) {
  await d.cuadros(mira, carpeta);
  hoja(carpeta, mira.length, process.env.SALIDA ?? join(TALLER, "hoja.png"));
} else {
  await d.cuadros(Array.from({ length: d.total }, (_, n) => n), carpeta);
  const sonido = join(TALLER, "sonido.wav");
  python(join(RAIZ, "scripts/video/musica-letras.py"), TALLER, sonido);
  montar(carpeta, sonido, process.argv[2], { calidad: 18, ancho: 1080 });
  await d.imagen(() => window.portada(), join(carpeta, "portada.png"));
  ffmpeg("-i", join(carpeta, "portada.png"), "-vf", "scale=1080:-1:flags=lanczos", "-q:v", "2", process.argv[2].replace(/\.mp4$/, "-portada.jpg"));
}
await d.cerrar();
rmSync(carpeta, { recursive: true });
