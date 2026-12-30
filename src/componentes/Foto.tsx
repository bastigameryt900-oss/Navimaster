"use client";

import { rutaFoto } from "@/lib/fotos";
import type { PaisId, Producto } from "@/lib/tipos";

/** Foto del producto sin fondo. Ya viene recortada y liviana, así que no pasa por el optimizador de imágenes. */
export function Foto({ pais, p, prioridad = false, className = "parado", tamano = 384 }: { pais: PaisId; p: Pick<Producto, "id" | "nombre" | "foto">; prioridad?: boolean; className?: string; tamano?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.foto ?? rutaFoto(pais, p.id)} alt="" width={tamano} height={tamano} loading={prioridad ? "eager" : "lazy"} fetchPriority={prioridad ? "high" : "auto"} decoding="async" draggable={false} className={className} />
  );
}
