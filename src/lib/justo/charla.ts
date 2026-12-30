"use client";

import { useSyncExternalStore } from "react";
import type { Pais } from "../paises.ts";
import type { Catalogo, PaisId } from "../tipos.ts";
import { pensar } from "./local.ts";
import { pedirAlModelo } from "./pedir.ts";
import type { Respuesta } from "./tipos.ts";

export type Mensaje = { id: number; de: "yo"; texto: string } | ({ id: number; de: "justo" } & Respuesta);
type Charla = { mensajes: Mensaje[]; pensando: boolean };

/** La conversación vive solo en la memoria de esta página: al cerrarla, desaparece. */
const VACIA: Charla = { mensajes: [], pensando: false };
const charlas = new Map<PaisId, Charla>();
const avisos = new Set<() => void>();
let siguiente = 1;

const leer = (pais: PaisId) => charlas.get(pais) ?? VACIA;
function cambiar(pais: PaisId, cambio: (x: Charla) => Charla) {
  charlas.set(pais, cambio(leer(pais)));
  avisos.forEach((f) => f());
}

export const useCharla = (pais: PaisId): Charla =>
  useSyncExternalStore(
    (f) => {
      avisos.add(f);
      return () => avisos.delete(f);
    },
    () => leer(pais),
    () => VACIA,
  );

/** Lo que quedó a medio escribir, por si la persona cierra el panel sin querer. */
let borrador = "";
export const leerBorrador = () => borrador;
export const guardarBorrador = (x: string) => {
  borrador = x;
};

/** Copia de lo conversado y cómo reponerla, para cuando la página se recarga sola por una versión nueva. */
export const copiarCharlas = () => [...charlas].map(([pais, x]) => [pais, x.mensajes] as const);
export function reponerCharlas(copia: ReturnType<typeof copiarCharlas>) {
  for (const [pais, mensajes] of copia) charlas.set(pais, { mensajes, pensando: false });
  siguiente = Math.max(0, ...copia.flatMap(([, m]) => m.map((x) => x.id))) + 1;
}

export const borrarCharla = (pais: PaisId) => cambiar(pais, () => VACIA);

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function preguntar(catalogo: Catalogo, pais: Pais, canasta: Record<string, number>, texto: string) {
  const pregunta = texto.trim().slice(0, 600);
  const { mensajes, pensando } = leer(pais.id);
  if (!pregunta || pensando) return;
  const consulta = {
    catalogo, pais, pregunta, canasta,
    antes: mensajes.flatMap((m) => (m.de === "yo" ? [m.texto] : [])).slice(-6),
    vistos: mensajes.flatMap((m) => (m.de === "justo" && m.productos.length ? [m.productos] : [])).at(-1) ?? [],
  };
  const { respuesta: propia, seguro } = pensar(consulta);
  // Si traía un RUT o una tarjeta, no queda escrito ni en la pantalla.
  const visible = propia.motivo === "datos" ? "Mensaje oculto: traía datos personales" : pregunta;
  cambiar(pais.id, (x) => ({ mensajes: [...x.mensajes, { id: siguiente++, de: "yo", texto: visible }], pensando: true }));
  const [respuesta] = await Promise.all([seguro ? propia : pedirAlModelo(consulta).then((r) => r ?? propia), esperar(520)]);
  cambiar(pais.id, (x) => ({ mensajes: [...x.mensajes, { id: siguiente++, de: "justo", ...respuesta }], pensando: false }));
}
