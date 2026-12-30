"use client";

import { useSyncExternalStore } from "react";

/**
 * Datos que viven solo en el teléfono de la persona (canasta, tema, precios que anotó).
 * Nunca se mandan a ningún servidor.
 */
export type Almacen<T> = {
  leer: () => T;
  escribir: (cambio: (x: T) => T) => void;
  suscribir: (aviso: () => void) => () => void;
  inicial: T;
};

/** Copia de todo lo abierto en esta visita y con qué partir: sirve donde el navegador no deja guardar nada. */
const abiertos = new Map<string, () => unknown>();
let respaldo: Record<string, unknown> = {};
export const copiarAlmacenes = () => Object.fromEntries([...abiertos].map(([clave, leer]) => [clave, leer()]));
export const reponerAlmacenes = (copia: Record<string, unknown>) => {
  respaldo = copia;
};

export function crearAlmacen<T>(clave: string, inicial: T, valido: (x: unknown) => boolean): Almacen<T> {
  let valor = inicial;
  let cargado = false;
  const avisos = new Set<() => void>();

  const interpretar = (crudo: string | null): T => {
    if (!crudo) return inicial;
    try {
      const x: unknown = JSON.parse(crudo);
      return valido(x) ? (x as T) : inicial;
    } catch {
      return inicial;
    }
  };
  const leer = () => {
    if (!cargado) {
      cargado = true;
      let crudo: string | null = null;
      try {
        crudo = localStorage.getItem(clave);
      } catch {
        // Sin permiso para guardar (modo privado): funciona igual, pero no se recuerda.
      }
      valor = interpretar(crudo ?? JSON.stringify(respaldo[clave] ?? null));
    }
    return valor;
  };
  const otraPestana = (e: StorageEvent) => {
    if (e.key !== clave) return;
    valor = interpretar(e.newValue);
    avisos.forEach((f) => f());
  };
  abiertos.set(clave, leer);
  return {
    inicial,
    leer,
    escribir(cambio) {
      valor = cambio(leer());
      try {
        localStorage.setItem(clave, JSON.stringify(valor));
      } catch {
        // Ver arriba.
      }
      avisos.forEach((f) => f());
    },
    suscribir(aviso) {
      if (!avisos.size) window.addEventListener("storage", otraPestana);
      avisos.add(aviso);
      return () => {
        avisos.delete(aviso);
        if (!avisos.size) window.removeEventListener("storage", otraPestana);
      };
    },
  };
}

export const useAlmacen = <T,>(a: Almacen<T>): T => useSyncExternalStore(a.suscribir, a.leer, () => a.inicial);

const nunca = () => () => {};
/** `false` en el servidor y durante la hidratación, `true` después: para lo que solo existe en el navegador. */
export const useMontado = () => useSyncExternalStore(nunca, () => true, () => false);

export function useMedio(consulta: string): boolean {
  return useSyncExternalStore(
    (aviso) => {
      const m = matchMedia(consulta);
      m.addEventListener("change", aviso);
      return () => m.removeEventListener("change", aviso);
    },
    () => matchMedia(consulta).matches,
    () => false,
  );
}
export const useMenosMovimiento = () => useMedio("(prefers-reduced-motion: reduce)");
