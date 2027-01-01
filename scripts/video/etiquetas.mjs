/**
 * Imprime las etiquetas que giros.py pega en la espalda de cada envase.
 *   TALLER=carpeta node scripts/video/etiquetas.mjs <carpeta de artes>
 * Dos por servicio: «antes», con todo por llenar, para cuando se da vuelta; y «despues», ya marcada y con los precios pegados,
 * para cuando se va. Los imanes salen de TALLER/3d, así que van primero (giros.py --que imanes).
 */
import { existsSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { dibujante } from "./cuadros.mjs";

const TALLER = process.env.TALLER ?? join(tmpdir(), "video-letras"), salida = process.argv[2];
const d = await dibujante("/scripts/video/etiqueta.html", (r) => (r.startsWith("/3d/") && existsSync(join(TALLER, r)) ? join(TALLER, r) : undefined), { ancho: 960, alto: 1480, talla: 1.5 });
const carpeta = mkdtempSync(join(tmpdir(), "etiquetas-"));
await d.cuadros(Array.from({ length: d.total }, (_, n) => n), carpeta, "png");
for (let n = 0; n < d.total; n++) renameSync(join(carpeta, `${String(n).padStart(4, "0")}.png`), join(salida, `etiqueta-${d.datos[n >> 1]}-${n % 2 ? "despues" : "antes"}.png`));
await sharp({ create: { width: 96, height: 148, channels: 3, background: "#fff" } }).png().toFile(join(salida, "etiqueta-blanca.png"));
await d.cerrar();
rmSync(carpeta, { recursive: true });
