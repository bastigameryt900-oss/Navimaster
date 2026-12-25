/**
 * Fotografía el anillo 3D de la app para lo que no puede dibujarlo en vivo:
 *   public/media/anillo-{dia,noche}.webp   teléfonos sin WebGL 2 o demasiado lentos
 *   app/opengraph-image.png                lo que se ve al compartir el enlace
 *
 *   node scripts/generar-laminas.mjs       (necesita Playwright con Chromium)
 */
import { createRequire } from "node:module";
import { join } from "node:path";
import sharp from "sharp";
import { NOCHE } from "../lib/paleta.ts";
import { RAIZ, servir } from "./video/servidor.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const servidor = await servir();
const navegador = await chromium.launch();

/** `anillos`: cada uno con su encaje (x, y, ancho), su luz (dia) y el gajo por el que va la ola. */
async function lamina({ ancho, alto, anillos, html = "", css = "", fondo }) {
  const p = await navegador.newPage({ viewport: { width: ancho, height: alto } });
  p.on("pageerror", (e) => console.error(e.message));
  await p.goto(`${servidor.url}/data/catalogo.json`); // Cualquier dirección propia sirve de punto de partida.
  await p.setContent(`<!doctype html><link rel="stylesheet" href="/scripts/video/estilo.css"><style>
    html, body { width: ${ancho}px; height: ${alto}px; background: none } canvas { position: absolute; inset: 0; width: 100%; height: 100% } ${css}
  </style>${html}<script type="module">
    import { LOGO, N, el, letras, publico, titulo } from "/scripts/video/piezas.js";
    import { gajosQuietos, prepararAnillo } from "/lib/escena/anillo.ts";
    await letras();
    for (const { dia, altura = 0.62, giro = 0.1, ola, ...encaje } of ${JSON.stringify(anillos)}) {
      const lienzo = document.createElement("canvas");
      (document.querySelector(".escena") ?? document.body).append(lienzo);
      const gajos = gajosQuietos();
      if (ola !== undefined)
        for (let i = 0; i < N; i++) {
          const lejos = Math.min((i - ola + N) % N, (ola - i + N) % N);
          gajos[i * 4] = 0.5 * Math.exp(-(lejos ** 2) / 5);
          gajos[i * 4 + 2] = 0.12 * Math.exp(-(lejos ** 2) / 5);
        }
      prepararAnillo(lienzo, 1)({ giro, gajos, a: 1, bola: 0, dia, altura }, encaje);
    }
    const marca = document.querySelector(".marca");
    if (marca) marca.insertAdjacentHTML("afterbegin", LOGO);
    const lineas = document.querySelector(".lineas");
    if (lineas) titulo(lineas, ["Tecnología", "que impulsa", "tus ideas."], { x: 64, y: 214, ancho: 506, alto: 104, tope: 150 });
    window.listo = true;
  </script>`);
  await p.waitForFunction("window.listo", null, { timeout: 30000 });
  const foto = await p.screenshot({ omitBackground: true });
  const sobre = fondo && (await p.evaluate((f) => void (document.body.style.background = f), fondo), await p.screenshot());
  await p.close();
  return fondo ? conLuz(foto, sobre, fondo) : sharp(foto);
}

/**
 * La luz de noche se suma al fondo, y una imagen con transparencia solo sabe taparlo. Con la foto suelta
 * y la foto sobre el fondo se busca, punto a punto, lo menos que hay que tapar para que quede igual.
 */
async function conLuz(foto, sobre, fondo) {
  const { data, info } = await sharp(foto).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const meta = await sharp(sobre).removeAlpha().raw().toBuffer();
  const base = [1, 3, 5].map((i) => parseInt(fondo.slice(i, i + 2), 16));
  for (let i = 0, j = 0; i < data.length; i += 4, j += 3) {
    let a = data[i + 3] / 255;
    for (let c = 0; c < 3; c++) {
      const cambio = meta[j + c] - base[c];
      a = Math.max(a, cambio > 0 ? cambio / (255 - base[c]) : -cambio / base[c]);
    }
    data[i + 3] = Math.round(a * 255);
    for (let c = 0; c < 3 && a; c++) data[i + c] = Math.min(255, Math.max(0, Math.round((meta[j + c] - base[c] * (1 - a)) / a)));
  }
  return sharp(data, { raw: info });
}

// El ancho de la imagen es vez y media el del anillo, con su centro al medio (.anillo-fijo en app/componentes.css).
const lado = 1080;
const suelto = { x: lado / 2, y: 430, ancho: lado / 1.5 };
// Los bordes se desvanecen: la luz del suelo llega más lejos que la imagen.
const difumina = Buffer.from(`<svg width="${lado}" height="860"><filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="38"/></filter><rect x="84" y="84" width="${lado - 168}" height="692" rx="180" filter="url(#f)"/></svg>`);
await Promise.all([
  ...[["dia", 1], ["noche", 0]].map(async ([nombre, dia]) => (await lamina({ ancho: lado, alto: 860, anillos: [{ ...suelto, dia }], fondo: dia ? undefined : NOCHE })).composite([{ input: difumina, blend: "dest-in" }]).webp({ quality: 84, alphaQuality: 90 }).toFile(join(RAIZ, `public/media/anillo-${nombre}.webp`))),
  // Para compartir: el anillo, que se sale por la derecha, y el titular de la web.
  (async () => {
    const compartir = await lamina({
      ancho: 1200,
      alto: 630,
      anillos: [{ x: 948, y: 380, ancho: 690, dia: 0, altura: 0.68, giro: 0.2, ola: 13 }],
      css: `body { background: ${NOCHE}; color: #fff } .marca { left: 64px; top: 54px } .marca svg { width: 66px; height: 66px } .marca { font-size: 40px }`,
      html: `<div class="escena"></div><div class="marca"><span><b>aurora</b>studios</span></div><div class="lineas"></div>`,
    });
    await compartir.png({ compressionLevel: 9, palette: true, colours: 256, dither: 1 }).toFile(join(RAIZ, "app/opengraph-image.png"));
  })(),
]);

await navegador.close();
servidor.cerrar();
console.log("Láminas listas.");
