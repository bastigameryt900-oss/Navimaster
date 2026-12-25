"use client";

/** Elegir una entre varias: el sol se pone en la que estaba y sale en la nueva. */
export function Fichas({ nombre, opciones, valor, alElegir, ...p }: {
  nombre: string;
  opciones: readonly string[];
  valor: string;
  alElegir: (v: string) => void;
  "aria-describedby"?: string;
}) {
  return (
    <div className="fichas">
      {opciones.map((o) => (
        <label key={o} className="ficha pulsa">
          <input type="radio" name={nombre} value={o} checked={o === valor} onChange={() => alElegir(o)} className="sr-only" {...p} />
          <span>{o}</span>
        </label>
      ))}
    </div>
  );
}
