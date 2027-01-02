/**
 * «En caso de…»: seis videos cortos, uno por servicio, a partir de data/guion-casos.json. En una caja de emergencia espera el
 * servicio: se rompe el vidrio, sale su envase y, letrero por letrero, el muro cuenta qué es y cuánto cuesta. Vertical (1080 × 1920).
 *
 *   TALLER=carpeta MODELOS=carpeta PYTHON=…/bin/python node scripts/video/casos.mjs web web.mp4
 *
 * Graba las voces (voz.py), dibuja los cuadros (casos.html y casos/web.js) y compone la música y los sonidos (musica-casos.py).
 * En TALLER/3d ya tienen que estar la caja, el vidrio, el martillo, los envases y el muro (scripts/fotos/casos.sh).
 * Junto al video deja su portada, con el mismo nombre.
 *
 *   --mira 0,120,300    solo una hoja con esos cuadros, para revisar (usa la última voz)
 *   --portada           solo la portada
 *   --dibuja            solo los cuadros, que quedan en TALLER/<caso>/cuadros
 *   --dibuja 430-570    solo ese tramo, para corregir algo sin repetir los demás
 *   --arma              solo el sonido y el video, con los cuadros ya dibujados
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dibujante, ffmpeg, hoja, montar } from "./cuadros.mjs";
import { RAIZ } from "./servidor.mjs";

const [CASO, SALIDA] = process.argv.slice(2);
const TALLER = process.env.TALLER ?? join(tmpdir(), "video-casos"), AQUI = join(TALLER, CASO);
const python = (...a) => {
  const r = spawnSync(process.env.PYTHON ?? "python3", a, { stdio: "inherit" });
  if (r.status) throw new Error(`falló ${a[0]}`);
};
const mira = process.argv.includes("--mira") && process.argv[process.argv.indexOf("--mira") + 1].split(",").map(Number);

mkdirSync(AQUI, { recursive: true });
if (!existsSync(join(AQUI, "tiempos.json"))) {
  const { casos, ...comun } = JSON.parse(readFileSync(join(RAIZ, "data/guion-casos.json"))), { mundo, escenas } = casos[CASO];
  writeFileSync(join(AQUI, "guion.json"), JSON.stringify({ ...comun, escenas: escenas.map((e) => ({ capitulo: e.escena, mundo, ...e })) }));
  python(join(RAIZ, "scripts/video/voz.py"), join(AQUI, "guion.json"), AQUI);
}

const pide = (que) => process.argv.includes(que);
const corrige = process.argv[process.argv.indexOf("--dibuja") + 1]?.match(/^(\d+)-(\d+)$/)?.slice(1).map(Number), nombre = (n) => `${String(n).padStart(4, "0")}.jpg`;
const carpeta = pide("--dibuja") || pide("--arma") ? join(AQUI, "cuadros") : mkdtempSync(join(tmpdir(), "casos-"));
mkdirSync(carpeta, { recursive: true });
const arma = () => {
  const sonido = join(AQUI, "sonido.wav");
  python(join(RAIZ, "scripts/video/musica-casos.py"), AQUI, sonido);
  montar(carpeta, sonido, SALIDA, { calidad: 19, ancho: 1080, audio: "192k" });
};
if (pide("--arma")) {
  arma();
  process.exit();
}
// Más grande y después reducido: así el texto queda parejo también cuando gira.
const d = await dibujante(`/scripts/video/casos.html?caso=${CASO}`, (ruta) => (ruta.startsWith("/3d/") ? join(TALLER, ruta) : ruta === "/tiempos.json" ? join(AQUI, ruta) : undefined), { talla: Number(process.env.TALLA) || 1.5 });
writeFileSync(join(AQUI, "golpes.json"), JSON.stringify(d.datos));
const portada = async () => {
  await d.imagen(() => window.portada(), join(AQUI, "portada.png"));
  ffmpeg("-i", join(AQUI, "portada.png"), "-vf", "scale=1080:-1:flags=lanczos", "-q:v", "2", SALIDA.replace(/\.mp4$/, "-portada.jpg"));
};
if (mira) {
  await d.cuadros(mira, carpeta);
  hoja(carpeta, mira.length, process.env.HOJA ?? join(AQUI, "hoja.png"));
} else if (pide("--portada")) await portada();
else if (corrige) {
  const [a, b] = corrige, aparte = mkdtempSync(join(AQUI, "tramo-"));
  await d.cuadros(Array.from({ length: b - a + 1 }, (_, i) => a + i), aparte);
  for (let i = 0; i <= b - a; i++) renameSync(join(aparte, nombre(i)), join(carpeta, nombre(a + i)));
  rmSync(aparte, { recursive: true });
} else {
  await d.cuadros(Array.from({ length: d.total }, (_, n) => n), carpeta);
  if (!pide("--dibuja")) arma();
  await portada();
}
await d.cerrar();
if (!pide("--dibuja")) rmSync(carpeta, { recursive: true });
