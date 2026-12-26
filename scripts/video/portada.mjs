/**
 * La portada del video publicitario, en 1080 × 1920: la app saliendo del anillo, en 3D.
 *
 *   TALLER=… PYTHON=/ruta/a/python npm run portada -- portada.png
 *   BOCETO=1 …     chica y rápida, para probar
 *
 * El teléfono muestra un cuadro de la app ya filmada: hay que haber hecho antes el anuncio con el mismo TALLER.
 * Python necesita Blender como módulo (bpy) y fontTools con brotli y skia-pathops. Los textos están en scripts/3d/portada.py.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { dibujante } from "./cuadros.mjs";
import { RAIZ } from "./servidor.mjs";

const salida = resolve(process.argv[2] ?? "portada.png");
const filmada = join(process.env.TALLER ?? join(tmpdir(), "video-anuncio"), "app");
if (!existsSync(join(filmada, "toques.json"))) throw new Error(`No está ${filmada}: primero hay que hacer el anuncio (npm run anuncio) con el mismo TALLER.`);
// El inicio de la app, recién girado el anillo: entero y ya sin el aviso encima.
const { toques } = JSON.parse(readFileSync(join(filmada, "toques.json"), "utf8"));
const app = join(filmada, `${toques.find((t) => t.tipo === "sube").n + 5}.jpg`);
process.env.OBREROS = "1";

const trabajo = mkdtempSync(join(tmpdir(), "portada-"));
const archivos = { "/app.jpg": app, "/fondo.png": join(trabajo, "fondo.png") };
async function captura(pagina, archivo, medidas) {
  const d = await dibujante(`/scripts/video/portada.html${pagina}`, (ruta) => archivos[ruta], medidas);
  await d.imagen(() => {}, archivo);
  await d.cerrar();
}
try {
  const pantalla = join(trabajo, "pantalla.png");
  await captura("?pantalla", pantalla, { ancho: 975, alto: 2110 });
  const boceto = process.env.BOCETO ? ["--escala", "0.4", "--muestras", "20"] : [];
  const r = spawnSync(process.env.PYTHON ?? "python3", [join(RAIZ, "scripts/3d/portada.py"), "--pantalla", pantalla, "--salida", archivos["/fondo.png"], ...boceto], { stdio: ["ignore", "ignore", "inherit"] });
  if (r.status) throw new Error("No se pudo calcular la escena.");
  await captura("", salida);
  console.log(salida);
} finally {
  rmSync(trabajo, { recursive: true, force: true });
}
