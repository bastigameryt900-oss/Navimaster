import type { Color } from "./paleta";

/**
 * La geometría del logo, sobre un lienzo de 100: el anillo de gajos con la A y su bola en medio.
 * De aquí salen el de la app, el de los videos y los iconos (scripts/generar-iconos.mjs).
 */

/** La A grande y sola, para cuando no lleva anillo. */
export const TRAZO_A = "M16.5 81L50 15l33.5 66";

/**
 * Un gajo del anillo como polígono: entre dos radios, `medio` grados a cada lado de
 * `angulo` (0 es arriba) y con la misma rendija por dentro que por fuera.
 */
export function gajo(angulo: number, medio: number, dentro: number, fuera: number, rendija: number, [cx, cy] = [50, 50]) {
  const punto = (radio: number, lado: 1 | -1) => {
    const a = ((angulo + lado * (medio - (Math.asin(rendija / radio) * 180) / Math.PI)) * Math.PI) / 180;
    return `${(cx + Math.sin(a) * radio).toFixed(2)} ${(cy - Math.cos(a) * radio).toFixed(2)}`;
  };
  return `M${punto(dentro, -1)}L${punto(fuera, -1)}L${punto(fuera, 1)}L${punto(dentro, 1)}Z`;
}

const VUELTA: Color[] = ["azul", "amarillo", "rojo", "celeste", "naranja", "verde"];
/** Los doce gajos entre dos radios. Llevan un trazo de su mismo color, que les redondea las puntas. */
export const gajosDelLogo = (dentro = 35.5, fuera = 46.5, rendija = 3) => Array.from({ length: 12 }, (_, i) => ({ color: VUELTA[i % 6], d: gajo(i * 30, 15, dentro, fuera, rendija) }));
export const TRAZO_GAJO = 4;

export const A = { d: "M33.4 64.6 50 32.6l16.6 32", trazo: 9 };
export const BOLA = { x: 50, y: 63.4, r: 5.6 };

const REDONDO = 'stroke-linecap="round" stroke-linejoin="round"';
/** La A con su bola, en SVG. */
export const letraA = (color: string, bola: string) => `<path d="${A.d}" fill="none" stroke="${color}" stroke-width="${A.trazo}" ${REDONDO}/><circle cx="${BOLA.x}" cy="${BOLA.y}" r="${BOLA.r}" fill="${bola}"/>`;
/** El logo entero en SVG, sin la etiqueta de fuera. */
export const logo = (colores: Record<Color, string>, a: string, gajos = gajosDelLogo()) =>
  gajos.map(({ color, d }) => `<path d="${d}" fill="${colores[color]}" stroke="${colores[color]}" stroke-width="${TRAZO_GAJO}" stroke-linejoin="round"/>`).join("") + letraA(a, colores.amarillo);
