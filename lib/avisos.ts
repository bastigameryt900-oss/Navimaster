"use client";

import { useSyncExternalStore } from "react";

export type Aviso = { id: number; texto: string; accion?: { nombre: string; hacer: () => void } };

let actual: Aviso | null = null;
let reloj = 0;
let serie = 0;
const oyentes = new Set<() => void>();
const avisarCambio = () => oyentes.forEach((f) => f());

export function avisar(texto: string, accion?: Aviso["accion"]) {
  clearTimeout(reloj);
  actual = { id: ++serie, texto, accion };
  avisarCambio();
  reloj = window.setTimeout(cerrarAviso, accion ? 5200 : 2600);
}

export function cerrarAviso() {
  actual = null;
  avisarCambio();
}

export const useAviso = () =>
  useSyncExternalStore(
    (f) => (oyentes.add(f), () => void oyentes.delete(f)),
    () => actual,
    () => null,
  );
