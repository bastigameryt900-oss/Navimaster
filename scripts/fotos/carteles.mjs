/**
 * Lo que se lee en cada foto: el título, que va por detrás del producto, y las etiquetas de precio, que van encima.
 *   node scripts/fotos/carteles.mjs <carpeta de letras> <carpeta de salida> [id,id…]
 * Los precios salen de data/catalogo.json: si cambian, basta con volver a correr esto y componer.py, sin repetir las fotos.
 * Todo se mide sobre la publicación de 1080 × 1350; la historia de 1080 × 1920 la lleva dentro, 250 px más abajo.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { BLANCO, COLORES as C, NOCHE } from "../../lib/paleta.ts";
import { ajustar, estilo, marca, pesos, renglon, WEB, WHATSAPP } from "./letra.mjs";

const [, , LETRAS, SALIDA, SOLO] = process.argv;
const { servicios } = JSON.parse(fs.readFileSync(new URL("../../data/catalogo.json", import.meta.url), "utf8"));
const servicio = (id) => servicios.find((s) => s.id === id);

const [BORDE, LLENO, SUBE] = [56, 968, 250];
const CINCO = [C.rojo, C.naranja, C.amarillo, C.verde, C.celeste];

/** Título por renglones: [texto, ancho, cuerpo, x, y]. `tinta` es la que se lee sobre ese papel. */
const FOTOS = {
  web: { tinta: NOCHE, titulo: [["Páginas web", LLENO, 250, BORDE, 94]] },
  apps: { tinta: NOCHE, titulo: [["Apps", LLENO, 372, BORDE - 4, 66]], ancho: 594, al_lado: "Para Android, iPhone o ambos" },
  reels: { tinta: BLANCO, titulo: [["Reels", LLENO, 380, BORDE - 6, 72]] },
  video: { tinta: NOCHE, titulo: [["Videos", LLENO, 270, BORDE - 2, 82], ["para YouTube", 470, 100, 554, 344]] },
  bots: { tinta: BLANCO, titulo: [["Bots de Discord", LLENO + 6, 200, BORDE - 4, 124]] },
  medida: { tinta: NOCHE, titulo: [["A medida", LLENO, 250, BORDE - 2, 88]], ancho: 590, al_lado: "¿Tienes una idea distinta?" },
};

const etiqueta = (nombre, valor, x, y, ancho) => `<div class="etiqueta" style="left:${x}px;top:${y}px;width:${ancho}px"><div class="nombre">${nombre}</div><div class="valor">${valor}</div><div class="franjas">${CINCO.map((k) => `<i style="background:${k}"></i>`).join("")}</div></div>`;

function encima(id) {
  const { tinta, al_lado, ancho: solo } = FOTOS[id], s = servicio(id), y = 1102, hueco = 24;
  const ancho = s.opciones.length ? (LLENO - hueco * (s.opciones.length - 1)) / s.opciones.length : solo;
  const precios = s.opciones.length
    ? s.opciones.map((o, i) => etiqueta(o.nombre, pesos(o.precio), BORDE + i * (ancho + hueco), y, ancho)).join("")
    : etiqueta(s.nombre, s.precioTexto, BORDE, y, ancho) + `<div class="al-lado" style="left:${BORDE + ancho + 40}px;top:${y}px;width:${LLENO - ancho - 40}px;color:${tinta}">${al_lado}</div>`;
  return marca(50, tinta, BORDE, 40) + precios
    + `<div class="dato" style="left:${BORDE}px;top:1286px;color:${tinta}">WhatsApp ${WHATSAPP}</div><div class="dato" style="right:${BORDE}px;top:1286px;color:${tinta}">${WEB}</div>`;
}

const PROPIO = `
.dato{font-family:Any;font-size:31px;line-height:42px;white-space:nowrap;font-variation-settings:"wdth" 100,"wght" 720}
.etiqueta{height:164px;background:#fff;border-radius:10px;overflow:hidden;color:${NOCHE};box-shadow:0 2px 3px #0000002e,8px 14px 22px #0000003d}
.etiqueta>*{position:absolute}
.nombre{left:24px;top:13px;font-family:Any;font-size:34px;line-height:40px;white-space:nowrap;font-variation-settings:"wdth" 104,"wght" 780}
.valor{left:22px;right:22px;top:52px;font-family:Any;font-size:88px;line-height:92px;letter-spacing:-.02em;white-space:nowrap;color:${C.rojo};font-variation-settings:"wdth" 96,"wght" 900}
.franjas{left:0;right:0;bottom:0;height:10px;display:flex}.franjas i{flex:1}
.al-lado{height:164px;padding-bottom:4px;display:flex;align-items:flex-end;font-family:Any;font-size:40px;line-height:1.08;font-variation-settings:"wdth" 92,"wght" 820}`;

const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright");
const navegador = await chromium.launch();
fs.mkdirSync(SALIDA, { recursive: true });
const ids = Object.keys(FOTOS).filter((id) => !SOLO || SOLO.split(",").includes(id));
const temporal = path.join(SALIDA, "_carteles.html");

async function imprimir(escala, hojas) {
  const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: escala });
  fs.writeFileSync(temporal, `<!doctype html><meta charset="utf-8"><style>${estilo(LETRAS)}${PROPIO}</style>${hojas.map(([id, alto, dentro]) => `<div class="arte" id="${id}" style="width:1080px;height:${alto}px">${dentro}</div>`).join("\n")}`);
  await pagina.goto(pathToFileURL(path.resolve(temporal)).href);
  await pagina.evaluate(ajustar);
  // Un valor más largo que su etiqueta angosta la letra hasta caber.
  await pagina.evaluate(() => document.querySelectorAll(".valor").forEach((e) => { for (let w = 96; e.scrollWidth > e.clientWidth && w > 62; w -= 1) e.style.fontVariationSettings = `"wdth" ${w}, "wght" 900`; }));
  for (const [id] of hojas) await pagina.locator(`#${id}`).screenshot({ path: path.join(SALIDA, `${id}.png`), omitBackground: true });
  await pagina.close();
}
// El título va en la resolución de la foto (1440 × 2560); lo demás, a la medida final.
await imprimir(4 / 3, ids.map((id) => [`${id}-titulo`, 1920, FOTOS[id].titulo.map(([t, w, c, x, y]) => renglon(t, w, c, x, y + SUBE, FOTOS[id].tinta)).join("")]));
await imprimir(1, ids.flatMap((id) => [[`${id}-post`, 1350, encima(id)], [`${id}-historia`, 1920, `<div class="arte" style="left:0;top:${SUBE}px;width:1080px;height:1350px;overflow:visible">${encima(id)}</div>`]]));
await navegador.close();
fs.unlinkSync(temporal);
fs.writeFileSync(path.join(SALIDA, "tintas.json"), JSON.stringify(Object.fromEntries(Object.entries(FOTOS).map(([id, f]) => [id, f.tinta]))));
console.log(ids.length, "carteles en", SALIDA);
