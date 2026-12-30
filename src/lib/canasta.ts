"use client";

import { crearAlmacen, useAlmacen, type Almacen } from "./almacen.ts";
import type { PaisId } from "./tipos.ts";

type Canasta = Record<string, number>;
export type Anotado = { p: number; cuando: string };
/** Precios que la persona vio y anotó: producto → tienda → precio. */
type Anotados = Record<string, Record<string, Anotado>>;

const TOPE = 99;
const esObjeto = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

const canastas = new Map<PaisId, Almacen<Canasta>>();
const anotados = new Map<PaisId, Almacen<Anotados>>();

function unico<T>(mapa: Map<PaisId, Almacen<T>>, pais: PaisId, crear: () => Almacen<T>) {
  const previo = mapa.get(pais);
  if (previo) return previo;
  const nuevo = crear();
  mapa.set(pais, nuevo);
  return nuevo;
}
const deCanasta = (pais: PaisId) =>
  unico(canastas, pais, () =>
    crearAlmacen<Canasta>(`pj:canasta:${pais}`, {}, (x) => esObjeto(x) && Object.values(x).every((n) => Number.isInteger(n) && (n as number) > 0 && (n as number) <= TOPE)),
  );
const deAnotados = (pais: PaisId) =>
  unico(anotados, pais, () =>
    crearAlmacen<Anotados>(`pj:anotados:${pais}`, {}, (x) => esObjeto(x) && Object.values(x).every((t) => esObjeto(t) && Object.values(t).every((a) => esObjeto(a) && typeof a.p === "number" && a.p > 0))),
  );

export function useCanasta(pais: PaisId) {
  const almacen = deCanasta(pais);
  const items = useAlmacen(almacen);
  const poner = (id: string, cantidad: number) =>
    almacen.escribir((x) => {
      const y = { ...x };
      if (cantidad <= 0) delete y[id];
      else y[id] = Math.min(TOPE, Math.round(cantidad));
      return y;
    });
  return {
    items,
    total: Object.values(items).reduce((a, n) => a + n, 0),
    poner,
    sumar: (id: string, cuantos = 1) => poner(id, (almacen.leer()[id] ?? 0) + cuantos),
    vaciar: () => almacen.escribir(() => ({})),
  };
}

export function useAnotados(pais: PaisId) {
  const almacen = deAnotados(pais);
  const todos = useAlmacen(almacen);
  return {
    todos,
    anotar: (producto: string, tienda: string, p: number | null) =>
      almacen.escribir((x) => {
        const suyos = { ...x[producto] };
        if (p && p > 0) suyos[tienda] = { p, cuando: new Date().toISOString() };
        else delete suyos[tienda];
        const y = { ...x, [producto]: suyos };
        if (!Object.keys(suyos).length) delete y[producto];
        return y;
      }),
  };
}
