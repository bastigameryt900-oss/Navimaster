import { seguirDia } from "../ajustes";
import { $$, mientrasSeVe, quieto } from "../comun";
import { matricesPara, prepararPincel, type Cuadro, type Pincel } from "./pincel";
import type { Figura } from "./taller";

/** Lo que sabe hacer una escena de papel: cortar sus piezas al tamaño que le toca y colocarlas en cada cuadro. */
export type Escena = {
  /** Corta la figura. Se vuelve a llamar solo si cambia el tamaño de la caja. */
  corta(ancho: number, alto: number): Figura;
  /** Lo que va impreso en las hojas, si algo va impreso. */
  imprime?(): TexImageSource | null;
  /** Lo impreso otra vez, si cambió desde el cuadro anterior: así se dibuja en vivo sobre una hoja. */
  repinta?(): TexImageSource | null;
  cuadro(c: Instante): { matrices: Float32Array; cuadro: Cuadro; calma?: boolean };
};
/** `dt` nunca pasa de un veinteavo de segundo, para que nada salte; `real` es lo que pasó de verdad, para seguir a la página sin atrasarse. */
export type Instante = { t: number; dt: number; real: number; ahora: number; dia: number; ancho: number; alto: number };
type Puesto = { pincel: Pincel; de: Montada | null; figura: ReturnType<Pincel["subir"]> | null; estampa: WebGLTexture | null; ancho: number; alto: number; talla: Talla };
type Talla = "grande" | "chica";
type Montada = { caja: HTMLElement; escena: Escena; talla: Talla; puesto: Puesto | null; cerca: boolean; nacio: number; antes: number; vieja: boolean };

/**
 * Hay varias escenas en la página y pocos lienzos: cada uno se presta a la escena que está cerca de la pantalla
 * y pasa a la siguiente al alejarse. Si el equipo no puede, queda la imagen fija de cada una.
 */
const TOPE: Record<Talla, number> = { grande: 2, chica: 2 };
const puestos: Puesto[] = [];
const montadas = new Set<Montada>();
let dia = 1;
let rendido = false;
let cuadro = 0;
let par = 0;
/** Puntos por píxel. Baja solo si el equipo no llega. */
let fineza = 1;
const ritmo = { cuadros: 0, ms: 0, lentas: 0 };
const TANDA = 30;

function fijar(m: Montada) {
  m.caja.dataset.modo = "fijo";
  for (const i of $$<HTMLImageElement>("img[data-fuente]", m.caja)) i.src ||= i.dataset.fuente!;
}
function rendirse() {
  if (rendido) return;
  rendido = true;
  cancelAnimationFrame(cuadro);
  cuadro = 0;
  document.documentElement.dataset.papel = "fijo";
  for (const p of puestos) p.pincel.lienzo.remove();
  montadas.forEach(fijar);
}
function densidad(ancho: number, alto: number) {
  const tope = Math.sqrt(2.9e6 / Math.max(1, ancho * alto));
  return Math.max(0.6, Math.min(devicePixelRatio || 1, 2, tope) * fineza);
}
/** Si va lento, primero se dibuja con menos detalle; si ni así, quedan las imágenes fijas. */
function medirRitmo(ms: number) {
  ritmo.ms += Math.min(400, ms);
  if (++ritmo.cuadros < TANDA) return;
  const media = ritmo.ms / TANDA;
  ritmo.cuadros = ritmo.ms = 0;
  if (media > 26 && fineza > 0.5) {
    fineza *= 0.8;
    if (fineza < 0.7) for (const p of puestos) p.pincel.calidad(8);
  }
  ritmo.lentas = media > 110 && fineza <= 0.5 ? ritmo.lentas + 1 : 0;
  if (ritmo.lentas > 1) rendirse();
}

function prestar(m: Montada): Puesto | null {
  if (m.puesto) return m.puesto;
  const suyos = puestos.filter((p) => p.talla === m.talla);
  let p = suyos.find((x) => !x.de) ?? suyos.find((x) => !x.de!.cerca);
  if (!p && suyos.length < TOPE[m.talla]) {
    const lienzo = Object.assign(document.createElement("canvas"), { ariaHidden: "true", className: "papel-3d" });
    lienzo.addEventListener("webglcontextlost", rendirse);
    let pincel: Pincel | null = null;
    try {
      pincel = prepararPincel(lienzo, m.talla === "grande" ? 2048 : 1024);
    } catch (e) {
      console.error(e);
    }
    if (!pincel) {
      rendirse();
      return null;
    }
    puestos.push((p = { pincel, de: null, figura: null, estampa: null, ancho: 0, alto: 0, talla: m.talla }));
  }
  if (!p) return null;
  if (p.de) {
    p.de.puesto = null;
    p.de.vieja = true;
    delete p.de.caja.dataset.modo;
  }
  p.de = m;
  p.ancho = 0;
  m.puesto = p;
  m.vieja = true;
  m.caja.prepend(p.pincel.lienzo);
  return p;
}

function paso(ahora: number) {
  cuadro = 0;
  if (rendido) return;
  if (document.hidden) {
    montadas.forEach((m) => (m.antes = 0));
    return;
  }
  const sin = quieto();
  let sigue = false;
  par++;
  let ms = 0;
  for (const m of montadas) {
    const p = m.puesto;
    if (!p || !m.cerca) continue;
    sigue = true;
    const [ancho, alto] = [m.caja.clientWidth, m.caja.clientHeight];
    if (!ancho || !alto) continue;
    if (m.vieja || p.ancho !== ancho || p.alto !== alto) {
      if (p.figura) p.pincel.soltar(p.figura);
      p.figura = p.pincel.subir(m.escena.corta(ancho, alto));
      if (m.vieja) {
        const i = m.escena.imprime?.();
        p.estampa = i ? p.pincel.estampar(i, p.estampa) : null;
      }
      [p.ancho, p.alto, m.vieja] = [ancho, alto, false];
    }
    m.nacio ||= ahora;
    const pasaron = m.antes ? ahora - m.antes : 16;
    if (m.antes) ms = Math.max(ms, pasaron);
    m.antes = ahora;
    const c = m.escena.cuadro({ t: sin ? 60 : (ahora - m.nacio) / 1000, dt: sin ? 0 : Math.min(0.05, pasaron / 1000), real: Math.min(0.4, pasaron / 1000), ahora, dia, ancho, alto });
    const otra = m.escena.repinta?.();
    if (otra) p.estampa = p.pincel.estampar(otra, p.estampa);
    // En calma basta con un cuadro de cada dos.
    if (c.calma && par % 2 && !sin && m.caja.dataset.modo === "vivo") continue;
    p.pincel.medir(ancho, alto, densidad(ancho, alto));
    if (!p.pincel.pinta(p.figura!, c.matrices, c.cuadro, p.estampa)) return rendirse();
    if (m.caja.dataset.modo !== "vivo") m.caja.dataset.modo = "vivo";
  }
  if (ms && !sin) medirRitmo(ms);
  if (sigue && !sin && !rendido) pedir();
}
/** Pide que se pinte. Hace falta cuando algo cambia y el movimiento está reducido. */
export const pedir = () => void (rendido || (cuadro ||= requestAnimationFrame(paso)));

export function montar(caja: HTMLElement | null, escena: Escena, talla: Talla = "chica", margen = "25%") {
  if (!caja) return null;
  const m: Montada = { caja, escena, talla, puesto: null, cerca: false, nacio: 0, antes: 0, vieja: true };
  montadas.add(m);
  if (rendido) {
    fijar(m);
    return null;
  }
  mientrasSeVe(
    caja,
    (dentro) => {
      m.cerca = dentro;
      m.antes = 0;
      if (rendido) return;
      if (dentro) prestar(m);
      else if (m.puesto) {
        // Suelta el lienzo para la que siga, pero deja su último cuadro a la vista.
        for (const otra of montadas) if (otra.cerca && !otra.puesto) prestar(otra);
      }
      pedir();
    },
    `${margen} 0px`,
  );
  return { otraVez: () => ((m.vieja = true), pedir()), reinicia: () => (m.nacio = 0) };
}
document.addEventListener("visibilitychange", pedir);
addEventListener("resize", pedir);
seguirDia((d) => {
  dia = d;
  pedir();
});
export { matricesPara };
