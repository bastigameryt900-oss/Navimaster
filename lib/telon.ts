"use client";

import { COLORES, FILA, type Mundo } from "./paleta";

/**
 * El paso de una sección a otra. Del dedo sale un anillo de gajos que crece hasta
 * tapar la pantalla con el color de la sección nueva; detrás se cambia, y el color
 * sube como un telón hasta quedar en la cabecera, con sus gajos colgando.
 * Al volver, lo mismo al revés: el telón baja y todo se recoge en el sitio que se tocó.
 *
 * Va en un lienzo y no con View Transitions para que se vea igual en cualquier teléfono.
 */
export type Punto = { x: number; y: number };
type Viaje = { desde: Punto; mundo: Mundo; regreso: boolean; llegar: () => void };

/** Milisegundos: lo que tarda el anillo en tapar, el telón en subir y lo que se reparten sus gajos. */
export const TAPA = 330;
export const SUBE = 420;
export const TURNOS = 160;
/** Lo que puede atrasarse el viaje, en total, si el teléfono se atasca; pasado eso, manda el reloj. */
const PACIENCIA = 220;
const GAJOS = 12;
const PASO = (Math.PI * 2) / GAJOS;

const entre = (n: number) => Math.min(1, Math.max(0, n));
const sale = (p: number) => 1 - (1 - p) ** 3;

type Pincel = CanvasRenderingContext2D;

/** Un trozo de gajo entre dos radios, con las puntas redondas y la misma rendija por dentro que por fuera. */
function trozo(c: Pincel, { x, y }: Punto, angulo: number, dentro: number, fuera: number, color: string, rendija: number, redondo: number) {
  const r = redondo / 2;
  const [a, b] = [Math.max(dentro + r, rendija * 2 + r), fuera - r];
  if (b <= a) return;
  c.beginPath();
  for (const [radio, lado] of [[a, -1], [b, -1], [b, 1], [a, 1]] as const) {
    const medio = angulo + lado * (PASO / 2 - Math.asin(Math.min(1, (rendija + r) / radio)));
    c.lineTo(x + Math.sin(medio) * radio, y - Math.cos(medio) * radio);
  }
  c.closePath();
  c.fillStyle = c.strokeStyle = color;
  c.lineWidth = redondo;
  c.lineJoin = "round";
  c.fill();
  if (redondo) c.stroke();
}

/** El anillo que sale del dedo: dos filas de gajos montadas en un disco del color de la sección. En t = TAPA no queda nada sin tapar. Lo usa también el anuncio. */
export function anillo(c: Pincel, t: number, desde: Punto, color: string, ancho: number, alto: number) {
  const lejos = Math.hypot(Math.max(desde.x, ancho - desde.x), Math.max(desde.y, alto - desde.y));
  const fila = Math.min(170, Math.max(58, lejos * 0.17));
  const fin = lejos / Math.cos(PASO / 2) + fila * 2 + 8;
  const giro = (t / TAPA - 1) * 0.9;
  const frente = (i: number) => {
    const p = entre((t - (0.5 + 0.5 * Math.sin(i * 2.4)) * 46) / (TAPA - 46));
    return fin * (0.35 * p + 0.65 * p * p * (3 - 2 * p));
  };
  c.beginPath();
  for (let i = 0; i < GAJOS; i++) {
    const r = Math.max(0, frente(i) - fila * 0.5);
    for (const lado of [-0.5, 0.5]) {
      const a = (i + lado) * PASO + giro;
      c.lineTo(desde.x + Math.sin(a) * r, desde.y - Math.cos(a) * r);
    }
  }
  c.fillStyle = color;
  c.fill();
  for (let i = 0; i < GAJOS; i++) {
    const f = frente(i);
    const angulo = i * PASO + giro;
    const redondo = Math.min(16, f * 0.2);
    trozo(c, desde, angulo, f - fila, f, COLORES[FILA[i % FILA.length]], 2.5, redondo);
    trozo(c, desde, angulo, f - fila * 2, f - fila - 5, COLORES[FILA[(i + 7) % FILA.length]], 2.5, redondo);
  }
}

type Fleco = { x: number; ancho: number; alto: number; color: string; inclina: number };

/** Los gajos que cuelgan de la cabecera, medidos de los de verdad; si la pantalla no tiene, unos parecidos. */
export function flecos(cabeza: Element | null, ancho: number): Fleco[] {
  const suyos = cabeza?.querySelectorAll<HTMLElement>(".grada[data-cuelga] i") ?? [];
  if (suyos.length)
    return [...suyos].map((g) => ({
      x: g.offsetLeft,
      ancho: g.offsetWidth,
      alto: g.offsetHeight,
      color: getComputedStyle(g).backgroundColor,
      inclina: Math.tan((parseFloat(g.style.getPropertyValue("--s")) * Math.PI) / 180),
    }));
  const alto = Math.min(92, Math.max(40, ancho * 0.096));
  return Array.from({ length: 16 }, (_, i) => ({
    x: ancho * (i / 16 - 0.015),
    ancho: ancho * 0.0925,
    alto: alto * (0.62 + 0.2 * Math.sin(i * 1.9) * Math.cos(i * 0.7)),
    color: COLORES[FILA[i % FILA.length]],
    inclina: Math.tan(((i / 15 - 0.5) * 34 * Math.PI) / 180),
  }));
}

/** El telón: columnas del color de la sección, cada una con su gajo en la punta. En t = 0 lo tapa todo; al final cuelga de `borde`. */
export function telon(c: Pincel, t: number, desde: Punto, color: string, tela: Fleco[], borde: number, ancho: number, alto: number) {
  const lados = Math.max(desde.x, ancho - desde.x);
  const radio = Math.min(13, Math.max(5, ancho * 0.013));
  for (const f of tela) {
    const p = entre((t - (Math.abs(f.x + f.ancho / 2 - desde.x) / lados) * TURNOS) / SUBE);
    const cae = (alto - borde + 6) * (1 - p) ** 2.6;
    if (cae <= 0) continue;
    c.fillStyle = color;
    c.fillRect(f.x - 1, borde - 1, f.ancho + 2, cae + 2);
    c.save();
    c.transform(1, 0, f.inclina, 1, f.x, borde + cae);
    c.fillStyle = f.color;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(f.ancho, 0);
    c.arcTo(f.ancho, f.alto, 0, f.alto, radio);
    c.arcTo(0, f.alto, 0, 0, radio);
    c.fill();
    c.restore();
  }
}

/** La cabecera de color de la pantalla que se está viendo. */
const cabezaVisible = () => [...document.querySelectorAll("main .cabeza")].find((c) => c.getClientRects().length) ?? null;

let lienzo: HTMLCanvasElement | null = null;

/** Empieza el viaje. Devuelve cómo terminarlo de golpe, por si se toca otra cosa a medio camino. */
export function viajar({ desde, mundo, regreso, llegar }: Viaje) {
  lienzo ??= Object.assign(document.createElement("canvas"), { className: "telon", ariaHidden: "true" });
  document.body.append(lienzo);
  const { clientWidth: ancho, clientHeight: alto } = lienzo;
  const escala = Math.min(2, devicePixelRatio);
  lienzo.width = ancho * escala;
  lienzo.height = alto * escala;
  const c = lienzo.getContext("2d")!;
  const color = COLORES[mundo];
  const todo = SUBE + TURNOS;

  let cabeza = regreso ? cabezaVisible() : null;
  let tela = flecos(cabeza, ancho);
  let cambiada = false;
  let cuadro = 0;
  let antes = 0;
  let t = 0;
  let paciencia = PACIENCIA;

  const cambiar = () => {
    cambiada = true;
    // Tapada, la barra de arriba toma el color de la pantalla nueva sin fundirse (animaciones.css).
    const raiz = document.documentElement;
    raiz.dataset.cambia = "";
    setTimeout(() => delete raiz.dataset.cambia, 160);
    llegar();
  };
  const borde = () => (cabeza ? Math.floor(cabeza.getBoundingClientRect().bottom) - 1 : -100);

  const primera = regreso ? todo * 0.72 : TAPA;
  const segunda = regreso ? TAPA * 1.1 : todo;

  function pintar() {
    c.setTransform(escala, 0, 0, escala, 0, 0);
    c.clearRect(0, 0, ancho, alto);
    const p = entre((cambiada ? t - primera : t) / (cambiada ? segunda : primera));
    if (regreso !== cambiada) {
      // El telón. Al volver baja, y de paso borra lo que hubiera en la cabecera.
      const y = borde();
      if (regreso) {
        c.globalAlpha = p * p;
        c.fillStyle = color;
        c.fillRect(0, 0, ancho, y);
        c.globalAlpha = 1;
      }
      telon(c, (regreso ? 1 - p : p) * todo, desde, color, tela, y, ancho, alto);
    } else anillo(c, (regreso ? 1 - sale(p) : p) * TAPA, desde, color, ancho, alto);
  }

  function seguir(ahora: number) {
    // Si el teléfono se atasca, el viaje espera en vez de saltarse un trozo.
    const paso = antes ? ahora - antes : 0;
    const espera = Math.min(paciencia, Math.max(0, paso - 34));
    paciencia -= espera;
    t += paso - espera;
    antes = ahora;
    if (!cambiada && t >= primera) {
      t = primera;
      pintar();
      cambiar();
      if (!regreso) tela = flecos((cabeza = cabezaVisible()), ancho);
      antes = 0;
    }
    if (cambiada && t >= primera + segunda) return void lienzo!.remove();
    pintar();
    cuadro = requestAnimationFrame(seguir);
  }
  cuadro = requestAnimationFrame(seguir);

  return () => {
    cancelAnimationFrame(cuadro);
    lienzo!.remove();
    if (!cambiada) cambiar();
  };
}
