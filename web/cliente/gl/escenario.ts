import { prepararAnillo, type Encaje, type M4, type Momento } from "@/lib/escena/anillo";
import { N } from "@/lib/escena/figuras";
import { seguirDia } from "../ajustes";
import { $, $$, mientrasSeVe, quieto, raiz } from "../comun";
import { abrirCofre, prepararJuguetes, type Pose } from "./juguetes";

/** Lo que cada escena cuenta de sí misma en un cuadro. */
export type Instante = { momento: Omit<Momento, "dia">; encaje: Encaje; poses: Pose[]; tranquilo?: boolean };
export type Escena = {
  /** `t` son los segundos desde que se vio por primera vez; `dt`, los del último cuadro. */
  cuadro(t: number, dt: number, ahora: number, dia: number): Instante;
  /** Con la cámara recién usada, para colocar encima lo que es HTML. */
  tras?(vista: M4, lienzo: HTMLElement): void;
};
type Montada = { caja: HTMLElement; escena: Escena; nacio: number; antes: number };

export const TAU = Math.PI * 2;
export const PASO = TAU / N;
/** Rebote que se apaga: sale de 0, se pasa un poco y se queda en 1. */
export const muelle = (t: number, w = 11, z = 0.5) => (t <= 0 ? 0 : 1 - Math.exp(-z * w * t) * Math.cos(w * Math.sqrt(1 - z * z) * t));
/** Un valor que persigue a otro como un muelle. */
export const perseguir = (de = 0, dureza = 120, freno = 14) => {
  let [x, v] = [de, 0];
  return (meta: number, dt: number) => {
    for (let resta = dt; resta > 0; resta -= 0.008) {
      const h = Math.min(0.008, resta);
      v += (dureza * (meta - x) - freno * v) * h;
      x += v * h;
    }
    return x;
  };
};

/** El anillo de gajos en un instante: cómo nace, y las olas que lo recorren [de dónde salen, cuándo, fuerza]. */
export type Ola = [number, number, number];
const TURNO = 0.045;
export function gajosEn(g: Float32Array, giro: number, olas: Ola[], ahora: number, nace: (i: number) => number) {
  for (let i = 0; i < N; i++) {
    const sube = alturaDeOla(i * PASO + giro, olas, ahora);
    const n = nace(i);
    g[i * 4] = sube * 0.85;
    g[i * 4 + 1] = (1 - Math.min(1, n)) * -0.5;
    g[i * 4 + 2] = sube * 0.2;
    g[i * 4 + 3] = n;
  }
}
/** Cuánto levanta la ola lo que esté en ese ángulo. */
export function alturaDeOla(angulo: number, olas: Ola[], ahora: number) {
  let sube = 0;
  for (const [desde, cuando, fuerza] of olas) {
    const lejos = Math.abs(((((angulo - desde) % TAU) + TAU * 1.5) % TAU) - Math.PI) / PASO;
    const u = (ahora - cuando) / 1000 - lejos * TURNO;
    if (u > 0 && u < 0.62) sube += Math.sin((u / 0.62) * Math.PI) ** 2 * fuerza * (1 - lejos / 40);
  }
  return sube;
}
export const vivas = (olas: Ola[], ahora: number) => olas.filter(([, cuando]) => ahora - cuando < 1700);

/**
 * Hay tres escenas 3D en la página y un solo lienzo: va pasando a la que se está viendo.
 * Así los sombreadores se compilan una vez y la tarjeta gráfica guarda las piezas una vez.
 */
let lienzo: HTMLCanvasElement | null = null;
let pintar: ReturnType<typeof prepararAnillo>;
let activa: Montada | null = null;
let cuadro = 0;
let dia = 1;
let poses: Pose[] = [];
let reloj = 0;
let rendido = false;
let par = false;
/** Puntos por píxel. Baja solo si el equipo no llega. */
let fineza = 1;
const ritmo = { cuadros: 0, ms: 0, lentas: 0 };
const TANDA = 24;
const juguetes = prepararJuguetes(() => poses, () => reloj);
const montadas = new Set<Montada>();

function densidad() {
  const pantalla = Math.min(devicePixelRatio || 1, 2);
  // Tope de puntos: una pantalla enorme no necesita el doble de todos ellos.
  const tope = Math.sqrt(2.6e6 / Math.max(1, lienzo!.clientWidth * lienzo!.clientHeight));
  return Math.max(0.6, Math.min(pantalla, tope) * fineza);
}
/** Donde no hay 3D queda una imagen, que se baja recién ahí. */
function fijar(caja: HTMLElement) {
  caja.dataset.modo = "fijo";
  for (const i of $$<HTMLImageElement>("img[data-fuente]", caja)) i.src ||= i.dataset.fuente!;
}
function rendirse() {
  rendido = true;
  cancelAnimationFrame(cuadro);
  cuadro = 0;
  lienzo?.remove();
  for (const m of montadas) fijar(m.caja);
}
/** Si va lento, primero se dibuja con menos detalle; si ni así, quedan las imágenes fijas. */
function medirRitmo(ms: number) {
  ritmo.ms += Math.min(400, ms);
  if (++ritmo.cuadros < TANDA) return;
  const media = ritmo.ms / TANDA;
  ritmo.cuadros = ritmo.ms = 0;
  if (media > 27 && fineza > 0.5) fineza *= 0.78;
  ritmo.lentas = media > 95 && fineza <= 0.5 ? ritmo.lentas + 1 : 0;
  if (ritmo.lentas > 1) rendirse();
}

function paso(ahora: number) {
  cuadro = 0;
  const m = activa;
  if (!m || rendido || document.hidden) {
    if (m) m.antes = 0;
    return;
  }
  const ms = m.antes ? ahora - m.antes : 16;
  if (m.antes && !quieto()) medirRitmo(ms);
  if (rendido) return;
  m.antes = ahora;
  m.nacio ||= ahora;
  const sin = quieto();
  const i = m.escena.cuadro(sin ? 99 : (ahora - m.nacio) / 1000, sin ? 0 : Math.min(0.05, ms / 1000), ahora, dia);
  // En calma basta con un cuadro de cada dos.
  par = !par;
  if (!i.tranquilo || par || sin) {
    poses = i.poses;
    reloj = sin ? 0 : (ahora / 1000) % 600;
    const vista = pintar!({ ...i.momento, dia }, i.encaje);
    if (!vista) return rendirse();
    if (m.caja.dataset.modo !== "vivo") m.caja.dataset.modo = "vivo";
    m.escena.tras?.(vista, lienzo!);
  }
  if (!sin) pedir();
}
/** Pide que se pinte: lo llaman las escenas cuando algo cambia y el movimiento está reducido. */
export function pedir() {
  if (pintar && activa && !rendido) cuadro ||= requestAnimationFrame(paso);
}

function arrancar() {
  if (lienzo) return;
  lienzo = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  lienzo.addEventListener("webglcontextlost", rendirse);
  try {
    pintar = prepararAnillo(lienzo, densidad, juguetes.invitados);
  } catch (e) {
    console.error(e);
  }
  if (!pintar) return rendirse();
  void abrirCofre(raiz.dataset.base + "3d/").then(
    (c) => {
      juguetes.llenar(c);
      if (quieto()) pedir();
    },
    () => rendirse(),
  );
}
/** La imagen con las pantallas de la app, para el teléfono. */
export function encender(url: string) {
  const i = new Image();
  i.src = url;
  void i.decode().then(
    () => {
      juguetes.encender(i);
      pedir();
    },
    () => {},
  );
}

export function montar(caja: HTMLElement | null, escena: Escena, margen = "160px") {
  if (!caja) return;
  const m: Montada = { caja, escena, nacio: 0, antes: 0 };
  montadas.add(m);
  if (rendido) return fijar(caja);
  mientrasSeVe(
    caja,
    (dentro) => {
      if (dentro) {
        arrancar();
        if (rendido) return;
        if (activa && activa !== m) delete activa.caja.dataset.modo;
        activa = m;
        m.antes = 0;
        const fija = $(":scope > .portada-fija, :scope > .escena-fija", caja);
        if (lienzo!.parentElement !== caja) caja.insertBefore(lienzo!, fija?.nextSibling ?? caja.firstChild);
        pedir();
      } else if (activa === m) activa = null;
    },
    margen,
  );
}
document.addEventListener("visibilitychange", pedir);
addEventListener("resize", pedir);
seguirDia((d) => {
  dia = d;
  pedir();
});
