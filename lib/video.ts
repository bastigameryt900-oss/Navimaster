"use client";

import proceso from "@/data/video-proceso.json";
import servicios from "@/data/video-servicios.json";
import type { Mundo } from "./paleta";

/**
 * Los videos con voz: «Cómo trabajamos» y la explicación de cada servicio. La duración y los capítulos los
 * escribe scripts/video/relato.mjs al armarlos: si cambia el texto, cambian solos.
 */
export type Capitulo = { nombre: string; desde: number; mundo: Mundo; servicio?: string };
type Video = { titulo: string; duracion: number; capitulos: Capitulo[] };
export const videos = {
  proceso: { titulo: "Cómo trabajamos", ...proceso } as Video,
  servicios: { titulo: "Nuestros servicios, explicados", ...servicios } as Video,
};
export type CualVideo = keyof typeof videos;

type Abrir = (servicio?: string) => void;
const abrir: Partial<Record<CualVideo, Abrir>> = {};
/** Se abre dentro del mismo toque: solo así el teléfono lo deja partir con sonido. Si se pide un servicio, muestra solo esa parte. */
export const abrirVideo = (cual: CualVideo, servicio?: string) => abrir[cual]?.(servicio);
/** Lo llama cada reproductor (components/VideoConVoz.tsx) al montarse. */
export const alAbrirVideo = (cual: CualVideo, f: Abrir) => {
  abrir[cual] = f;
  return () => void delete abrir[cual];
};
