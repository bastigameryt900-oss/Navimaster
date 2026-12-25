import { COLORES, GAJOS, lineal } from "../paleta";

/**
 * Las piezas de la escena, hechas una vez al empezar. Cada vértice lleva:
 * posición (3), normal (3), color (3) y [ángulo de su gajo, radio del que se inclina, número de pieza] (3).
 * Las piezas 0..23 son los gajos de dentro y 24..47 los de fuera; 48 es la A y 49, la bola.
 */
export const N = GAJOS.length;
export const PIEZA_A = N * 2;
export const PIEZA_BOLA = N * 2 + 1;
export const POR_VERTICE = 12;
export const RADIOS = { dentro: 0.78, fuera: 1.72 };

/** Lo que mide la A del suelo a la punta. */
const ALTO_A = 1.62;
const TAU = Math.PI * 2;
type Punto = { x: number; y: number; nx: number; ny: number };

const datos: number[] = [];
const indices: number[] = [];

/** Pone en el mundo un punto (x, y) del contorno que está a la altura h, con su normal. */
type Colocar = (x: number, y: number, h: number, nx: number, ny: number, nh: number) => number[];
/** Cuánto se inclina la tapa en un punto, medido desde su centro. */
type Lomo = (x: number, y: number) => [number, number];

/**
 * Levanta un contorno: tapa, canto redondeado y pared. Los puntos vienen medidos en el borde de fuera y
 * su normal dice hacia dónde: la tapa es el mismo contorno metido hacia dentro lo que mide el canto.
 */
function levantar(contorno: Punto[], alto: number, canto: number, colocar: Colocar, lomo: Lomo, conBase = false) {
  const VUELTAS = 5;
  const base = datos.length / POR_VERTICE;
  const n = contorno.length;
  const anillos: [metido: number, h: number, nLado: number, nArriba: number][] = [];
  for (let j = 0; j <= VUELTAS; j++) {
    const a = (j / VUELTAS) * (Math.PI / 2);
    anillos.push([canto * (1 - Math.sin(a)), alto - canto * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]);
  }
  if (conBase)
    for (let j = VUELTAS; j >= 0; j--) {
      const a = (j / VUELTAS) * (Math.PI / 2);
      anillos.push([canto * (1 - Math.sin(a)), canto * (1 - Math.cos(a)), Math.sin(a), -Math.cos(a)]);
    }
  else anillos.push([0, 0, 1, 0]);
  for (const [metido, h, lado, arriba] of anillos)
    for (const p of contorno) datos.push(...colocar(p.x - p.nx * metido, p.y - p.ny * metido, h, p.nx * lado, p.ny * lado, arriba));
  for (let j = 0; j < anillos.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const [a, b] = [base + j * n + i, base + j * n + ((i + 1) % n)];
      indices.push(a, a + n, b, b, a + n, b + n);
    }
  // La tapa es plana, pero su normal se abre un poco hacia los bordes: el brillo la recorre como a una loza.
  const tapa = (h: number, sentido: number) => {
    const fila = datos.length / POR_VERTICE;
    const m = contorno.reduce((s, p) => [s[0] + p.x / n, s[1] + p.y / n], [0, 0]);
    const poner = (x: number, y: number) => datos.push(...colocar(x, y, h, ...lomo(x - m[0], y - m[1]), sentido));
    for (const p of contorno) poner(p.x - p.nx * canto, p.y - p.ny * canto);
    poner(m[0], m[1]);
    for (let i = 0; i < n; i++) indices.push(fila + n, fila + i, fila + ((i + 1) % n));
  };
  tapa(alto, 1);
  if (conBase) tapa(0, -1);
}

/** Un trozo de corona con las esquinas redondas y la misma rendija a cada lado. */
function contornoDeGajo(r0: number, r1: number, rendija: number, esquina: number): Punto[] {
  const medio = Math.PI / N;
  const p: Punto[] = [];
  const PASOS = 4;
  /** Centro de la esquina: a `esquina` del borde curvo y del lado recto. */
  const centro = (r: number, lado: number) => {
    const t = lado * (medio - Math.asin((rendija / 2 + esquina) / r));
    return [r * Math.sin(t), r * Math.cos(t), t];
  };
  const arco = (cx: number, cy: number, desde: number, hasta: number) => {
    for (let i = 0; i <= PASOS; i++) {
      const a = desde + ((hasta - desde) * i) / PASOS;
      p.push({ x: cx + esquina * Math.cos(a), y: cy + esquina * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) });
    }
  };
  const borde = (r: number, t0: number, t1: number, s: number) => {
    for (let i = 1; i < 4; i++) {
      const t = t0 + ((t1 - t0) * i) / 4;
      p.push({ x: r * Math.sin(t), y: r * Math.cos(t), nx: s * Math.sin(t), ny: s * Math.cos(t) });
    }
  };
  const [fx, fy, ft] = centro(r1 - esquina, 1);
  const [dx, dy, dt] = centro(r0 + esquina, 1);
  // En sentido contrario al reloj: derecha-fuera, izquierda-fuera, izquierda-dentro, derecha-dentro.
  arco(fx, fy, -medio, Math.PI / 2 - ft);
  borde(r1, ft, -ft, 1);
  arco(-fx, fy, Math.PI / 2 + ft, Math.PI + medio);
  arco(-dx, dy, Math.PI + medio, 1.5 * Math.PI - -dt);
  borde(r0, -dt, dt, -1);
  arco(dx, dy, 1.5 * Math.PI + -dt, TAU - medio);
  return p;
}

/** Una pata de la A: una barra de puntas redondas entre dos puntos. */
function contornoDePata(ax: number, ay: number, bx: number, by: number, r: number): Punto[] {
  const giro = Math.atan2(by - ay, bx - ax);
  const p: Punto[] = [];
  for (const [cx, cy, desde] of [[bx, by, giro - Math.PI / 2], [ax, ay, giro + Math.PI / 2]])
    for (let i = 0; i <= 14; i++) {
      const a = desde + (Math.PI * i) / 14;
      p.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) });
    }
  return p;
}

export function figuras() {
  datos.length = indices.length = 0;
  const { dentro, fuera } = RADIOS;
  const rendija = 0.022;
  for (let nivel = 0; nivel < 2; nivel++)
    GAJOS.forEach((g, i) => {
      const corte = dentro + (fuera - dentro) * g[2];
      const [r0, r1] = nivel ? [corte + rendija / 2, fuera] : [dentro, corte - rendija / 2];
      const color = lineal(COLORES[g[nivel as 0 | 1]]);
      const [angulo, pieza] = [(i / N) * TAU, i + nivel * N];
      levantar(
        contornoDeGajo(r0, r1, rendija, 0.034),
        nivel ? 0.15 : 0.12,
        0.024,
        (x, y, h, nx, ny, nh) => [x, h, y, nx, nh, ny, ...color, angulo, r0, pieza],
        (x, y) => [(x / (r1 * Math.sin(Math.PI / N))) * 0.16, (y / (r1 - r0)) * 0.26],
      );
    });
  const finGajos = indices.length;

  // La A del logo (trazo de 16 en un lienzo de 100), de pie y mirando a la cámara.
  const e = ALTO_A / 82;
  const pata = (lado: number) => {
    const [ax, ay, by] = [lado * 33.5 * e, 8 * e, 74 * e];
    const largo = Math.hypot(ax, by - ay);
    const cruzado = [(by - ay) / largo, ax / largo]; // Hacia el costado de la pata.
    levantar(
      contornoDePata(ax, ay, 0, by, 8 * e),
      0.34,
      0.036,
      // El ángulo no se usa aquí: lleva el lado, para que cada pata llegue solo hasta la punta.
      (x, y, h, nx, ny, nh) => [x, y, h - 0.17, nx, ny, nh, 1, 1, 1, lado, 0, PIEZA_A],
      (x, y) => {
        const s = ((x * cruzado[0] + y * cruzado[1]) / (8 * e)) * 0.2;
        return [cruzado[0] * s, cruzado[1] * s];
      },
      true,
    );
  };
  pata(-1);
  pata(1);

  // La bola que amanece bajo la A.
  const base = datos.length / POR_VERTICE;
  const [M, P] = [36, 24];
  for (let j = 0; j <= P; j++)
    for (let i = 0; i <= M; i++) {
      const [a, b] = [(i / M) * TAU, (j / P) * Math.PI];
      const n = [Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)];
      datos.push(...n.map((c) => c * 17 * e), ...n, 1, 1, 1, 0, 0, PIEZA_BOLA);
      if (i < M && j < P) {
        const v = base + j * (M + 1) + i;
        indices.push(v, v + M + 1, v + 1, v + 1, v + M + 1, v + M + 2);
      }
    }
  return { vertices: new Float32Array(datos), indices: new Uint16Array(indices), finGajos };
}

/** Radio de la bola y altura de su centro cuando toca el suelo. */
export const RADIO_BOLA = (17 * ALTO_A) / 82;
