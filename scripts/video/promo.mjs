/**
 * Dibuja el video promocional cuadro a cuadro con los datos reales del catálogo:
 * si cambia un precio, se vuelve a ejecutar y el video sale al día.
 *
 *   node scripts/video/promo.mjs                 public/media/promo.mp4 y promo.webp
 *   node scripts/video/promo.mjs --mira 0,40,80  una hoja con esos cuadros, para revisar
 *
 * La música la hace musica.py.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bucles, dibujante, ffmpeg, hoja, montar } from "./cuadros.mjs";
import { RAIZ } from "./servidor.mjs";

const i = process.argv.indexOf("--mira");
const mira = i > 0 && process.argv[i + 1].split(",").map(Number);
const carpeta = mkdtempSync(join(tmpdir(), "promo-"));
const d = await dibujante("/scripts/video/promo.html", bucles(carpeta));
const media = join(RAIZ, "public/media");
if (mira) {
  await d.cuadros(mira, carpeta);
  hoja(carpeta, mira.length, process.env.SALIDA ?? join(carpeta, "../promo-hoja.png"));
} else {
  await d.cuadros(Array.from({ length: d.total }, (_, n) => n), carpeta);
  const cartel = join(carpeta, "cartel.png");
  await d.imagen(() => window.pintar(0), cartel);
  ffmpeg("-i", cartel, "-c:v", "libwebp", "-quality", "86", join(media, "promo.webp"));
  const musica = join(carpeta, "musica.wav");
  const python = spawnSync(process.env.PYTHON ?? "python3", [join(RAIZ, "scripts/video/musica.py"), musica], { stdio: "inherit" });
  montar(carpeta, python.status === 0 && existsSync(musica) && musica, join(media, "promo.mp4"), { calidad: 24 });
}
await d.cerrar();
rmSync(carpeta, { recursive: true });
