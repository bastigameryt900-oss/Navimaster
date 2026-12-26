/**
 * Las imágenes fijas del sitio, sacadas de las mismas escenas de papel que se mueven en la página: quedan en su lugar
 * donde el 3D no puede dibujarse, las estampillas del formulario y lo que se ve al compartir un enlace.
 *
 *   npm run web:fotos                  todas
 *   npm run web:fotos -- robot         solo las que empiezan así
 *   npm run web:fotos -- compartir     las de los enlaces: son la portada de web/sitio, así que primero va npm run web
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

/** Lo que muestran WhatsApp y las redes junto al enlace: la portada, sin botones. */
async function compartir() {
  const { servidor } = await import("../servir.mjs");
  await new Promise((r) => servidor.listen(0, r));
  const fotos = [["/", "es-CL", ["og-image.jpg", "og-image.png"]], ["/en/", "en-GB", ["og-image-en.jpg"]], ["/pt/", "pt-BR", ["og-image-pt.jpg"]]];
  await Promise.all(
    fotos.map(async ([ruta, locale, archivos]) => {
      // Con el movimiento reducido, la ciudad ya está desplegada al abrir.
      const pagina = await navegador.newPage({ viewport: { width: 1200, height: 640 }, deviceScaleFactor: 2, reducedMotion: "reduce", locale });
      await pagina.goto(`http://localhost:${servidor.address().port}${ruta}`);
      await pagina.addStyleTag({ content: ".cabecera > :not(.marca), .flotantes, .avisos, .portada-baja { display: none !important } .portada .acciones { height: 0; margin-top: -14px; overflow: hidden } .portada-texto { padding-block: 44px 290px !important; gap: 14px !important } .portada-titulo { max-width: 1010px; font-size: 104px !important } .portada .entrada { font-size: 23px !important }" });
      // Al cambiar de tamaño, la ciudad se corta de nuevo alrededor del texto.
      await pagina.setViewportSize({ width: 1200, height: 630 });
      await pagina.waitForFunction(() => document.querySelector(".portada-escena").dataset.modo === "vivo");
      await pagina.waitForTimeout(1500);
      const foto = sharp(await pagina.screenshot()).resize(1200, 630, { kernel: "lanczos3" });
      for (const a of archivos) await (a.endsWith("png") ? foto.clone().png({ palette: true, colours: 200, effort: 10 }) : foto.clone().jpeg({ quality: 86, mozjpeg: true })).toFile(path.join(process.env.SALIDA ?? path.join(WEB, "publico"), a));
      console.log(archivos.join(" y "));
    }),
  );
  servidor.close();
}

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
  if (!pedidas.length || pedidas.includes("compartir")) await compartir();
} finally {
  await navegador.close();
}
