/**
 * Fotografía la portada 3D de la app para lo que no puede dibujarla en vivo:
 *   public/media/puerta-{dia,noche}.webp   teléfonos sin WebGL 2 o demasiado lentos
 *   app/opengraph-image.png                lo que se ve al compartir el enlace
 *
 *   node scripts/generar-laminas.mjs       (necesita Playwright con Chromium)
 */
import { createRequire } from "node:module";
import { join } from "node:path";
import sharp from "sharp";
import { marca } from "../lib/marca.ts";
import { RAIZ, servir } from "./video/servidor.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const servidor = await servir();
const navegador = await chromium.launch();

async function lamina({ ancho, alto, escala = 1, caja, z, dia, encima = "" }) {
  const p = await navegador.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: escala });
  await p.goto(`${servidor.url}/data/catalogo.json`); // Cualquier dirección propia sirve de punto de partida.
  await p.setContent(`<!doctype html><style>
    @font-face { font-family: Archivo; src: url(/app/fonts/archivo.woff2); font-weight: 100 900; font-stretch: 62% 125%; }
    @font-face { font-family: Geist; src: url(/app/fonts/geist.woff2); font-weight: 100 900; }
    * { box-sizing: border-box; margin: 0 } body { width: ${ancho}px; height: ${alto}px; overflow: hidden; position: relative }
    canvas { position: absolute; inset: 0; width: 100%; height: 100% }
  </style><canvas></canvas>${encima}<script type="module">
    import { prepararLienzo } from "/lib/escena/lienzo.ts";
    const foto = new Image();
    foto.src = "/public/media/puerta.webp";
    await foto.decode();
    await Promise.all(["800 90px Archivo", "600 30px Geist"].map((f) => document.fonts.load(f)));
    prepararLienzo(document.querySelector("canvas"), foto)(${z}, ${dia}, 0, ${JSON.stringify(caja)});
    window.listo = true;
  </script>`);
  await p.waitForFunction("window.listo", null, { timeout: 20000 });
  const foto = await p.screenshot();
  await p.close();
  return sharp(foto);
}

const caja = { x: 0, y: 0, w: 720, h: 800, lados: 1 };
const media = (n) => join(RAIZ, "public/media", n);
// La de día se multiplica por el color de la página (.puerta-fija): su fondo tiene que ser blanco y no crema.
const aBlanco = marca.crema.match(/[0-9a-f]{2}/gi).map((c) => 255 / parseInt(c, 16));
await (await lamina({ ancho: 720, alto: 800, caja, z: 0.7, dia: 1 })).removeAlpha().linear(aBlanco, [0, 0, 0]).webp({ quality: 88 }).toFile(media("puerta-dia.webp"));
await (await lamina({ ancho: 720, alto: 800, caja, z: 0, dia: 0 })).webp({ quality: 88 }).toFile(media("puerta-noche.webp"));

// Para compartir: de noche, con la A grande a la derecha y el titular de la web.
const encima = `<div style="position:absolute;left:64px;top:56px;display:flex;align-items:center;gap:14px;color:#fdfcf9;font:400 30px Geist;letter-spacing:-.03em">
    <svg width="50" height="50" viewBox="0 0 100 100"><rect width="100" height="100" rx="24" fill="#15141b"/><rect x="1" y="1" width="98" height="98" rx="23" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="2"/><g transform="translate(50 50) scale(.6) translate(-50 -50)"><path d="M16.5 81L50 15l33.5 66" fill="none" stroke="#fdfcf9" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M33.5 89a16.5 16.5 0 0 1 33 0z" fill="#ffd43b"/></g></svg>
    <span><b style="font-weight:700">aurora</b>studios</span></div>
  <p style="position:absolute;left:62px;bottom:58px;color:#fdfcf9;font:800 98px/.92 Archivo;letter-spacing:-.045em">Tecnología<br>que impulsa<br>tus ideas.</p>`;
const h = 860;
const compartir = await lamina({ ancho: 1200, alto: 630, encima, z: 0, dia: 0, caja: { x: 520, y: -70, w: h * 0.9, h, lados: 1 } });
await compartir.png({ compressionLevel: 9, palette: true, colours: 256, dither: 1 }).toFile(join(RAIZ, "app/opengraph-image.png"));

await navegador.close();
servidor.cerrar();
console.log("Láminas listas.");
