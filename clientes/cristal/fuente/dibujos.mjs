// Los dibujos de la página: íconos de línea, las piezas del logo sueltas, la ola del logo y los seis diagramas de los consejos.
const T = 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';

export const ICONOS = (marcas) => ({
  whatsapp: `<path fill="currentColor" d="${marcas.whatsapp}"/>`,
  instagram: `<path fill="currentColor" d="${marcas.instagram}"/>`,
  sigue: `<path ${T} d="M5 12h14m-6-6 6 6-6 6"/>`,
  sube: `<path ${T} d="M12 19V5m-6 6 6-6 6 6"/>`,
  fono: `<path ${T} d="M6.5 3.5h3l1.5 4-2 1.500a11 11 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A17 17 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200Z"/>`,
  lugar: `<path ${T} d="M12 21s7-6.400 7-11.500A7 7 0 0 0 5 9.500C5 14.600 12 21 12 21Z"/><circle ${T} cx="12" cy="9.500" r="2.400"/>`,
  equis: `<path ${T} d="M6 6l12 12M18 6 6 18"/>`,
  lupa: `<circle ${T} cx="10.500" cy="10.500" r="6"/><path ${T} d="m15 15 5 5"/>`,
  sol: `<circle ${T} cx="12" cy="12" r="4"/><path ${T} d="M12 2.500v2.400M12 19.100v2.400M2.500 12h2.400M19.100 12h2.400M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700"/>`,
});

/** Las cinco formas del logo, cada una como símbolo propio. */
export function piezasLogo(svg) {
  const d = (c) => svg.match(new RegExp(`<path class="${c}"[^>]*? d="([^"]+)"`))?.[1] ?? svg.match(new RegExp(`<path[^>]*? d="([^"]+)"[^>]*class="${c}"`))[1];
  return {
    agua: ["36 18 156 104", d("agua")],
    hoja: ["0 134 106 174", d("hoja")],
    taller: ["158 100 84 150", d("taller")],
    casa: ["30 80 172 100", d("techo")],
  };
}

/** La curva de agua del logo, usada como borde entre secciones. */
export const ola = (clase = "") => `<svg class="ola ${clase}" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 76C150 108 300 118 470 92 700 57 860 4 1090 10c150 4 260 40 350 30v81H0Z"/></svg>`;

const pasto = (x, alto, corte) => { const y = 150 - alto, c = 150 - alto * corte; return `<path class="c-hoja" d="M${x - 5} 150C${x - 5} ${150 - alto * 0.5} ${x - 1} ${y + 18} ${x + 6} ${y}c-1 ${alto * 0.34} 0 ${alto * 0.7} 2 ${alto}Z"/><path class="c-hoja c-hoja--sobra" d="M${x - 5} 150C${x - 5} ${150 - alto * 0.5} ${x - 1} ${y + 18} ${x + 6} ${y}c-1 ${alto * 0.34} 0 ${alto * 0.7} 2 ${alto}Z" clip-path="inset(0 0 ${((1 - corte) * -1 + 1) * 100}% 0)"/>${c ? "" : ""}`; };

/** Un diagrama por consejo: dicen lo mismo que el texto, sin agregar datos. */
export const CONSEJOS = {
  ph: `<svg viewBox="0 0 320 150" class="c-ph"><defs><linearGradient id="c-ph"><stop offset="0" stop-color="#ffc83d"/><stop offset=".3" stop-color="#a6e34f"/><stop offset=".5" stop-color="#12a15a"/><stop offset=".72" stop-color="#22c7f2"/><stop offset="1" stop-color="#7b5cff"/></linearGradient></defs><rect x="10" y="70" width="300" height="26" rx="13" fill="url(#c-ph)"/><path class="c-llave" d="M118 62v-8h84v8"/><text x="118" y="44" text-anchor="middle">7,2</text><text x="202" y="44" text-anchor="middle">7,6</text><g class="c-ph__aguja"><path d="M0 62c9 14 14 21 14 30a14 14 0 0 1-28 0c0-9 5-16 14-30Z" fill="#fff" stroke="#06224a" stroke-width="4" stroke-linejoin="round"/></g></svg>`,
  filtra: `<svg viewBox="0 0 320 150" class="c-filtra"><path class="c-cano" d="M70 112V44h180v68"/><path class="c-cano c-cano--agua" d="M70 112V44h180v68"/><path d="M22 92h96v22a26 26 0 0 1-26 26H48a26 26 0 0 1-26-26Z" fill="#22c7f2"/><path d="M22 92c16 9 32 9 48 0s32-9 48 0v8H22Z" fill="#7fe3ff"/><circle cx="250" cy="100" r="36" fill="#0e5bff"/><path d="M214 100h72" stroke="#7fe3ff" stroke-width="9"/><rect x="240" y="54" width="20" height="16" rx="4" fill="#06224a"/></svg>`,
  color: `<svg viewBox="0 0 320 150" class="c-color"><path d="M52 24c26 40 38 58 38 82a38 38 0 0 1-76 0c0-24 12-42 38-82Z" fill="#6f8f2a"/><path d="M160 24c26 40 38 58 38 82a38 38 0 0 1-76 0c0-24 12-42 38-82Z" fill="#5fb58a"/><path d="M268 24c26 40 38 58 38 82a38 38 0 0 1-76 0c0-24 12-42 38-82Z" fill="#22c7f2"/><path class="c-brillo" d="M252 104a18 18 0 0 0 14 22"/><path class="c-flecha" d="M98 78h16m-6-6 6 6-6 6M206 78h16m-6-6 6 6-6 6"/></svg>`,
  riega: `<svg viewBox="0 0 320 150" class="c-riega"><path class="c-arco" d="M30 132a130 130 0 0 1 260 0"/><path class="c-arco c-arco--si" d="M30 132a130 130 0 0 1 24-75"/><path class="c-arco c-arco--si" d="M266 57a130 130 0 0 1 24 75"/><g class="c-riega__sol"><circle cx="30" cy="132" r="17" fill="#ffc83d"/></g><path d="M8 132h304" stroke="#0f7a44" stroke-width="6" stroke-linecap="round"/><path class="c-gotas" d="M140 104c5 8 8 12 8 16a8 8 0 0 1-16 0c0-4 3-8 8-16Zm40 0c5 8 8 12 8 16a8 8 0 0 1-16 0c0-4 3-8 8-16Zm-20-30c5 8 8 12 8 16a8 8 0 0 1-16 0c0-4 3-8 8-16Z" fill="#22c7f2"/></svg>`,
  corta: `<svg viewBox="0 0 320 150" class="c-corta">${[34, 66, 98, 130, 162, 194, 226, 258, 288].map((x, i) => pasto(x, [112, 120, 108, 118, 124, 110, 120, 114, 118][i], 2 / 3)).join("")}<path class="c-linea" d="M8 70h304"/><path d="M4 150h312" stroke="#0f7a44" stroke-width="6"/></svg>`,
  poda: `<svg viewBox="0 0 320 150" class="c-poda"><path d="M153 150v-44h14v44" fill="#8a5a36"/><g class="c-poda__sobra">${[[-62, -20], [-40, -52], [4, -66], [44, -50], [66, -14], [-66, 16], [64, 20]].map(([x, y]) => `<path d="M160 72l${x} ${y}" stroke="#a6e34f" stroke-width="5" stroke-linecap="round"/><ellipse cx="${160 + x}" cy="${72 + y}" rx="11" ry="6" fill="#a6e34f" transform="rotate(${Math.round((Math.atan2(y, x) * 180) / Math.PI)} ${160 + x} ${72 + y})"/>`).join("")}</g><circle cx="160" cy="72" r="46" fill="#12a15a"/><circle class="c-poda__linea" cx="160" cy="72" r="54"/></svg>`,
};
