"use client";

import { useRef } from "react";
import { useCanasta } from "@/lib/canasta";
import { useCatalogo } from "@/lib/contexto";
import type { Producto } from "@/lib/tipos";
import { volarACanasta } from "@/lib/volar";
import { Icono } from "./Iconos";

/** Botón redondo de la tarjeta: agrega uno y muestra cuántos van. */
export function BotonSumar({ p, className = "" }: { p: Producto; className?: string }) {
  const { pais } = useCatalogo();
  const { items, sumar } = useCanasta(pais.id);
  const boton = useRef<HTMLButtonElement>(null);
  const van = items[p.id] ?? 0;
  return (
    <button
      ref={boton}
      type="button"
      aria-label={`Agregar ${p.nombre} a la ${pais.palabras.canasta}${van ? `, ya hay ${van}` : ""}`}
      onClick={() => {
        volarACanasta(boton.current?.closest("[data-tarjeta]")?.querySelector("img") ?? null);
        sumar(p.id);
      }}
      className={`redondo bg-tinta text-amarillo shadow-[0_6px_12px_-6px_rgb(0_0_0/.7)] hover:scale-108 ${className}`}
    >
      {van ? <span key={van} className="text-lg font-black [animation:saltito_.3s]">{van}</span> : <Icono nombre="mas" strokeWidth={3} />}
    </button>
  );
}

/** Menos / cantidad / más, para la canasta y la página del producto. */
export function Cantidad({ p, minimo = 0 }: { p: Producto; minimo?: number }) {
  const { pais } = useCatalogo();
  const { items, poner } = useCanasta(pais.id);
  const n = items[p.id] ?? 0;
  return (
    <div className="inline-flex items-center rounded-md" style={{ boxShadow: "inset 0 0 0 1.5px var(--linea)" }}>
      <button type="button" className="redondo" aria-label={`Quitar uno de ${p.nombre}`} onClick={() => poner(p.id, Math.max(minimo, n - 1))}>
        <Icono nombre={n <= 1 && !minimo ? "basura" : "menos"} tamano={19} />
      </button>
      <span className="min-w-7 text-center text-lg font-extrabold tabular-nums" aria-live="polite">{n}</span>
      <button type="button" className="redondo" aria-label={`Agregar uno más de ${p.nombre}`} onClick={() => poner(p.id, n + 1)}>
        <Icono nombre="mas" tamano={19} />
      </button>
    </div>
  );
}
