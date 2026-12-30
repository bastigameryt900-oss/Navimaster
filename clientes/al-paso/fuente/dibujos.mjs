// Dibujos de la página: plato de cartón, estrellas del logo, íconos y el carro.
const n1 = (x) => +x.toFixed(1);

/** Borde ondeado, como el de los platos de cartón en que se sirve. */
export function borde(radio, ondas, cx = 0, cy = 0) {
  const p = Array.from({ length: ondas }, (_, i) => {
    const a = (i / ondas) * Math.PI * 2 - Math.PI / 2;
    return [n1(cx + radio * Math.cos(a)), n1(cy + radio * Math.sin(a))];
  });
  const r = n1(Math.PI * radio / ondas * 1.02);
  return `M${p[0]}` + [...p.slice(1), p[0]].map((q) => `A${r} ${r} 0 0 1 ${q}`).join("") + "Z";
}

/** Los pliegues del borde del plato. */
export function pliegues(desde, hasta, cuantos, cx = 0, cy = 0) {
  return Array.from({ length: cuantos }, (_, i) => {
    const a = (i / cuantos) * Math.PI * 2 - Math.PI / 2;
    return `M${n1(cx + desde * Math.cos(a))} ${n1(cy + desde * Math.sin(a))}L${n1(cx + hasta * Math.cos(a))} ${n1(cy + hasta * Math.sin(a))}`;
  }).join("");
}

export function estrella(r, cx = 0, cy = 0, puntas = 5, hondo = 0.42) {
  return "M" + Array.from({ length: puntas * 2 }, (_, i) => {
    const a = (i / (puntas * 2)) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * hondo : r;
    return `${n1(cx + q * Math.cos(a))} ${n1(cy + q * Math.sin(a))}`;
  }).join("L") + "Z";
}

/** Mostaza en zigzag con la línea de kétchup, igual que sobre sus completos. */
export function salsa(largo, ondas, alto) {
  const paso = largo / ondas;
  let z = `M4 ${alto * 0.62}`;
  for (let i = 0; i < ondas; i++) {
    const x = 4 + i * paso;
    z += `C${n1(x + paso * 0.1)} ${n1(alto * 0.02)} ${n1(x + paso * 0.62)} ${n1(alto * 0.02)} ${n1(x + paso * 0.6)} ${n1(alto * 0.5)}S${n1(x + paso * 0.62)} ${n1(alto * 1.02)} ${n1(x + paso)} ${n1(alto * 0.62)}`;
  }
  let k = `M10 ${n1(alto * 0.56)}`;
  for (let i = 0; i < ondas; i++) k += `q${n1(paso * 0.25)} ${n1(alto * (i % 2 ? 0.1 : -0.1))} ${n1(paso * 0.5)} 0t${n1(paso * 0.5 - 1.6)} 0`;
  return { zigzag: z, linea: k };
}

const TRAZO = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
export const ICONOS = (marcas) => ({
  whatsapp: `<path fill="currentColor" d="${marcas.whatsapp}"/>`,
  instagram: `<path fill="currentColor" d="${marcas.instagram}"/>`,
  mas: `<path ${TRAZO} d="M12 5v14M5 12h14"/>`,
  menos: `<path ${TRAZO} d="M5 12h14"/>`,
  listo: `<path ${TRAZO} d="m5 12.5 4.6 4.6L19 7.5"/>`,
  equis: `<path ${TRAZO} d="M6 6l12 12M18 6 6 18"/>`,
  menu: `<path ${TRAZO} d="M4 7h16M4 12h16M4 17h16"/>`,
  sigue: `<path ${TRAZO} d="m9 5 7 7-7 7"/>`,
  vuelve: `<path ${TRAZO} d="m15 5-7 7 7 7"/>`,
  bolsa: `<path ${TRAZO} d="M5 8h14l-1 12H6L5 8Zm4 0V6.5a3 3 0 0 1 6 0V8"/>`,
  lugar: `<path ${TRAZO} d="M12 21s7-6.4 7-11.5A7 7 0 0 0 5 9.500C5 14.600 12 21 12 21Z"/><circle ${TRAZO} cx="12" cy="9.500" r="2.400"/>`,
  fono: `<path ${TRAZO} d="M6.500 3.500h3l1.500 4-2 1.500a11 11 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A17 17 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200Z"/>`,
  basura: `<path ${TRAZO} d="M5 7h14M10 7V5h4v2m-7 0 1 12h8l1-12"/>`,
});

/** El carro: blanco, con su logo y el ícono de WhatsApp en el costado, como el de verdad. */
export const carro = (logo) => `<svg class="carro" viewBox="0 0 460 262" role="img" aria-label="Ilustración del carro de Al Paso">
<defs><clipPath id="corte-letrero"><rect x="92" y="13" width="176" height="24" rx="3"/></clipPath></defs>
<g class="carro__caja">
<path d="M22 62q0-14 14-14h292q14 0 14 14v150H22z" fill="#fff"/><path d="M22 168h320v44H22z" fill="#FFC01F"/><path d="M22 162h320v6H22z" fill="#16120E"/>
<path d="M342 92h46q12 0 18 11l19 38q7 4 9 14l4 57h-96z" fill="#fff"/><path d="M342 168h94l3 44h-97z" fill="#FFC01F"/><path d="M342 162h93l1 6h-94z" fill="#16120E"/>
<path d="M354 104h32q7 0 10 6l15 32h-57z" fill="#2B3A44"/><path d="M362 104h13l-14 38h-7v-30q0-8 8-8z" fill="#fff" opacity=".16"/>
<rect x="352" y="172" width="18" height="4" rx="2" fill="#16120E"/><path d="M424 176h12l1 16h-13q-5-8 0-16z" fill="#FFF3C9"/><path d="M336 208h108q6 0 6 7t-6 7H336z" fill="#16120E"/><path d="M14 208h330v14H14z" fill="#16120E"/>
<path d="M52 84h176v70H52z" fill="#2B2019"/><path d="M52 84h176v70H52z" fill="url(#luz-carro)"/>
<path d="M62 92h40v26H62z" fill="#8F8A86"/><path d="M62 118h40v4H62z" fill="#5D5854"/><circle cx="118" cy="101" r="8" fill="#5D5854"/><path d="M176 96h42v4h-42zm0 16h42v4h-42z" fill="#5D5854"/><path d="M181 88h7v8h-7zm11 1h6v7h-6zm10-2h7v9h-7zM183 104h6v8h-6zm11-1h8v9h-8z" fill="#E4000F"/><path d="M204 104h7v8h-7z" fill="#FFC01F"/>
<path d="M44 154h192v9H44z" fill="#C9C5C0"/><path d="M44 154h192v3H44z" fill="#fff"/>
<g class="carro__tapa"><path d="M46 84h188l14-34H32z" fill="#16120E"/><path d="M46 84h23.500l-7-34H32zM93 84h23.500l-1.500-34H88.500zM140 84h23.500l4.500-34h-27zM187 84h23.500l10.500-34h-27z" fill="#fff"/><path d="M46 84a11.750 11.750 0 0 0 23.500 0a11.750 11.750 0 0 0 23.500 0a11.750 11.750 0 0 0 23.500 0a11.750 11.750 0 0 0 23.500 0a11.750 11.750 0 0 0 23.500 0a11.750 11.750 0 0 0 23.500 0a11.750 11.750 0 0 0 23.500 0a11.750 11.750 0 0 0 23.500 0z" fill="#16120E"/><path d="M46 84a11.750 11.750 0 0 0 23.500 0zM93 84a11.750 11.750 0 0 0 23.500 0zM140 84a11.750 11.750 0 0 0 23.500 0zM187 84a11.750 11.750 0 0 0 23.500 0z" fill="#fff"/></g>
<image href="${logo}" x="250" y="78" width="80" height="80"/>
<circle cx="288" cy="190" r="13" fill="#25D366"/><path transform="translate(279.500 181.500) scale(.708)" fill="#fff" d="__WA__"/>
<g class="carro__techo"><rect x="86" y="8" width="188" height="34" rx="6" fill="#16120E"/><path d="M104 42h8v7h-8zM248 42h8v7h-8z" fill="#16120E"/><g clip-path="url(#corte-letrero)"><text class="carro__letrero" y="31" font-family="Spline Sans Mono, monospace" font-weight="500" font-size="17" fill="#FFC01F"><tspan x="96">Justo y delicioso ★ Sabor que te acompaña ★ Justo y delicioso ★ Sabor que te acompaña ★</tspan></text></g></g>
<rect x="296" y="30" width="16" height="18" rx="2" fill="#8F8A86"/><rect x="292" y="26" width="24" height="6" rx="3" fill="#8F8A86"/>
</g>
<path class="carro__luz" d="M438 180 720 150v96l-282-52z" fill="url(#faro)"/>
<g class="carro__vapor" fill="#fff"><circle cx="304" cy="18" r="6"/><circle cx="308" cy="12" r="8"/><circle cx="301" cy="8" r="7"/></g>
${[98, 372].map((x) => `<g transform="translate(${x} 218)"><path d="M-34-6a34 34 0 0 1 68 0z" fill="#16120E"/><g class="carro__rueda"><circle r="26" fill="#0D0B09"/><circle r="15" fill="#D8D4CE"/><path d="M0-13v26M-13 0h26M-9.200-9.200l18.400 18.400M9.200-9.200-9.200 9.200" stroke="#8F8A86" stroke-width="3"/><circle r="5" fill="#16120E"/></g></g>`).join("")}
<defs><linearGradient id="faro"><stop offset="0" stop-color="#FFE9A6" stop-opacity=".62"/><stop offset="1" stop-color="#FFE9A6" stop-opacity="0"/></linearGradient><radialGradient id="luz-carro" cx=".5" cy="0" r=".9"><stop offset="0" stop-color="#FFC979" stop-opacity=".95"/><stop offset="1" stop-color="#FFC979" stop-opacity=".12"/></radialGradient></defs>
</svg>`;

/** Guirnalda de luces que se repite de lado. `luz` = sólo el resplandor, para que titile. */
export function guirnalda(luz) {
  const W = 420, B = 7, y = (x) => 10 + 62 * (1 - ((x - W / 2) / (W / 2)) ** 2);
  const focos = Array.from({ length: B }, (_, i) => (i + 0.5) * W / B);
  const d = Array.from({ length: 22 }, (_, i) => `${i ? "L" : "M"}${n1(i * W / 21)} ${n1(y(i * W / 21))}`).join("");
  const c = luz
    ? `<defs><radialGradient id="g"><stop offset="0" stop-color="#FFE3A0" stop-opacity=".85"/><stop offset=".3" stop-color="#FFC01F" stop-opacity=".34"/><stop offset="1" stop-color="#FFC01F" stop-opacity="0"/></radialGradient></defs>` + focos.map((x) => `<circle cx="${n1(x)}" cy="${n1(y(x) + 21)}" r="34" fill="url(#g)"/>`).join("")
    : `<path d="${d}" fill="none" stroke="#0B0D0F" stroke-width="3"/>` + focos.map((x) => `<path d="M${n1(x - 4)} ${n1(y(x) - 1)}h8v10h-8z" fill="#0B0D0F"/><path d="M${n1(x - 4)} ${n1(y(x) + 9)}q-6 6-6 13a10 10 0 0 0 20 0q0-7-6-13z" fill="#FFE7AE"/><circle cx="${n1(x - 3)}" cy="${n1(y(x) + 19)}" r="2.600" fill="#fff"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 140" width="${W}" height="140">${c}</svg>`;
}
