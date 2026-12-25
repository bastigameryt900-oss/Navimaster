"use client";

import { useSyncExternalStore } from "react";
import { sinMovimiento } from "./movimiento";
import { esNativa, pintarBarras } from "./nativo";

/**
 * El sol de la portada manda sobre toda la app: su altura decide cuánta luz hay
 * y esa luz es la variable CSS --dia (0 noche, 1 día) con la que se mezclan
 * todos los colores. Arrastrarlo es, literalmente, cambiar de modo.
 */
export type Luz = "dia" | "noche";

/** Alturas en metros de la escena 3D. De noche el sol asoma a medias: es el logo. */
export const ALTURA = { oculto: -0.66, noche: 0, dia: 0.7, tope: 0.79 };
const CLAVE = "aurora:luz";

/** Cuánta luz hay con el sol a esta altura. */
export function claridad(z: number) {
  const t = Math.min(1, Math.max(0, (z - 0.12) / 0.5));
  return t * t * (3 - 2 * t);
}

let luz: Luz = "dia";
let z = ALTURA.dia;
let v = 0;
let meta = ALTURA.dia;
let enMano = false;
let cuadro = 0;
let antes = 0;
let diaPuesto = -1;
/** Lo que queda bajo la hora del teléfono cuando no es la página: la escena de una ficha. */
let escenaArriba: { color: string; luz: Luz } | undefined;
/** ¿Está el sol de Contacto bajo los botones del teléfono? */
let solAbajo = false;

const alMover = new Set<(z: number) => void>();
const alCambiar = new Set<() => void>();

function aplicar() {
  const d = Math.round(claridad(z) * 1000) / 1000;
  if (d !== diaPuesto) {
    diaPuesto = d;
    document.documentElement.style.setProperty("--dia", String(d));
  }
  alMover.forEach((f) => f(z));
}

function paso(ahora: number) {
  cuadro = 0;
  const dt = Math.min(0.032, antes ? (ahora - antes) / 1000 : 0.016);
  antes = ahora;
  if (!enMano) {
    // Muelle con peso: sube, se pasa un poco y se asienta. Las patas de la A son el tope.
    for (let i = 0; i < 4; i++) {
      v += (-58 * (z - meta) - 10.5 * v) * (dt / 4);
      z += v * (dt / 4);
      if (z > ALTURA.tope) {
        z = ALTURA.tope;
        v *= -0.35;
      }
    }
    if (Math.abs(z - meta) < 0.0008 && Math.abs(v) < 0.004) {
      z = meta;
      v = 0;
    }
  }
  aplicar();
  if (enMano || z !== meta) seguir();
  else antes = 0;
}

function seguir() {
  if (!cuadro) cuadro = requestAnimationFrame(paso);
}

function pintarBordes() {
  const color = escenaArriba?.color ?? (luz === "dia" ? "#fdfcf9" : "#141319");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
  pintarBarras(escenaArriba?.luz ?? luz, solAbajo ? "dia" : luz);
}

/** Para que la hora y la batería se lean sobre una escena. Sin ella, vuelven a leerse sobre la página. */
export function ponerEscenaArriba(escena?: typeof escenaArriba) {
  escenaArriba = escena;
  pintarBordes();
}

/** Lo mismo con los botones de abajo: sobre el sol son oscuros también de noche. */
export function ponerSolAbajo(si: boolean) {
  if (si === solAbajo) return;
  solAbajo = si;
  pintarBordes();
}

function fijarLuz(l: Luz, recordar: boolean) {
  luz = l;
  meta = ALTURA[l];
  document.documentElement.dataset.luz = l;
  pintarBordes();
  if (recordar)
    try {
      localStorage.setItem(CLAVE, l);
    } catch {}
  alCambiar.forEach((f) => f());
}

export function cambiarLuz(l: Luz) {
  fijarLuz(l, true);
  if (sinMovimiento()) {
    z = meta;
    v = 0;
    aplicar();
  } else seguir();
}

/** Mientras el dedo lo tiene, el sol va donde va el dedo. */
export function arrastrarSol(altura: number) {
  enMano = true;
  const techo = ALTURA.tope;
  z = Math.max(-0.5, altura > techo ? techo : altura);
  v = 0;
  seguir();
}

export function soltarSol(velocidad: number) {
  enMano = false;
  v = Math.max(-6, Math.min(6, velocidad));
  cambiarLuz(z + v * 0.12 > 0.36 ? "dia" : "noche");
}

export const alturaDelSol = () => z;

export function seguirSol(f: (z: number) => void) {
  alMover.add(f);
  f(z);
  return () => void alMover.delete(f);
}

/** Lee lo que dejó preparado el script de la cabecera (ver app/layout.tsx). */
export function despertarLuz() {
  const raiz = document.documentElement;
  const inicial: Luz = raiz.dataset.luz === "noche" ? "noche" : "dia";
  fijarLuz(inicial, false);
  // La pantalla de carga de la app instalada ya mostró salir medio sol: se sigue desde ahí.
  const partida = esNativa() ? ALTURA.noche : ALTURA.oculto;
  z = "amanece" in raiz.dataset ? partida : meta;
  v = 0;
  aplicar();
  const sistema = matchMedia("(prefers-color-scheme: dark)");
  const alCambiarSistema = () => {
    let elegida: string | null = null;
    try {
      elegida = localStorage.getItem(CLAVE);
    } catch {}
    if (elegida) return;
    fijarLuz(sistema.matches ? "noche" : "dia", false);
    seguir();
  };
  sistema.addEventListener("change", alCambiarSistema);
  return () => {
    sistema.removeEventListener("change", alCambiarSistema);
    cancelAnimationFrame(cuadro);
    cuadro = 0;
  };
}

/** El primer amanecer: lo pide la portada cuando ya puede dibujarlo. */
export function amanecer() {
  const raiz = document.documentElement;
  if (!("amanece" in raiz.dataset)) return;
  delete raiz.dataset.amanece;
  seguir();
}

export const useLuz = () =>
  useSyncExternalStore(
    (f) => (alCambiar.add(f), () => void alCambiar.delete(f)),
    () => luz,
    () => "dia" as Luz,
  );
