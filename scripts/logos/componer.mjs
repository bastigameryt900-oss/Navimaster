/** Los logos enteros: el símbolo con su nombre, en trazos. Devuelve SVG; lo usan logos.mjs y la página que los anima. */
import { BLANCO, COLORES, NOCHE } from "../../lib/paleta.ts";
import { SIMBOLOS } from "./simbolos.mjs";

const n = (v) => +v.toFixed(2);

/** Los nuevos y, al final, el de la app. `lado` y `debajo`: cómo se acomoda el nombre según dónde va. */
export const LOGOS = [
  { id: "grada", nombre: "Pisos", idea: "La A construida piso a piso: así crece un proyecto.", lado: "bloque", debajo: "bloque" },
  { id: "amanecer", nombre: "Amanecer", idea: "Aurora es el sol que sale; aquí, sobre el mar de Valparaíso.", lado: "pie", debajo: "pie-centrado" },
  { id: "cortina", nombre: "Impulso", idea: "Franjas de aurora boreal que juntas son una A que despega.", lado: "bloque", debajo: "bloque" },
  { id: "play", nombre: "Play", idea: "Dos cintas dobladas en A con un botón de reproducir.", lado: "bloque", debajo: "bloque" },
  { id: "ojo", nombre: "Lente", idea: "El nombre es el logo: la «o» es un lente, un sol, un ojo.", lado: "lente", debajo: "lente-bloque" },
  { id: "mosaico", nombre: "Mosaico", idea: "Nueve azulejos que son una A y también la cara de un bot.", lado: "bloque", debajo: "bloque" },
  { id: "anillo", nombre: "Anillo", idea: "El que está ahora en la app: gajos en ronda y la A en medio.", lado: "seguido", debajo: "seguido" },
];

/** El que ya se usa lleva el 0; los nuevos, su número para elegir. */
export const numero = (logo) => (LOGOS.indexOf(logo) + 1) % LOGOS.length;
export const carpetaDe = (logo) => `${numero(logo)}-${logo.nombre.toLowerCase()}`;

/** Sobre la noche, el azul hondo no se ve: ahí va el celeste claro. */
export const aTodoColor = (tinta) => (k) => (k === "tinta" ? tinta : COLORES[k === "azulHondo" && tinta === BLANCO ? "celesteClaro" : k]);
export const aUnaTinta = (tinta) => () => tinta;

/** Una palabra en trazos, del ancho que se pida. Su (0, 0) es la esquina de arriba del dibujo, y `base`, la altura del renglón. */
function palabra(letras, id, ancho, color) {
  const { letras: trazos, caja } = letras[id];
  const [x0, y0, x1, y1] = caja;
  const k = ancho / (x1 - x0);
  return { svg: `<g class="palabra" transform="scale(${+k.toFixed(6)}) translate(${n(-x0)} ${n(-y0)})" fill="${color}">${trazos.map((d) => `<path d="${d}"/>`).join("")}</g>`, ancho, alto: (y1 - y0) * k, base: -y0 * k };
}
const poner = (pieza, x, y) => `<g transform="translate(${n(x)} ${n(y)})">${pieza.svg ?? pieza}</g>`;

/** El nombre, acomodado de una de estas maneras. Devuelve su dibujo y su caja; `medio` es la altura que se alinea con el símbolo. */
function nombre(letras, id, como, color, tinta) {
  const p = (sufijo, ancho) => palabra(letras, `${id}-${sufijo}`, ancho, tinta);
  const largo = (sufijo, k) => (letras[`${id}-${sufijo}`].caja[2] - letras[`${id}-${sufijo}`].caja[0]) * k;
  if (como === "seguido") {
    const k = 0.05;
    const [a, b] = [p("aurora", largo("aurora", k)), p("studios", largo("studios", k))];
    const alto = Math.max(a.base, b.base);
    return { svg: poner(a, 0, alto - a.base) + poner(b, a.ancho + 3.6, alto - b.base), ancho: a.ancho + 3.6 + b.ancho, alto, medio: alto - a.base / 2 };
  }
  if (como === "bloque") {
    // Dos líneas del mismo ancho.
    const ancho = { grada: 178, cortina: 172, play: 190, mosaico: 168 }[id];
    const [a, b] = [p("aurora", ancho), p("studios", ancho)];
    const aire = { grada: 9, cortina: 7, play: 6, mosaico: 4 }[id];
    return { svg: poner(a, 0, 0) + poner(b, 0, a.alto + aire), ancho, alto: a.alto + aire + b.alto, medio: (a.alto + aire + b.alto) / 2 };
  }
  if (como.startsWith("pie")) {
    const [a, b] = [p("aurora", 190), p("studios", 92)];
    return { svg: poner(a, 0, 0) + poner(b, como === "pie" ? 1 : (190 - 92) / 2, a.alto + 12), ancho: 190, alto: a.alto + 12 + b.alto, medio: (a.alto + 12 + b.alto) / 2 };
  }
  // El lente hace de «o», y se sale un poco del renglón para que mande.
  const k = 0.092;
  const [a, b] = [p("aur", largo("aur", k)), p("ra", largo("ra", k))];
  const lente = letras["ojo-aur"].equis * k * 1.3;
  const y = a.base - (letras["ojo-aur"].equis * k) / 2 - lente / 2;
  const simbolo = `<svg class="simbolo" width="${n(lente)}" height="${n(lente)}" viewBox="3 3 94 94">${SIMBOLOS.ojo(color)}</svg>`;
  const x2 = a.ancho + 3.4 + lente + 5;
  const linea = poner(a, 0, 0) + poner(simbolo, a.ancho + 3.4, y) + poner(b, x2, a.base - b.base);
  const ancho = x2 + b.ancho;
  const sobra = -y; // Lo que asoma el lente por arriba, y por abajo.
  if (como === "lente") {
    const s = p("studios", largo("studios", k));
    const arriba = Math.max(sobra, s.base - a.base);
    return { svg: `<g transform="translate(0 ${n(arriba)})">${linea}${poner(s, ancho + 6.5, a.base - s.base)}</g>`, ancho: ancho + 6.5 + s.ancho, alto: arriba + a.base + sobra, medio: 0 };
  }
  const s = p("studios", ancho);
  return { svg: poner(linea, 0, sobra) + poner(s, 0, sobra + a.alto + 13), ancho, alto: sobra + a.alto + 13 + s.alto, medio: 0 };
}

/** Lo que ocupa de verdad cada símbolo en su lienzo de 100. */
const CAJAS = { anillo: [0, 0, 100, 100], grada: [2, 4, 96, 93], amanecer: [0, 11, 100, 83], cortina: [2, 3, 96, 94], play: [2, 6, 96, 88], ojo: [3, 3, 94, 94], mosaico: [0, 0, 100, 100] };
let vez = 0;
function simbolo(id, color, unaTinta, alto) {
  const [x, y, ancho, alto0] = CAJAS[id];
  const k = alto / alto0;
  return { svg: `<svg class="simbolo" width="${n(ancho * k)}" height="${n(alto)}" viewBox="${x} ${y} ${ancho} ${alto0}">${SIMBOLOS[id](color, unaTinta).replaceAll("cruce", `cruce-${++vez}`)}</svg>`, ancho: ancho * k, alto };
}
const hoja = (ancho, alto, dentro, fondo = "") => `<svg xmlns="http://www.w3.org/2000/svg" width="${n(ancho)}" height="${n(alto)}" viewBox="0 0 ${n(ancho)} ${n(alto)}">${fondo && `<rect width="100%" height="100%" fill="${fondo}"/>`}${dentro}</svg>`;

/** El logo entero. `aire` es el espacio libre que se le deja alrededor. */
export function componer(letras, { id, lado, debajo }, forma, { tinta = NOCHE, unaTinta = false, aire = 10 } = {}) {
  const color = unaTinta ? aUnaTinta(tinta) : aTodoColor(tinta);
  if (forma === "simbolo") {
    const s = simbolo(id, color, unaTinta, 100);
    return hoja(s.ancho + aire * 2, 100 + aire * 2, poner(s, aire, aire));
  }
  const t = nombre(letras, id, forma === "horizontal" ? lado : debajo, color, tinta);
  if (id === "ojo") return hoja(t.ancho + aire * 2, t.alto + aire * 2, poner(t, aire, aire));
  if (forma === "horizontal") {
    const s = simbolo(id, color, unaTinta, { anillo: 74, amanecer: 88 }[id] ?? 100);
    const alto = Math.max(s.alto, t.alto);
    const hueco = { anillo: 14, amanecer: 24 }[id] ?? 22;
    const y = id === "anillo" ? s.alto / 2 - t.medio : (alto - t.alto) / 2;
    return hoja(s.ancho + hueco + t.ancho + aire * 2, alto + aire * 2, poner(s, aire, aire + (alto - s.alto) / 2) + poner(t, aire + s.ancho + hueco, aire + y));
  }
  const s = simbolo(id, color, unaTinta, id === "anillo" ? 190 : id === "play" ? 200 : 150);
  const ancho = Math.max(s.ancho, t.ancho);
  return hoja(ancho + aire * 2, s.alto + 26 + t.alto + aire * 2, poner(s, aire + (ancho - s.ancho) / 2, aire) + poner(t, aire + (ancho - t.ancho) / 2, aire + s.alto + 26));
}

/** El símbolo centrado en un cuadrado, con aire para que ningún recorte redondo lo toque. */
export function perfil({ id }, fondo, tinta) {
  const [, , ancho, alto] = CAJAS[id];
  const s = simbolo(id, aTodoColor(tinta), false, (id === "anillo" ? 72 : 62) * Math.min(1, alto / ancho));
  return hoja(100, 100, poner(s, (100 - s.ancho) / 2, (100 - s.alto) / 2 - (id === "grada" || id === "play" ? 2 : 0)), fondo);
}
