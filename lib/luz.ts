"use client";

import { useSyncExternalStore } from "react";
import { sinMovimiento } from "./movimiento";
import { pintarBarras } from "./nativo";
import { BLANCO, COLORES, MUNDOS, NOCHE, type Mundo } from "./paleta";

/**
 * Día y noche. Un muelle lleva la variable CSS --dia de 0 a 1 y con ella se mezclan
 * todos los colores de la app; el anillo de la portada la sigue y de noche se enciende.
 */
export type Luz = "dia" | "noche";
const CLAVE = "aurora:luz";

let luz: Luz = "dia";
let dia = 1;
let v = 0;
let cuadro = 0;
let antes = 0;
/** Quién tapa la hora del teléfono o sus botones con un color que no es el de la página. Manda el último en llegar. */
const bordes = { arriba: new Map<object, Mundo>(), abajo: new Map<object, Mundo>() };
type Borde = keyof typeof bordes;
const enBorde = (b: Borde) => [...bordes[b].values()].at(-1);

const alMover = new Set<(dia: number) => void>();
const alCambiar = new Set<() => void>();
const avisar = () => alCambiar.forEach((f) => f());

function aplicar() {
  document.documentElement.style.setProperty("--dia", dia.toFixed(3));
  alMover.forEach((f) => f(dia));
}

function paso(ahora: number) {
  cuadro = 0;
  const meta = luz === "dia" ? 1 : 0;
  // En pasos cortos: así tarda lo mismo en un teléfono que dibuja pocos cuadros.
  const dt = Math.min(0.12, antes ? (ahora - antes) / 1000 : 0.016);
  const pasos = Math.ceil(dt / 0.008);
  antes = ahora;
  for (let i = 0; i < pasos; i++) {
    v += (-110 * (dia - meta) - 19 * v) * (dt / pasos);
    dia = Math.min(1, Math.max(0, dia + v * (dt / pasos)));
  }
  if (Math.abs(dia - meta) < 0.004 && Math.abs(v) < 0.02) [dia, v] = [meta, 0];
  aplicar();
  if (dia !== meta) seguir();
  else antes = 0;
}

function seguir() {
  if (!cuadro) cuadro = requestAnimationFrame(paso);
}

/** Sobre un color, los iconos del teléfono van claros u oscuros según lo que se lea mejor. */
const luzDe = (m?: Mundo): Luz => (m ? (MUNDOS[m] === BLANCO ? "noche" : "dia") : luz);

function pintarBordes() {
  const arriba = enBorde("arriba");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", arriba ? COLORES[arriba] : luz === "dia" ? BLANCO : NOCHE);
  pintarBarras(luzDe(arriba), luzDe(enBorde("abajo")));
}

/** `quien` avisa de que su color llega a un borde de la pantalla, o de que ya no (sin color). */
export function ponerBorde(b: Borde, quien: object, m?: Mundo) {
  if (bordes[b].get(quien) === m) return;
  bordes[b].delete(quien);
  if (m) bordes[b].set(quien, m);
  pintarBordes();
  avisar();
}

function fijarLuz(l: Luz) {
  luz = l;
  document.documentElement.dataset.luz = l;
  pintarBordes();
  avisar();
}

export function cambiarLuz(l: Luz) {
  fijarLuz(l);
  try {
    localStorage.setItem(CLAVE, l);
  } catch {}
  if (!sinMovimiento()) return seguir();
  [dia, v] = [l === "dia" ? 1 : 0, 0];
  aplicar();
}

/** Llama a `f` con la luz de ahora y cada vez que cambie. */
export function seguirLuz(f: (dia: number) => void) {
  alMover.add(f);
  f(dia);
  return () => void alMover.delete(f);
}

/** Lee lo que dejó preparado el script de la cabecera (ver app/layout.tsx) y sigue al teléfono mientras nadie elija. */
export function despertarLuz() {
  fijarLuz(document.documentElement.dataset.luz === "noche" ? "noche" : "dia");
  [dia, v] = [luz === "dia" ? 1 : 0, 0];
  aplicar();
  const sistema = matchMedia("(prefers-color-scheme: dark)");
  const alCambiarSistema = () => {
    try {
      if (localStorage.getItem(CLAVE)) return;
    } catch {}
    fijarLuz(sistema.matches ? "noche" : "dia");
    seguir();
  };
  sistema.addEventListener("change", alCambiarSistema);
  return () => {
    sistema.removeEventListener("change", alCambiarSistema);
    cancelAnimationFrame(cuadro);
    cuadro = 0;
  };
}

const suscribir = (f: () => void) => (alCambiar.add(f), () => void alCambiar.delete(f));
export const useLuz = () =>
  useSyncExternalStore(
    suscribir,
    () => luz,
    () => "dia" as Luz,
  );
/** El color que hay ahora mismo bajo la hora del teléfono. */
export const useArriba = () =>
  useSyncExternalStore(
    suscribir,
    () => enBorde("arriba"),
    () => undefined,
  );
