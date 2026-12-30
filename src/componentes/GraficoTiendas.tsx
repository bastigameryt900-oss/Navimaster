"use client";

import { useState } from "react";

export type Barra = { id: string; nombre: string; valor: number; etiqueta: string; detalle: string; destacada: boolean };

/**
 * Barras horizontales con una sola medida: la destacada en tinta y el resto en gris.
 * Cada barra parte de cero y lleva un solo número en la punta; el detalle sale al tocarla o enfocarla.
 */
export function GraficoTiendas({ barras, titulo }: { barras: Barra[]; titulo: string }) {
  const [abierta, setAbierta] = useState<string | null>(null);
  const maximo = Math.max(...barras.map((b) => b.valor), 1);
  return (
    <figure>
      <figcaption className="mb-3 font-bold">{titulo}</figcaption>
      <ul className="flex flex-col gap-1">
        {barras.map((b, i) => (
          <li key={b.id}>
            <button
              type="button"
              aria-expanded={abierta === b.id}
              onClick={() => setAbierta(abierta === b.id ? null : b.id)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setAbierta(b.id)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setAbierta(null)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setAbierta(b.id)}
              onBlur={() => setAbierta(null)}
              className="group grid min-h-11 w-full grid-cols-[minmax(5.6rem,24%)_1fr] items-center gap-3 rounded-md text-left"
            >
              <span className={`truncate text-[0.95rem] ${b.destacada ? "font-extrabold" : "font-semibold text-texto-2"}`}>{b.nombre}</span>
              <span className="flex min-w-0 items-center gap-2.5" style={{ borderLeft: "1px solid var(--linea)" }}>
                <span
                  className="block h-[18px] shrink-0 origin-left rounded-r-[4px] transition-[filter] [animation:crecer_.7s_var(--suave)_both] group-hover:brightness-90"
                  style={{ width: `max(${b.valor ? 3 : 0}px, calc((100% - 7rem) * ${(b.valor / maximo).toFixed(4)}))`, background: b.destacada ? "var(--texto)" : "var(--barra)", animationDelay: `${i * 70}ms` }}
                />
                <span className={`whitespace-nowrap text-[0.98rem] tabular-nums ${b.destacada ? "font-extrabold" : "font-semibold"}`}>{b.etiqueta}</span>
              </span>
            </button>
            <p className={`grid text-sm text-texto-2 transition-[grid-template-rows,opacity] duration-200 ${abierta === b.id ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
              <span className="overflow-hidden"><span className="block pb-2">{b.detalle}</span></span>
            </p>
          </li>
        ))}
      </ul>
    </figure>
  );
}
