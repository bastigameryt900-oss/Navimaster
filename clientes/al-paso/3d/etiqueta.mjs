// Dibuja la etiqueta de la lata (color y máscara de tinta blanca) para lata.py.
//   npm install --no-save simple-icons @fontsource/poppins  →  node clientes/al-paso/3d/etiqueta.mjs node_modules
import { createRequire } from "node:module";
import fs from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(process.env.PLAYWRIGHT_DESDE || "/opt/node22/lib/node_modules/")("playwright");
const M = process.argv[2], S = dirname(fileURLToPath(import.meta.url));
const svg = fs.readFileSync(M+"/simple-icons/icons/cocacola.svg","utf8");
const d = svg.match(/ d="([^"]+)"/)[1];
const f = (p)=>fs.readFileSync(M+"/"+p).toString("base64");
const css = `@font-face{font-family:P;font-weight:600;src:url(data:font/woff2;base64,${f("@fontsource/poppins/files/poppins-latin-600-normal.woff2")})}
@font-face{font-family:P;font-weight:700;src:url(data:font/woff2;base64,${f("@fontsource/poppins/files/poppins-latin-700-normal.woff2")})}
@font-face{font-family:P;font-weight:500;src:url(data:font/woff2;base64,${f("@fontsource/poppins/files/poppins-latin-500-normal.woff2")})}`;
const b = await chromium.launch(); const pg = await b.newPage({viewport:{width:4096,height:2048}});
const hoja = (rojo, blanco, negro, obl) => {
  const cara = (cx) => `
   <g transform="translate(${cx} 760)"><g id="logo${cx}" transform="scale(1)"><path d="${d}" fill="${blanco}" transform="translate(-12 -12)"/></g></g>
   <text x="${cx}" y="1080" text-anchor="middle" font-family="P" font-weight="600" font-size="64" letter-spacing="11" fill="${blanco}">SABOR ORIGINAL</text>
   <g transform="translate(${cx+400} 1610)">
     <path d="M-54.7-132H54.7L132-54.7V54.7L54.7 132H-54.7L-132 54.7V-54.7Z" fill="${obl}"/>
     <path d="M-49.7-120H49.7L120-49.7V49.7L49.7 120H-49.7L-120 49.7V-49.7Z" fill="${negro}" stroke="${blanco}" stroke-width="5"/>
     <g font-family="P" font-weight="700" fill="${blanco}" text-anchor="middle"><text y="-20" font-size="38">ALTO EN</text><text y="20" font-size="38">AZÚCARES</text><text y="58" font-size="21" font-weight="600">Ministerio</text><text y="82" font-size="21" font-weight="600">de Salud</text></g>
   </g>
   <g font-family="P" fill="${blanco}"><text x="${cx-520}" y="1625" font-weight="700" font-size="104">350 ml</text><text x="${cx-518}" y="1688" font-weight="500" font-size="40" letter-spacing="2">BEBIDA DE FANTASÍA</text></g>`;
  return `<style>${css}*{margin:0}</style><svg id="s" xmlns="http://www.w3.org/2000/svg" width="4096" height="2048" viewBox="0 0 4096 2048"><rect width="4096" height="2048" fill="${rojo}"/>${cara(1024)}${cara(3072)}</svg>`;
};
for (const [n,...c] of [["etiqueta","#E3000B","#ffffff","#0b0b0b","#ffffff"],["tinta","#000","#fff","#888","#fff"]]) {
  await pg.setContent(hoja(...c)); await pg.evaluate(()=>document.fonts.ready);
  const caja = await pg.evaluate(()=>{ const r=[]; for(const g of document.querySelectorAll("[id^=logo]")){ const p=g.firstElementChild.getBBox(); const e=1470/p.width; g.setAttribute("transform",`scale(${e}) translate(${-(p.x+p.width/2-12)} ${-(p.y+p.height/2-12)})`); r.push([p.x,p.y,p.width,p.height,e]);} return r; });
  console.log(n, JSON.stringify(caja[0]));
  await pg.waitForTimeout(150); await pg.screenshot({path:`${S}/${n}.png`});
}
await b.close();
