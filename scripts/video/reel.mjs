/**
 * El reel con el trabajo de Aurora Studios, a partir de data/guion-reel.json. Sale en vertical (1080 × 1920), para redes.
 *
 *   TALLER=carpeta MODELOS=carpeta PYTHON=…/bin/python node scripts/video/reel.mjs reel.mp4
 *
 * Graba las voces (voz.py), dibuja los cuadros (reel.html) y compone la música y los sonidos (musica-reel.py).
 * En TALLER ya tienen que estar las piezas que se hacen una sola vez:
 *   3d/        los teléfonos con su traje y los papeles (scripts/fotos/telefonos.sh)
 *   fotos/     las fotos de producto en capas (scripts/fotos/capas.py)
 *   carteles/  los títulos de esas fotos (scripts/fotos/carteles.mjs)
 *   paginas/   las páginas filmadas (scripts/video/paginas.mjs)
 *
 * Junto al video deja su portada, con el mismo nombre.
 *
 *   --mira 0,120,300    solo una hoja con esos cuadros, para revisar (usa la última voz)
 *   --kenpo kenpo-fila  la misma pieza, con otra versión de esa página
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dibujante, hoja, montar } from "./cuadros.mjs";
import { GRADOS } from "./paginas.mjs";
import { RAIZ } from "./servidor.mjs";

const TALLER = process.env.TALLER ?? join(tmpdir(), "video-reel");
const python = (...a) => {
  const r = spawnSync(process.env.PYTHON ?? "python3", a, { stdio: "inherit" });
  if (r.status) throw new Error(`falló ${a[0]}`);
};
const opcion = (n) => process.argv.includes(n) && process.argv[process.argv.indexOf(n) + 1];
const mira = opcion("--mira") && opcion("--mira").split(",").map(Number);
const kenpo = opcion("--kenpo") || "kenpo";

mkdirSync(TALLER, { recursive: true });
if (!existsSync(join(TALLER, "tiempos.json"))) python(join(RAIZ, "scripts/video/voz.py"), join(RAIZ, "data/guion-reel.json"), TALLER);
writeFileSync(join(TALLER, "grados.json"), JSON.stringify(GRADOS));

const carpeta = mkdtempSync(join(tmpdir(), "reel-"));
const d = await dibujante(`/scripts/video/reel.html?kenpo=${kenpo}`, (ruta) => (/^\/(3d|fotos|carteles|paginas)\/|^\/(tiempos|grados)\.json$/.test(ruta) && existsSync(join(TALLER, ruta)) ? join(TALLER, ruta) : undefined));
writeFileSync(join(TALLER, "golpes.json"), JSON.stringify(d.datos.golpes));
if (mira) {
  await d.cuadros(mira, carpeta);
  hoja(carpeta, mira.length, process.env.SALIDA ?? join(TALLER, "hoja.png"));
} else {
  await d.cuadros(Array.from({ length: d.total }, (_, n) => n), carpeta);
  const sonido = join(TALLER, "sonido.wav");
  python(join(RAIZ, "scripts/video/musica-reel.py"), TALLER, sonido);
  montar(carpeta, sonido, process.argv[2], { calidad: 18 });
  await d.imagen(() => window.portada(), process.argv[2].replace(/\.mp4$/, "-portada.jpg"));
}
await d.cerrar();
rmSync(carpeta, { recursive: true });
