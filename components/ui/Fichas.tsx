"use client";

import type { Mundo } from "@/lib/paleta";

const TONOS: Mundo[] = ["azul", "amarillo", "rojo", "verde", "naranja"];

/** Elegir una entre varias: cada gajo se llena de su color. */
export function Fichas({ nombre, opciones, valor, alElegir, ...p }: {
  nombre: string;
  opciones: readonly string[];
  valor: string;
  alElegir: (v: string) => void;
  "aria-describedby"?: string;
}) {
  return (
    <div className="fichas">
      {opciones.map((o, i) => (
        <label key={o} className="ficha-opcion gajo pulsa" data-mundo={TONOS[i % TONOS.length]}>
          <input type="radio" name={nombre} value={o} checked={o === valor} onChange={() => alElegir(o)} className="sr-only" {...p} />
          <span>{o}</span>
        </label>
      ))}
    </div>
  );
}
