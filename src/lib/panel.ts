"use client";

import { useSyncExternalStore } from "react";

/** Qué panel está abierto. No se guarda: es solo de esta visita. */
type Panel = { cual: "chat" | "paises" | "escaner" | null; pregunta: string | null };
let estado: Panel = { cual: null, pregunta: null };
const cerrado = estado;
const avisos = new Set<() => void>();
const cambiar = (x: Panel) => {
  estado = x;
  avisos.forEach((f) => f());
};

export const abrir = (cual: NonNullable<Panel["cual"]>, pregunta: string | null = null) => cambiar({ cual, pregunta });
export const cerrar = () => cambiar({ cual: null, pregunta: null });
/** Entrega la pregunta con la que se abrió el chat, una sola vez. */
export function tomarPregunta() {
  const { pregunta } = estado;
  if (pregunta) cambiar({ ...estado, pregunta: null });
  return pregunta;
}
export const usePanel = () =>
  useSyncExternalStore(
    (f) => {
      avisos.add(f);
      return () => avisos.delete(f);
    },
    () => estado,
    () => cerrado,
  );
