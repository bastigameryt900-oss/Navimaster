/**
 * Las imágenes fijas del sitio, sacadas de las mismas escenas de papel que se mueven en la página: quedan en su lugar
 * donde el 3D no puede dibujarse, y las estampillas del formulario.
 *
 *   npm run web:fotos              todas
 *   npm run web:fotos -- robot     solo las que empiezan así
 */
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SERVICIOS = ["bots", "web", "apps", "reels", "video", "medida"];
const FOTOS = [["ciudad", 1800, 760], ["robot", 900, 900], ["avion", 900, 900], ["encomienda", 1000, 1000], ["puerto", 1800, 640], ...SERVICIOS.map((s) => [`modelo-${s}`, 900, 900]), ...SERVICIOS.map((s) => [`sello-${s}`, 300, 300])];
const pedidas = process.argv.slice(2);

const { outputFiles } = await build({ entryPoints: [path.join(WEB, "fotos/escenas.ts")], bundle: true, write: false, format: "iife", alias: { "@": path.dirname(WEB) }, logLevel: "warning" });
const { chromium } = createRequire(import.meta.url)("playwright");
const navegador = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
await mkdir(path.join(WEB, "publico/img"), { recursive: true });
try {
  const pagina = await navegador.newPage();
  pagina.on("pageerror", (e) => console.error(e.message));
  await pagina.addScriptTag({ content: outputFiles[0].text });
  for (const [nombre, w, h] of FOTOS) {
    if (pedidas.length && !pedidas.some((p) => nombre.startsWith(p))) continue;
    // Al doble y después reducida: los cantos quedan limpios.
    const url = await pagina.evaluate(([n, a, b]) => window.retratar(n, a, b), [nombre, w * 2, h * 2]);
    const destino = path.join(process.env.SALIDA ?? path.join(WEB, "publico/img"), `${nombre}.webp`);
    const { size } = await sharp(Buffer.from(url.split(",")[1], "base64")).resize(w, h, { kernel: "lanczos3" }).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(destino);
    console.log(`${nombre} ${w}×${h} · ${(size / 1024).toFixed(0)} KB`);
  }
} finally {
  await navegador.close();
}
