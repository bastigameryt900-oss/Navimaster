/** Matrices afines por filas: [xx, xy, xz, dx, yx, yy, yz, dy, zx, zy, zz, dz]. Son tres téxeles justos de la tarjeta gráfica. */
export type Afin = number[];
export type Punto = [number, number];
export type V3 = [number, number, number];
/** Las de la cámara van por columnas, como las quiere WebGL. */
export type M4 = Float32Array;

export const TAU = Math.PI * 2;
export const QUIETA: Afin = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const una = (a: Afin, b: Afin) => {
  const r = new Array<number>(12);
  for (let i = 0; i < 12; i += 4)
    for (let j = 0; j < 4; j++) r[i + j] = a[i] * b[j] + a[i + 1] * b[4 + j] + a[i + 2] * b[8 + j] + (j === 3 ? a[i + 3] : 0);
  return r;
};
/** Primero la última, como se lee en el papel: por(lugar, giro, forma). */
export const por = (...m: Afin[]): Afin => m.reduce(una);
export const mueve = (x: number, y = 0, z = 0): Afin => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
export const escala = (x: number, y = x, z = x): Afin => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
export const giraX = (a: number): Afin => [1, 0, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, 0, Math.sin(a), Math.cos(a), 0];
export const giraY = (a: number): Afin => [Math.cos(a), 0, Math.sin(a), 0, 0, 1, 0, 0, -Math.sin(a), 0, Math.cos(a), 0];
export const giraZ = (a: number): Afin => [Math.cos(a), -Math.sin(a), 0, 0, Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0];
/** Un doblez: gira alrededor de la recta que pasa por `p` y `q`. */
export function dobla(p: V3, q: V3, a: number): Afin {
  const d = norma(resta(q, p));
  const [x, y, z] = d;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const k = 1 - c;
  const g: Afin = [c + x * x * k, x * y * k - z * s, x * z * k + y * s, 0, y * x * k + z * s, c + y * y * k, y * z * k - x * s, 0, z * x * k - y * s, z * y * k + x * s, c + z * z * k, 0];
  const r = aplica(g, p);
  return [g[0], g[1], g[2], p[0] - r[0], g[4], g[5], g[6], p[1] - r[1], g[8], g[9], g[10], p[2] - r[2]];
}
export const aplica = (m: Afin, [x, y, z]: V3): V3 => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];
/** De una matriz a otra. Sirve para ir de un sitio a otro cuando los giros se parecen. */
export const entreAfines = (a: Afin, b: Afin, t: number): Afin => a.map((x, i) => x + (b[i] - x) * t);

export const suma = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const resta = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const crece = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const punto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norma = (a: V3): V3 => crece(a, 1 / (Math.hypot(...a) || 1));

export const entre = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
export const suave = (n: number) => ((n = entre(n)), n * n * (3 - 2 * n));
/** Lo que va de `a` hasta `b` dentro de un tiempo más largo, de 0 a 1. */
export const tramo = (t: number, a: number, b: number) => entre((t - a) / (b - a || 1));
export const frena = (n: number) => 1 - (1 - entre(n)) ** 3;
/** Papel que se levanta: sale de 0, se pasa un poco y se queda en 1. */
export const muelle = (t: number, w = 9, z = 0.42) => (t <= 0 ? 0 : 1 - Math.exp(-z * w * t) * (Math.cos(w * Math.sqrt(1 - z * z) * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(w * Math.sqrt(1 - z * z) * t)));

/** Azar que siempre sale igual: la ciudad es la misma en cada visita. */
export function azarDe(semilla: number) {
  let s = semilla >>> 0;
  const a = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Object.assign(a, { de: (x: number, y: number) => mezcla(x, y, a()), uno: <T>(l: readonly T[]) => l[Math.floor(a() * l.length)] });
}
export type Azar = ReturnType<typeof azarDe>;

// ---------- Cámara ----------
export function mirar(ojo: V3, a: V3, arriba: V3 = [0, 1, 0]): M4 {
  const z = norma(resta(ojo, a));
  const x = norma(cruz(arriba, z));
  const y = cruz(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, ojo), -punto(y, ojo), -punto(z, ojo), 1]);
}
export function perspectiva(fov: number, aspecto: number, cerca: number, lejos: number, corre: Punto = [0, 0]): M4 {
  const f = 1 / Math.tan(fov / 2);
  return new Float32Array([f / aspecto, 0, 0, 0, 0, f, 0, 0, corre[0], corre[1], (lejos + cerca) / (cerca - lejos), -1, 0, 0, (2 * lejos * cerca) / (cerca - lejos), 0]);
}
export const plana = (ancho: number, alto: number, cerca: number, lejos: number): M4 => new Float32Array([2 / ancho, 0, 0, 0, 0, 2 / alto, 0, 0, 0, 0, -2 / (lejos - cerca), 0, 0, 0, -(lejos + cerca) / (lejos - cerca), 1]);
export function porM4(a: M4, b: M4): M4 {
  const r = new Float32Array(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3];
  return r;
}
/** Dónde cae un punto en la pantalla, de -1 a 1. */
export function enPantalla(m: M4, [x, y, z]: V3): Punto {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w];
}
