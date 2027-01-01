/**
 * El arte impreso de los envases: cada servicio de Aurora Studios es un producto de vitrina.
 *   node scripts/fotos/artes.mjs <carpeta de letras> <carpeta de cuadros> <carpeta de salida> [id,id…]
 * Cada pieza sale en PNG, con la medida del envase a la escala que pide la foto.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { gajo, logo } from "../../lib/logo.ts";
import { BLANCO, COLORES as C, GAJOS, NOCHE } from "../../lib/paleta.ts";
import { ajustar, archivo, estilo, marca, pesos, renglon, simbolo, WEB, WHATSAPP } from "./letra.mjs";

const [, , LETRAS, CUADROS, SALIDA, SOLO] = process.argv;
const catalogo = JSON.parse(fs.readFileSync(new URL("../../data/catalogo.json", import.meta.url), "utf8"));

/* ---------- piezas que se repiten ---------- */
const CINCO = [C.rojo, C.naranja, C.amarillo, C.verde, C.celeste];
const nota = (texto, cuerpo, x, y, color, ancho = 900, extra = "") => `<p style="left:${x}px;top:${y}px;width:${ancho}px;font-size:${cuerpo}px;color:${color};${extra}">${texto}</p>`;

/** El anillo de gajos de la marca, a cualquier tamaño. */
function corona(cx, cy, r0, r1, { giro = 0, paso = 360 / GAJOS.length, fondo = "", cambia = BLANCO } = {}) {
  const color = (k) => (C[k] === fondo ? cambia : (C[k] ?? k)), borde = (r1 - r0) * 0.05, aire = (r1 - r0) * 0.05;
  return GAJOS.map(([d, f, corte], i) => {
    const r = r0 + (r1 - r0) * corte;
    return [[r0, r - aire, d], [r + aire, r1, f]].map(([a, b, k]) => `<path d="${gajo(giro + i * paso, paso / 2, a, b, aire, [cx, cy])}" fill="${color(k)}" stroke="${color(k)}" stroke-width="${borde}" stroke-linejoin="round"/>`).join("");
  }).join("");
}
const lamina = (w, h, dentro) => `<svg class="lamina" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${dentro}</svg>`;

/** El sello negro que en Chile llevan los alimentos, pero con lo bueno de cada servicio. */
function sello(palabra, lado, x, y, giro = 0) {
  const oct = (r) => Array.from({ length: 8 }, (_, i) => { const a = ((22.5 + 45 * i) * Math.PI) / 180; return `${(100 + r * Math.cos(a)).toFixed(1)},${(100 + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
  return `<svg class="sello" width="${lado}" height="${lado}" viewBox="0 0 200 200" style="left:${x}px;top:${y}px;transform:rotate(${giro}deg)"><polygon points="${oct(100)}" fill="#fff"/><polygon points="${oct(95)}" fill="#0a0a0a"/><polygon points="${oct(88)}" fill="none" stroke="#fff" stroke-width="2.6"/>
<text x="100" y="82" font-size="33">ALTO EN</text><text x="100" y="120" font-size="35" textLength="${Math.min(150, palabra.length * 22)}" lengthAdjust="spacingAndGlyphs">${palabra}</text><text x="100" y="149" font-size="13.5" class="chico">Aurora Studios</text></svg>`;
}

function barras(ancho, alto, x, y, tinta = "#111", papel = "#fff") {
  let s = 20260101, px = 0, d = "";
  const azar = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  while (px < 95) { const b = 1 + Math.floor(azar() * 3), e = 1 + Math.floor(azar() * 2.4); d += `<rect x="${px}" y="0" width="${b}" height="44"/>`; px += b + e; }
  return `<svg class="barras" width="${ancho}" height="${alto}" viewBox="-7 -5 110 64" preserveAspectRatio="none" style="left:${x}px;top:${y}px;background:${papel}"><g fill="${tinta}">${d}</g><text x="48" y="56" font-size="8.6" fill="${tinta}" class="num">aurorastudios.shop</text></svg>`;
}
/** Cinco franjas que doblan a 45 grados, como en las fundas de los videos de antes. */
function franjas(w, h, { c, y0, grueso, colores }) {
  return colores.map((k, i) => {
    const d = i * grueso, y = y0 + d, x = c - y0 + d * (Math.SQRT2 - 1);
    return `<path d="M${x - 2400} ${y + 2400}L${x} ${y}H${w + 200}" fill="none" stroke="${k}" stroke-width="${grueso + 1}" stroke-linejoin="miter"/>`;
  }).join("");
}

/* ---------- los envases ---------- */
const artes = {};

// Página web: una caja de unboxing. 24 × 19 cm.
artes["web-tapa"] = [1920, 1520, C.azul, () => lamina(1920, 1520, corona(1920, 1520, 250, 800, { giro: 7, fondo: C.azul }))
  + marca(92, BLANCO, 92, 88) + sello("DISEÑO", 236, 1592, 76) + renglon("www.", 1730, 560, 84, 232, BLANCO) + renglon("Página web", 900, 190, 92, 930, C.amarillo)
  + nota("Se ve bien en celulares, te escriben por WhatsApp y trae su dominio.", 46, 96, 1206, BLANCO, 760, "font-weight:500")];
artes["web-borde"] = [1920, 400, C.azul, () => marca(80, BLANCO, 92, 160) + renglon("Página web", 440, 96, 1388, 146, C.amarillo)];
// Los rótulos de la espuma: 23,4 × 18,4 cm a 90 px por cm. Cada uno debajo de su pieza.
artes["web-espuma"] = [2106, 1656, "transparent", () => [["Tu dominio", 906, 566], ["Contacto directo", 906, 1450], ["SEO básico", 1610, 1450]].map(([x, a, b]) => `<div class="t" style="left:${a}px;top:${b}px;font-size:60px;letter-spacing:0;color:#fff;font-variation-settings:'wdth' 92,'wght' 700">${x}</div>`).join("")];
// El celular del kit: la página de Al Paso, hecha por Aurora Studios.
artes["web-pantalla"] = [1170, 2532, BLANCO, () => `<img src="${archivo(CUADROS, "..", "pantalla.png")}" width="1170" height="2532" style="left:0;top:0"><div style="left:0;top:0;width:1170px;height:150px;background:#fff"></div>
  <div style="left:402px;top:34px;width:366px;height:106px;border-radius:60px;background:#000"></div><div class="t" style="left:118px;top:54px;font-size:54px;letter-spacing:0;color:#111;font-family:Rub;font-weight:600">9:41</div>
  <svg style="position:absolute;right:92px;top:62px" width="206" height="54" viewBox="0 0 190 50" fill="#111"><rect x="0" y="30" width="13" height="18" rx="4"/><rect x="19" y="20" width="13" height="28" rx="4"/><rect x="38" y="10" width="13" height="38" rx="4"/><rect x="57" y="0" width="13" height="48" rx="4"/><rect x="96" y="5" width="78" height="40" rx="13" fill="none" stroke="#111" stroke-width="5"/><rect x="104" y="13" width="48" height="24" rx="6"/><rect x="179" y="17" width="7" height="16" rx="3.5"/></svg>
  <div style="left:390px;top:2494px;width:390px;height:14px;border-radius:9px;background:#111"></div>`];
artes["web-placa"] = [1320, 440, C.azulHondo, () => `<div style="position:absolute;inset:16px;border:13px solid #fff;border-radius:44px"></div>` + renglon("tunegocio.cl", 1080, 236, 120, 88, BLANCO, "font-weight:800")];

// Aplicaciones móviles: una caja de bombones con forma de teléfono. 10 × 20,5 cm.
artes["apps-tapa"] = [1000, 2050, C.rojo, () => lamina(1000, 2050, corona(1000, 2050, 260, 900, { giro: 4, fondo: C.rojo }))
  + marca(74, BLANCO, 84, 92) + renglon("Apps", 832, 330, 82, 200, BLANCO) + renglon("Surtido a tu medida", 826, 120, 87, 640, C.amarillo) + sello("FUNCIONES", 260, 86, 830)];
/** La bandeja es la pantalla de inicio: cada bombón, una app con su nombre. El orden es el de la bandeja, de izquierda a derecha y de arriba a abajo. */
export const BANDEJA = [["corazon", "Favoritos"], ["calendario", "Agenda"], ["pin", "Mapa"], ["bolsa", "Tienda"], ["sobre", "Correo"], ["aurora", "Tu app"], ["barras", "Ventas"], ["play", "Videos"],
  ["estrella", "Reseñas"], ["campana", "Avisos"], ["candado", "Acceso"], ["sol", "Clima"], ["rayo", "Pedidos"], ["nube", "Respaldo"], ["persona", "Cuenta"], ["sonrisa", "Ayuda"], ["lupa", "Buscar"], ["listo", "Tareas"], ["billete", "Pagos"], ["regalo", "Premios"]];
artes["apps-bandeja"] = [1000, 2050, NOCHE, () => `<div class="t" style="left:96px;top:52px;font-size:50px;color:#fff;font-variation-settings:'wdth' 92,'wght' 800">9:41</div>
  <svg style="position:absolute;right:92px;top:56px" width="180" height="47" viewBox="0 0 190 50" fill="#fff"><rect x="0" y="30" width="13" height="18" rx="4"/><rect x="19" y="20" width="13" height="28" rx="4"/><rect x="38" y="10" width="13" height="38" rx="4"/><rect x="57" y="0" width="13" height="48" rx="4"/><rect x="96" y="5" width="78" height="40" rx="13" fill="none" stroke="#fff" stroke-width="5"/><rect x="104" y="13" width="48" height="24" rx="6"/><rect x="179" y="17" width="7" height="16" rx="3.5"/></svg>`
  + BANDEJA.map(([, nombre], i) => `<div class="t" style="left:${500 + ((i % 4) - 1.5) * 226 - 113}px;width:226px;text-align:center;top:${348 + Math.floor(i / 4) * 290}px;font-size:31px;letter-spacing:0;color:#fff;font-variation-settings:'wdth' 92,'wght' 620">${nombre}</div>`).join("")
  + `<div style="position:absolute;left:40px;top:1640px;width:920px;height:304px;border-radius:92px;background:#2a3170"></div><div style="position:absolute;left:350px;top:1990px;width:300px;height:14px;border-radius:9px;background:#fff"></div>`];

// Reels: un rollo de película. Caja de 3,5 × 3,5 × 5,4 cm.
const perforado = (w, y, color, n = 13) => `<div style="position:absolute;left:0;top:${y}px;width:${w}px;display:flex;justify-content:space-around">${`<span style="width:27px;height:36px;border-radius:8px;background:${color}"></span>`.repeat(n)}</div>`;
artes["reels-caja"] = [700, 1080, C.amarillo, () => `<div class="banda" style="top:0;height:214px;background:${NOCHE}"></div>` + marca(66, BLANCO, 58, 74) + renglon("9:16", 596, 330, 50, 208, NOCHE)
  + `<div class="banda" style="top:622px;height:272px;background:${C.rojo}"></div>` + renglon("Reels", 592, 256, 52, 606, BLANCO) + nota("Video vertical", 50, 54, 934, NOCHE, 420, "font-weight:800") + perforado(700, 1020, NOCHE)];
artes["reels-lado"] = [700, 1080, C.rojo, () => `<div class="banda" style="top:0;height:214px;background:${NOCHE}"></div>` + marca(66, BLANCO, 58, 74) + sello("RITMO", 330, 185, 300)
  + nota("Edición de lo que ya grabaste o el video completo, listo para publicar.", 43, 60, 690, BLANCO, 580, "font-weight:600;line-height:1.22") + perforado(700, 1020, C.amarillo)];
artes["reels-tapa"] = [700, 700, NOCHE, () => simbolo(480, BLANCO, "position:absolute;left:110px;top:110px")];
artes["reels-etiqueta"] = [1580, 840, C.amarillo, () => `<div class="banda" style="top:0;height:150px;background:${NOCHE}"></div><div class="banda" style="top:600px;height:240px;background:${C.rojo}"></div>`
  + [0, 790].map((x) => marca(56, BLANCO, x + 190, 48) + renglon("Reels", 560, 330, x + 115, 170, NOCHE) + renglon("9:16", 300, 190, x + 245, 612, BLANCO)).join("")];
const TOMAS = ["anillo", "ketchup", "valpo", "papas", "bot", "cafe"];
artes["reels-tira"] = [6384, 560, "transparent", () => {
  // 160 px por cm. Cuadros de 14 × 24,6 mm, dos por cada siete perforaciones: así la tira empalma consigo misma.
  const paso = 266, n = 24; let d = `<defs><mask id="p"><rect width="6384" height="560" fill="#fff"/>`;
  for (let x = 22; x < 6384; x += 76) for (const y of [32, 484]) d += `<rect x="${x}" y="${y}" width="32" height="44" rx="9" fill="#000"/>`;
  d += `</mask></defs><g mask="url(#p)"><rect width="6384" height="560" fill="#17100d"/>`;
  for (let i = 0; i < n; i++) {
    const t = TOMAS[i % TOMAS.length], vez = Math.floor(i / TOMAS.length), x = 22 + i * paso, z = 1 + 0.07 * vez;
    d += `<svg x="${x}" y="83" width="222" height="394" viewBox="0 0 222 394"><rect width="222" height="394" rx="11" fill="#000"/><clipPath id="c${i}"><rect width="222" height="394" rx="11"/></clipPath><image clip-path="url(#c${i})" href="${archivo(CUADROS, `${t}.png`)}" x="${-(222 * z - 222) / 2}" y="${-(394.7 * z - 394) / 2}" width="${222 * z}" height="${394.7 * z}" preserveAspectRatio="none"/></svg>`;
  }
  for (let i = 0; i < n; i++) d += `<text x="${32 + i * paso}" y="23" class="canto">${i % 3 === 0 ? "AURORA 9:16" : `▸ ${i + 1}`}</text><text x="${32 + i * paso}" y="552" class="canto">${i % 2 ? "REELS" : `${i + 1}A`}</text>`;
  return lamina(6384, 560, `${d}</g>`);
}];

// Videos para YouTube: una cinta con su funda. 10,5 × 19 × 2,7 cm.
artes["video-funda"] = [1050, 1900, NOCHE, () => lamina(1050, 1900, franjas(1050, 1900, { c: 1390, y0: 1010, grueso: 78, colores: CINCO })) + marca(70, BLANCO, 72, 78) + renglon("Videos", 906, 340, 68, 160, BLANCO)
  + renglon("para YouTube", 900, 190, 72, 482, C.amarillo) + nota("Edición o creación", 52, 76, 722, BLANCO, 700, "font-weight:600") + sello("HISTORIAS", 236, 742, 716)
  + renglon("16:9", 560, 330, 430, 1478, BLANCO)];
artes["video-lomo"] = [270, 1900, NOCHE, () => simbolo(170, BLANCO, "position:absolute;left:50px;top:70px") + `<div class="t cabe" style="left:262px;top:300px;transform-origin:0 0;transform:rotate(90deg);color:#fff;font-size:150px"><span class="r" data-w="1120" style="position:static">Videos para YouTube</span></div>`
  + `<div style="position:absolute;left:0;bottom:0;width:270px">${CINCO.map((k) => `<div style="height:74px;background:${k}"></div>`).join("")}</div>`];
artes["video-tapa"] = [1050, 270, NOCHE, () => marca(84, BLANCO, 84, 93) + renglon("16:9", 220, 128, 740, 64, C.amarillo)];
artes["video-etiqueta"] = [1180, 640, "#fff8e8", () => `<div style="position:absolute;left:0;top:0;width:1180px;display:flex;flex-direction:column">${CINCO.map((k) => `<div style="height:22px;background:${k}"></div>`).join("")}</div>`
  + marca(58, NOCHE, 54, 158) + renglon("16:9", 190, 104, 934, 138, NOCHE) + [0, 1, 2].map((i) => `<div style="position:absolute;left:54px;right:54px;top:${356 + i * 104}px;height:4px;background:#0b104633"></div>`).join("")
  + `<div class="mano" style="left:62px;top:232px;font-size:132px;color:#1b2ec0">Mi canal</div><div class="mano" style="left:62px;top:386px;font-size:88px;color:#1b2ec0">Capítulo 1</div>`];
artes["video-canto"] = [1500, 190, "#fff8e8", () => `<div style="position:absolute;left:0;top:0;height:190px;display:flex">${CINCO.map((k) => `<div style="width:30px;background:${k}"></div>`).join("")}</div>` + `<div class="mano" style="left:210px;top:18px;font-size:116px;color:#1b2ec0">Mi canal, cap. 1</div>` + simbolo(132, NOCHE, "position:absolute;right:36px;top:29px")];

// Bot de Discord: un juguete en su caja con ventana. 14 × 20 × 9 cm.
artes["bots-caja"] = [1400, 2000, C.amarillo, () => marca(88, NOCHE, 104, 88) + renglon("Bot de Discord", 1196, 300, 100, 190, NOCHE) + nota("Modera y organiza tu servidor, incluso cuando no estás.", 62, 106, 1738, NOCHE, 660, "font-weight:700;line-height:1.16") + sello("PACIENCIA", 250, 1060, 1700)];
artes["bots-lado"] = [900, 2000, C.naranja, () => lamina(900, 2000, corona(450, 2060, 330, 900, { giro: 3, fondo: C.naranja })) + renglon("/hola", 700, 260, 100, 130, NOCHE) + renglon("/reglas", 700, 220, 100, 400, BLANCO) + renglon("/roles", 700, 240, 100, 640, NOCHE) + barras(300, 170, 300, 1010)];
artes["bots-tapa"] = [1400, 900, C.amarillo, () => simbolo(560, NOCHE, "position:absolute;left:420px;top:170px")];
artes["bots-fondo"] = [1400, 2000, C.celeste, () => lamina(1400, 2000, corona(700, 1000, 330, 1250, { giro: 7.5, fondo: C.celeste }))];
artes["bots-pecho"] = [500, 500, "transparent", () => simbolo(500, NOCHE)];
artes["bots-globo"] = [1000, 460, "transparent", () => renglon("/hola", 840, 330, 80, 40, NOCHE)];

// Proyecto a medida: una huincha. La cinta mide 1,9 cm de ancho.
artes["medida-cinta"] = [7000, 250, "#f8f6ef", () => {
  let d = `<rect width="7000" height="250" fill="#f8f6ef"/>`;
  for (let mm = 0; mm <= 700; mm++) { const x = mm * 10, h = mm % 10 === 0 ? 88 : mm % 5 === 0 ? 62 : 40; for (const y of [0, 250 - h * 0.62]) d += `<rect x="${x - 1.7}" y="${y}" width="${mm % 10 === 0 ? 4.4 : 3.2}" height="${y ? h * 0.62 : h}" fill="${NOCHE}"/>`; }
  for (let cm = 1; cm < 70; cm++) d += `<text x="${cm * 100 - 11}" y="176" class="cm" text-anchor="end" fill="${cm % 10 ? NOCHE : C.rojo}" font-size="${cm < 10 ? 92 : cm % 10 ? 74 : 86}">${cm}</text>`;
  return lamina(7000, 250, d);
}];
artes["medida-idea"] = [1600, 800, C.amarillo, () => `<div class="mano" style="left:0;width:1600px;text-align:center;top:318px;font-size:134px;color:${NOCHE}">tu idea</div>`];
artes["medida-pegatina"] = [1000, 1000, "transparent", () => lamina(1000, 1000, `<circle cx="500" cy="500" r="500" fill="${BLANCO}"/><circle cx="500" cy="500" r="484" fill="${NOCHE}"/><defs><path id="v" d="M500 500m-404 0a404 404 0 1 1 808 0a404 404 0 1 1 -808 0"/></defs>
  <text class="ronda" fill="#fff"><textPath href="#v" textLength="2500" lengthAdjust="spacing">PROYECTO A MEDIDA · AURORA STUDIOS · </textPath></text><g transform="translate(176 176) scale(6.48)">${logo(C, BLANCO)}</g>`)];
artes["medida-tarjeta"] = [1200, 1700, C.celeste, () => lamina(1200, 1700, corona(600, 1700, 380, 900, { giro: 2, fondo: C.celeste })) + marca(70, NOCHE, 94, 140) + renglon("Proyecto", 1016, 220, 92, 222, NOCHE) + renglon("a medida", 1016, 220, 92, 432, BLANCO) + sello("IDEAS", 220, 890, 722)];

// La cara de atrás de los seis, a 800 px por unidad (la de la película, más grande): por detrás de la etiqueta que les pega giros.py asoman los gajos, como rayos.
// Medidas de la cara, color, altura a la que va el centro de la etiqueta y desde dónde hasta dónde llegan los rayos.
for (const [id, [w, h, color, centro, r0, r1, k = 800]] of Object.entries({ web: [2.43, 1.924, "azul", 0.962, 0.66, 1.36], apps: [1.41, 2.79, "rojo", 1.38, 0.9, 1.56], bots: [1.4, 2, "amarillo", 1, 0.86, 1.3], reels: [0.35, 0.54, "rojo", 0.27, 0.22, 0.34, 3200], video: [1.05, 1.9, "noche", 0.95, 0.64, 1.1], medida: [1.3, 1.842, "celeste", 0.87, 0.72, 1.2] }))
  artes[`${id}-atras`] = [Math.round(w * k), Math.round(h * k), C[color] ?? NOCHE, () => lamina(Math.round(w * k), Math.round(h * k), corona((w * k) / 2, (h - centro) * k, r0 * k, r1 * k, { giro: 7.5, fondo: C[color] }))];

// Repisa: una etiqueta de precio por producto, con los precios del catálogo.
for (const s of catalogo.servicios) {
  const menor = s.opciones.length ? Math.min(...s.opciones.map((o) => o.precio)) : 0, nombre = { video: "Videos para YouTube", apps: "Aplicaciones móviles", medida: "Proyecto a medida" }[s.id] ?? s.nombre;
  artes[`precio-${s.id}`] = [1240, 330, BLANCO, () => `<div class="banda" style="left:0;top:0;width:26px;height:330px;background:${C[{ bots: "azul", web: "amarillo", apps: "celeste", reels: "rojo", video: "verde", medida: "naranja" }[s.id]]}"></div>`
    + renglon(nombre, Math.min(1120, nombre.length * 62), 92, 70, 14, NOCHE, "font-weight:800") + (menor ? nota("desde", 62, 72, 188, NOCHE, 200, "font-weight:600") + renglon(pesos(menor), 760, 210, 268, 108, C.rojo) : renglon(s.precioTexto, 900, 200, 70, 112, C.rojo))];
}
// El zócalo de la repisa: 69 × 5,6 cm, con la marca y cómo pedir.
artes["zocalo"] = [3450, 280, NOCHE, () => { const dato = (texto, lugar, color) => `<div class="t" style="${lugar};top:92px;font-size:78px;letter-spacing:0;color:${color};font-variation-settings:'wdth' 100,'wght' 800">${texto}</div>`;
  return marca(112, BLANCO, 90, 84) + dato(`WhatsApp ${WHATSAPP}`, "left:1200px", BLANCO) + dato(WEB, "right:90px", C.amarillo); }];
artes["cartel"] = [3200, 560, C.amarillo, () => renglon("¿Qué te llevas?", 2960, 430, 120, 34, NOCHE)];

/* ---------- iconos de los bombones: siluetas que después son relieve ---------- */
const circulo = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const caja = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const estrella = () => { const p = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 4.7 : 10, a = (-90 + 36 * i) * (Math.PI / 180); return `${(12 + r * Math.cos(a)).toFixed(2)} ${(12.6 + r * Math.sin(a)).toFixed(2)}`; }); return `M${p.join("L")}Z`; };
/** [[silueta, agujero, agujero…], …] sobre un lienzo de 24. */
export const ICONOS = {
  chat: [["M6 3.6h12a3.4 3.4 0 0 1 3.4 3.4v6.6A3.4 3.4 0 0 1 18 17h-5.4l-5 4.2V17H6a3.4 3.4 0 0 1-3.4-3.4V7A3.4 3.4 0 0 1 6 3.6Z", circulo(7.6, 10.3, 1.35), circulo(12, 10.3, 1.35), circulo(16.4, 10.3, 1.35)]],
  corazon: [["M12 20.8C5.4 16.1 2.4 12.7 2.4 8.9 2.4 5.9 4.7 3.7 7.5 3.7c1.9 0 3.6 1 4.5 2.6.9-1.6 2.6-2.6 4.5-2.6 2.8 0 5.1 2.2 5.1 5.2 0 3.8-3 7.2-9.6 11.9Z"]],
  play: [["M7 4.9c0-1.5 1.6-2.4 2.9-1.6l10 6.6c1.2.8 1.2 2.5 0 3.3l-10 6.9C8.600 21 7 20 7 18.500Z"]],
  bolsa: [["M5.400 8h13.200a1.500 1.500 0 0 1 1.500 1.400l.8 9.800a2 2 0 0 1-2 2.200H5.100a2 2 0 0 1-2-2.200l.8-9.800A1.500 1.500 0 0 1 5.400 8Z"], ["M7.400 8V6.900a4.600 4.600 0 0 1 9.200 0V8h-2.300V6.900a2.300 2.300 0 0 0-4.600 0V8Z"]],
  pin: [["M12 2.300c4.200 0 7.500 3.200 7.500 7.400 0 5-5 9.300-6.900 11.400a.8.8 0 0 1-1.200 0C9.500 19 4.500 14.700 4.500 9.700c0-4.200 3.300-7.400 7.500-7.400Z", circulo(12, 9.7, 2.8)]],
  campana: [["M12 2.400a1.600 1.600 0 0 1 1.600 1.500c2.800.7 4.600 3.100 4.600 6.100v3.800l1.900 2.700a.9.900 0 0 1-.7 1.400H4.600a.9.900 0 0 1-.7-1.400l1.900-2.700V10c0-3 1.800-5.400 4.600-6.100A1.600 1.600 0 0 1 12 2.400Z"], ["M9.300 19.300h5.400a2.700 2.700 0 0 1-5.400 0Z"]],
  estrella: [[estrella()]],
  calendario: [[caja(2.800, 4.200, 18.400, 17, 3.200), caja(5.600, 10, 3.200, 3, .8), caja(10.400, 10, 3.200, 3, .8), caja(15.200, 10, 3.200, 3, .8), caja(5.600, 14.800, 3.200, 3, .8), caja(10.400, 14.800, 3.200, 3, .8)]],
  camara: [["M9 4.400h6l1.500 2.300h2.300A2.700 2.700 0 0 1 21.500 9.400v8.200a2.700 2.700 0 0 1-2.700 2.700H5.200a2.700 2.700 0 0 1-2.700-2.700V9.400a2.700 2.700 0 0 1 2.700-2.700h2.300Z", circulo(12, 13.1, 4.3)], [circulo(12, 13.1, 2.5)]],
  barras: [[caja(3.200, 12, 4.600, 9, 1.400)], [caja(9.700, 7.400, 4.600, 13.600, 1.400)], [caja(16.200, 3, 4.600, 18, 1.400)]],
  sobre: [["M5 4.600h14a2.400 2.400 0 0 1 2.300 1.700L12 12.600 2.700 6.300A2.400 2.400 0 0 1 5 4.600Z"], ["M2.500 8.800 12 15.200l9.500-6.400V17a2.500 2.500 0 0 1-2.500 2.500H5A2.500 2.500 0 0 1 2.500 17Z"]],
  casa: [["M12 2.800a1.400 1.400 0 0 1 .9.300l8 6.800a1 1 0 0 1-.6 1.700h-.9v7.700a1.700 1.700 0 0 1-1.700 1.700H6.300a1.700 1.700 0 0 1-1.700-1.700v-7.700h-.9a1 1 0 0 1-.6-1.700l8-6.800a1.400 1.400 0 0 1 .9-.300Z", caja(9.900, 13.600, 4.200, 7.390, .6)]],
  musica: [["M9.200 5.400 19.600 3v12.600a3.300 3.300 0 1 1-2.300-3.100V7.400L11.500 8.700v9a3.300 3.300 0 1 1-2.300-3.100Z"]],
  candado: [["M5.900 10.200h12.200a1.900 1.900 0 0 1 1.900 1.900v7.200a1.900 1.900 0 0 1-1.900 1.900H5.900A1.900 1.900 0 0 1 4 19.300v-7.200a1.900 1.900 0 0 1 1.900-1.900Z", circulo(12, 15.600, 1.700)], ["M7 10.200V7.400a5 5 0 0 1 10 0v2.800h-2.500V7.400a2.500 2.500 0 0 0-5 0v2.800Z"]],
  rayo: [["M13.700 2.300 4.900 13.100a.8.8 0 0 0 .6 1.300h5.200l-1.300 7a.6.600 0 0 0 1.100.5l8.700-10.900a.8.800 0 0 0-.6-1.300h-5.200l1.400-6.900a.600.600 0 0 0-1.100-.5Z"]],
  sonrisa: [[circulo(12, 12, 9.6), circulo(8.5, 9.6, 1.5), circulo(15.5, 9.6, 1.5), "M6.900 13.600h10.200a5.100 5.100 0 0 1-10.200 0Z"]],
  listo: [["M3.300 12.700a1.700 1.700 0 0 1 2.400-2.400l4 4L18.300 5.700a1.700 1.700 0 0 1 2.400 2.400L10.900 17.900a1.700 1.700 0 0 1-2.400 0Z"]],
  lupa: [["M10.400 2.800a7.600 7.600 0 0 1 6.100 12.100l4.300 4.300a1.500 1.500 0 0 1-2.100 2.100l-4.300-4.300A7.600 7.600 0 1 1 10.400 2.800Z", circulo(10.400, 10.400, 4.500)]],
  persona: [[circulo(12, 7.400, 4.700)], ["M3.200 20.200c.5-4.300 4-6.900 8.800-6.900s8.300 2.600 8.800 6.900a1.100 1.100 0 0 1-1.100 1.200H4.300a1.100 1.100 0 0 1-1.100-1.200Z"]],
  nube: [["M7.200 19.600a5 5 0 0 1-.9-9.900 6.200 6.200 0 0 1 11.900 1 4.500 4.500 0 0 1-.6 8.900Z"]],
  billete: [[caja(2.200, 5.800, 19.600, 12.400, 2.200), circulo(12, 12, 3.300)], [circulo(12, 12, 1.600)]],
  regalo: [[caja(2.800, 8, 8.200, 3.700, 1)], [caja(13, 8, 8.200, 3.700, 1)], [caja(4, 13.200, 7, 8, 1)], [caja(13, 13.200, 7, 8, 1)], ["M11.400 6.800C8.500 6.700 6.400 5.700 6.400 4.100c0-1.100.9-1.900 2-1.900 1.700 0 2.700 1.900 3 4.600Z"], ["M12.600 6.800c2.900-.1 5-1.100 5-2.700 0-1.100-.9-1.900-2-1.900-1.700 0-2.700 1.900-3 4.600Z"]],
  celular: [[caja(5.800, 1.800, 12.400, 20.400, 2.900), caja(8, 4.700, 8, 12, .8), circulo(12, 19.400, 1.200)]],
  tijera: [[circulo(6.500, 18, 4), circulo(6.500, 18, 1.700)], [circulo(17.500, 18, 4), circulo(17.500, 18, 1.700)], ["M7.300 15 15.700 2.900a1.300 1.300 0 0 1 2.200 1.300L10.500 16.700Z"], ["M16.700 15 8.300 2.900a1.300 1.300 0 0 0-2.200 1.300L13.500 16.700Z"]],
  encaje: [["M5.200 7.600H8.100a2.700 2.700 0 1 1 4.600 0H15.600a1.600 1.600 0 0 1 1.600 1.600V11.800a2.700 2.700 0 1 1 0 4.600V19.800a1.600 1.600 0 0 1-1.600 1.600H5.200a1.600 1.600 0 0 1-1.600-1.600V16.600a2.500 2.500 0 1 0 0-4.800V9.200a1.600 1.600 0 0 1 1.600-1.600Z"]],
  sol: [[circulo(12, 12, 4.300)], ...Array.from({ length: 8 }, (_, i) => [gajo(i * 45, 15, 6.600, 10.600, 0.500, [12, 12])])],
};

/* ---------- la página que lo imprime ---------- */
const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright");
const navegador = await chromium.launch();
fs.mkdirSync(SALIDA, { recursive: true });
const ids = Object.keys(artes).filter((id) => !SOLO || SOLO.split(",").some((x) => id.startsWith(x)));
const pagina = await navegador.newPage({ viewport: { width: 1000, height: 800 } });
const temporal = path.join(SALIDA, "_artes.html");
fs.writeFileSync(temporal, `<!doctype html><meta charset="utf-8"><style>${estilo(LETRAS)}</style>${ids.map((id) => { const [w, h, fondo, dentro] = artes[id]; return `<div class="arte" id="${id}" style="width:${w}px;height:${h}px;background:${fondo}">${dentro()}</div>`; }).join("\n")}`);
await pagina.goto(pathToFileURL(path.resolve(temporal)).href);
await pagina.evaluate(ajustar);
for (const id of ids) await pagina.locator(`#${id}`).screenshot({ path: path.join(SALIDA, `${id}.png`), omitBackground: true, animations: "disabled" });
if (!SOLO) {
  const relieve = await pagina.evaluate((iconos) => {
    const puntos = (d) => { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d); const L = p.getTotalLength(), n = Math.max(28, Math.round(L * 3.2)); return Array.from({ length: n }, (_, i) => { const q = p.getPointAtLength((L * i) / n); return [+(q.x / 24 - 0.5).toFixed(4), +(0.5 - q.y / 24).toFixed(4)]; }); };
    return Object.fromEntries(Object.entries(iconos).map(([k, piezas]) => [k, piezas.map((lazos) => lazos.map(puntos))]));
  }, { ...ICONOS });
  fs.writeFileSync(path.join(SALIDA, "iconos.json"), JSON.stringify(relieve));
}
await navegador.close(); fs.unlinkSync(temporal);
console.log(ids.length, "piezas en", SALIDA);
