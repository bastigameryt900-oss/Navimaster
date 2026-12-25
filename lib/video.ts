"use client";

import datos from "@/data/video-proceso.json";
import type { Mundo } from "./paleta";

/**
 * El video de «Cómo trabajamos». La duración y los capítulos los escribe
 * scripts/video/proceso al armarlo: si cambia el texto, cambian solos.
 */
export type Capitulo = { nombre: string; desde: number; mundo: Mundo };
export const { duracion } = datos;
export const capitulos = datos.capitulos as Capitulo[];

let abrir = () => {};
/** Se abre dentro del mismo toque: solo así el teléfono lo deja partir con sonido. */
export const abrirVideo = () => abrir();
/** Lo llama el reproductor (components/VideoProceso.tsx) al montarse. */
export const alAbrirVideo = (f: () => void) => {
  abrir = f;
  return () => void (abrir = () => {});
};
