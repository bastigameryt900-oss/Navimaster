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
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

const carpeta = mkdtempSync(join(tmpdir(), "casos-"));
const d = await dibujante(`/scripts/video/casos.html?caso=${CASO}`, (ruta) => (ruta.startsWith("/3d/") ? join(TALLER, ruta) : ruta === "/tiempos.json" ? join(AQUI, ruta) : undefined), { talla: Number(process.env.TALLA) || 1.5 }); // Más grande y después reducido: así el texto queda parejo también cuando gira.
writeFileSync(join(AQUI, "golpes.json"), JSON.stringify(d.datos));
const portada = async () => {
  await d.imagen(() => window.portada(), join(carpeta, "portada.png"));
  ffmpeg("-i", join(carpeta, "portada.png"), "-vf", "scale=1080:-1:flags=lanczos", "-q:v", "2", SALIDA.replace(/\.mp4$/, "-portada.jpg"));
};
if (process.argv.includes("--portada")) await portada();
else if (mira) {
  await d.cuadros(mira, carpeta);
  hoja(carpeta, mira.length, process.env.HOJA ?? join(AQUI, "hoja.png"));
} else {
  await d.cuadros(Array.from({ length: d.total }, (_, n) => n), carpeta);
  const sonido = join(AQUI, "sonido.wav");
  python(join(RAIZ, "scripts/video/musica-casos.py"), AQUI, sonido);
  montar(carpeta, sonido, SALIDA, { calidad: 19, ancho: 1080 });
  await portada();
}
await d.cerrar();
rmSync(carpeta, { recursive: true });
