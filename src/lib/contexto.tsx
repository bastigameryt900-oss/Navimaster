"use client";

import { createContext, use, useMemo, type ReactNode } from "react";
import { PAISES, type Pais } from "./paises.ts";
import type { Catalogo, Producto } from "./tipos.ts";

type Valor = { catalogo: Catalogo; pais: Pais; porId: Map<string, Producto> };
const Contexto = createContext<Valor | null>(null);

export function ProveedorCatalogo({ catalogo, children }: { catalogo: Catalogo; children: ReactNode }) {
  const valor = useMemo(() => ({ catalogo, pais: PAISES[catalogo.pais], porId: new Map(catalogo.productos.map((p) => [p.id, p])) }), [catalogo]);
  return <Contexto value={valor}>{children}</Contexto>;
}

export function useCatalogo(): Valor {
  const v = use(Contexto);
  if (!v) throw new Error("Falta <ProveedorCatalogo> más arriba en el árbol");
  return v;
}
