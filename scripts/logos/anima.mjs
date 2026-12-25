/**
 * Los logos en movimiento: un video por logo y por fondo, que dibuja anima.html.
 *
 *   node scripts/logos/anima.mjs <carpeta de salida>
 *   node scripts/logos/anima.mjs --mira 10,40,70 hoja.png   una hoja con esos cuadros de cada logo
 */
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dibujante, hoja, montar } from "../video/cuadros.mjs";
import { carpetaDe, LOGOS } from "./componer.mjs";

const [, , salida, cuales, archivo] = process.argv;
const trabajo = mkdtempSync(join(tmpdir(), "logos-"));
const d = await dibujante("/scripts/logos/anima.html", undefined, { ancho: 1080, alto: 1080 });
const { cuadros } = d.datos;
if (salida === "--mira") {
  const lista = LOGOS.flatMap((_, i) => cuales.split(",").map((n) => i * cuadros + Number(n)));
  await d.cuadros(lista, trabajo);
  hoja(trabajo, lista.length, archivo);
} else {
  for (const [f, fondo] of ["oscuro", "claro"].entries())
    for (const [i, logo] of LOGOS.entries()) {
      const carpeta = join(trabajo, `${fondo}-${i}`);
      mkdirSync(carpeta);
      const desde = (f * LOGOS.length + i) * cuadros;
      await d.cuadros(Array.from({ length: cuadros }, (_, n) => desde + n), carpeta);
      montar(carpeta, null, join(salida, carpetaDe(logo), `animado-fondo-${fondo}.mp4`), { calidad: 16 });
    }
}
await d.cerrar();
rmSync(trabajo, { recursive: true });
