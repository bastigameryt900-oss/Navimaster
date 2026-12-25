/**
 * Los colores de la app: seis vivos, cada uno con su tono hondo y su tono claro, sobre blanco o azul noche.
 * Los mismos valores están en app/globals.css, scripts/3d/estudio.py y scripts/video.
 */
export const COLORES = {
  rojo: "#e8193a",
  naranja: "#ff7a1a",
  amarillo: "#ffc91f",
  verde: "#12b76a",
  celeste: "#2bb8f5",
  azul: "#2a46f0",
  rojoHondo: "#a80f38",
  naranjaClaro: "#ffa552",
  amarilloClaro: "#ffe27a",
  verdeHondo: "#067a4c",
  celesteClaro: "#a4e2ff",
  azulHondo: "#1a2a9e",
} as const;

export type Color = keyof typeof COLORES;

export const NOCHE = "#0b1046";
export const BLANCO = "#ffffff";
/** A medio camino entre la noche y el día: así amanece por un cielo, y no por un gris. */
export const CIELO = "#6cc4ff";

/** Los seis que pueden llenar una sección entera, y con qué se lee encima de cada uno. */
export const MUNDOS = {
  azul: BLANCO,
  rojo: BLANCO,
  amarillo: NOCHE,
  verde: NOCHE,
  naranja: NOCHE,
  celeste: NOCHE,
} as const;
export type Mundo = keyof typeof MUNDOS;

/** Una fila de gajos, para los bordes de las secciones: también con vecinos que contrastan. */
export const FILA: Color[] = [
  "rojo",
  "amarillo",
  "azul",
  "naranja",
  "verde",
  "celeste",
  "rojoHondo",
  "amarilloClaro",
  "azulHondo",
  "naranja",
  "celesteClaro",
  "verdeHondo",
  "amarillo",
  "rojo",
  "celeste",
  "naranjaClaro",
];

/**
 * Los gajos del anillo, en orden: [el de dentro, el de fuera, dónde se parten (0 dentro, 1 fuera)].
 * Los vecinos contrastan en vez de seguir el arcoíris: así se lee cada pieza, como en una bandera.
 */
export const GAJOS: [Color, Color, number][] = [
  ["azulHondo", "rojo", 0.38],
  ["naranja", "celeste", 0.56],
  ["verde", "amarillo", 0.44],
  ["rojo", "azul", 0.6],
  ["celeste", "naranja", 0.36],
  ["amarillo", "verde", 0.52],
  ["rojo", "azulHondo", 0.42],
  ["azul", "amarillo", 0.6],
  ["amarilloClaro", "rojo", 0.36],
  ["naranja", "celesteClaro", 0.5],
  ["azulHondo", "naranja", 0.62],
  ["amarillo", "verdeHondo", 0.4],
  ["celeste", "amarillo", 0.54],
  ["naranja", "azul", 0.38],
  ["verde", "rojo", 0.6],
  ["amarillo", "verde", 0.46],
  ["azul", "naranjaClaro", 0.36],
  ["celesteClaro", "azulHondo", 0.58],
  ["naranja", "celeste", 0.44],
  ["verde", "rojoHondo", 0.62],
  ["azul", "amarillo", 0.38],
  ["rojo", "verde", 0.52],
  ["celeste", "naranja", 0.42],
  ["amarilloClaro", "azul", 0.6],
];

/** #rrggbb a RGB lineal, que es como se suma la luz. */
export const lineal = (hexa: string) =>
  [1, 3, 5].map((i) => {
    const c = parseInt(hexa.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
