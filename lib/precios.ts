"use client";

import { useSyncExternalStore } from "react";
import { CapacitorHttp } from "@capacitor/core";
import { servicios } from "./catalogo";
import { marca } from "./marca";
import { esNativa } from "./nativo";

/**
 * La app instalada lleva los precios del día en que se compiló. Al abrirla con
 * red consulta los publicados en aurorastudios.shop y, si cambiaron, usa esos.
 * La versión web no lo necesita: se publica de nuevo con cada cambio.
 */
const CLAVE = "aurora:precios";
let version = 0;
const oyentes = new Set<() => void>();

/** Solo se acepta la lista completa y con números sensatos: a medias, no se toca nada. */
function aplicar(precios: Record<string, unknown>) {
  const nuevos = servicios.flatMap((s) => s.opciones.map((o) => ({ o, precio: Number(precios[`${s.nombre} (${o.nombre})`]) })));
  if (!nuevos.every(({ precio }) => Number.isInteger(precio) && precio > 0 && precio < 100_000_000)) return false;
  const cambian = nuevos.filter(({ o, precio }) => o.precio !== precio);
  cambian.forEach(({ o, precio }) => (o.precio = precio));
  if (cambian.length) {
    version++;
    oyentes.forEach((f) => f());
  }
  return true;
}

export async function ponerPreciosAlDia() {
  if (!esNativa()) return;
  try {
    aplicar(JSON.parse(localStorage.getItem(CLAVE) ?? "{}"));
  } catch {}
  try {
    const { data } = await CapacitorHttp.get({ url: `${marca.web}/`, responseType: "text", connectTimeout: 8000, readTimeout: 12000 });
    const lista: Record<string, number> = {};
    for (const [, json] of String(data).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))
      for (const g of JSON.parse(json)["@graph"] ?? [])
        for (const o of g.hasOfferCatalog?.itemListElement ?? []) lista[o.itemOffered.name] = Number(o.price);
    if (aplicar(lista)) localStorage.setItem(CLAVE, JSON.stringify(lista));
  } catch {
    // Sin red o con la web cambiada: valen los últimos precios conocidos.
  }
}

/** Vuelve a pintar la app cuando llegan precios nuevos. */
export const usePreciosAlDia = () =>
  useSyncExternalStore(
    (f) => (oyentes.add(f), () => void oyentes.delete(f)),
    () => version,
    () => 0,
  );
