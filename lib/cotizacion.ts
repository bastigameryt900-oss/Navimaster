"use client";

import { useSyncExternalStore } from "react";
import { porUnidad, servicioPorId, servicios, type Opcion, type Servicio } from "./catalogo";

/** Lo que se quiere cotizar, guardado en el dispositivo. Los datos personales del formulario no se guardan nunca. */
type Guardado = { id: string; cantidad: number }[];
export type Linea = { id: string; servicio: Servicio; opcion?: Opcion; cantidad: number };

const CLAVE = "aurora:cotizacion";
export const MAXIMO = 50;
const VACIA: Guardado = [];

let estado = VACIA;
let cargado = false;
const oyentes = new Set<() => void>();

function interpretar(texto: string | null): Guardado {
  try {
    const g = JSON.parse(texto ?? "null");
    if (!Array.isArray(g)) return VACIA;
    return g.filter((l) => typeof l?.id === "string" && Number.isInteger(l.cantidad) && l.cantidad > 0 && l.cantidad <= MAXIMO);
  } catch {
    return VACIA;
  }
}

function leer() {
  if (!cargado) {
    cargado = true;
    try {
      estado = interpretar(localStorage.getItem(CLAVE));
    } catch {
      // Sin almacenamiento (modo privado): la app funciona igual, sin memoria.
    }
  }
  return estado;
}

function fijar(siguiente: Guardado) {
  estado = siguiente;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(siguiente));
  } catch {}
  oyentes.forEach((f) => f());
}

function suscribir(f: () => void) {
  const otraPestana = (e: StorageEvent) => {
    if (e.key !== CLAVE) return;
    estado = interpretar(e.newValue);
    f();
  };
  oyentes.add(f);
  window.addEventListener("storage", otraPestana);
  return () => {
    oyentes.delete(f);
    window.removeEventListener("storage", otraPestana);
  };
}

/** La clave de una línea es la de su opción de precio o, si no tiene precio publicado, la del servicio. */
function buscar(id: string): Pick<Linea, "servicio" | "opcion"> | undefined {
  for (const servicio of servicios) {
    const opcion = servicio.opciones.find((o) => o.id === id);
    if (opcion) return { servicio, opcion };
  }
  const libre = servicioPorId(id);
  return libre && !libre.opciones.length ? { servicio: libre } : undefined;
}

/** La cotización con los precios de ahora; lo que ya no se ofrece desaparece. */
export function useCotizacion() {
  const lineas = useSyncExternalStore(suscribir, leer, () => VACIA).flatMap((l): Linea[] => {
    const que = buscar(l.id);
    return que ? [{ ...l, ...que }] : [];
  });
  return {
    lineas,
    unidades: lineas.reduce((n, l) => n + l.cantidad, 0),
    total: lineas.reduce((n, l) => n + l.cantidad * (l.opcion?.precio ?? 0), 0),
  };
}

/** Un bot o una página se cotizan de una sola forma: elegir otra opción reemplaza a la anterior. */
export function agregar(id: string, cantidad = 1) {
  const servicio = buscar(id)?.servicio;
  if (!servicio) return;
  const rivales = porUnidad(servicio) ? [] : servicio.opciones.map((o) => o.id);
  const lineas = leer().filter((l) => l.id === id || !rivales.includes(l.id));
  fijar(lineas.some((l) => l.id === id) ? lineas : [...lineas, { id, cantidad }]);
}

export const quitar = (id: string) => fijar(leer().filter((l) => l.id !== id));

export const cambiarCantidad = (id: string, cantidad: number) =>
  fijar(leer().map((l) => (l.id === id ? { id, cantidad: Math.max(1, Math.min(MAXIMO, cantidad)) } : l)));

export const vaciar = () => fijar(VACIA);
