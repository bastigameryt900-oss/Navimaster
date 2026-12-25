"use client";

import { MAXIMO } from "@/lib/cotizacion";
import { Mas, Menos } from "./Iconos";
import { Rodillo } from "./Rodillo";

/** De a cuántos. Con `alQuitar`, bajar de uno lo saca de la cotización. */
export function Cantidad({
  valor,
  alCambiar,
  alQuitar,
  de,
}: {
  valor: number;
  alCambiar: (n: number) => void;
  alQuitar?: () => void;
  /** Qué se cuenta, para lectores de pantalla. */
  de: string;
}) {
  return (
    <div className="cantidad" role="group" aria-label={`Cantidad de ${de}`}>
      <button
        type="button"
        className="amanece"
        aria-label={valor > 1 || !alQuitar ? "Uno menos" : `Quitar ${de}`}
        disabled={valor <= 1 && !alQuitar}
        onClick={() => (valor > 1 ? alCambiar(valor - 1) : alQuitar?.())}
      >
        <Menos />
      </button>
      <span aria-live="polite">
        <Rodillo texto={String(valor)} />
      </span>
      <button type="button" className="amanece" aria-label="Uno más" disabled={valor >= MAXIMO} onClick={() => alCambiar(valor + 1)}>
        <Mas />
      </button>
    </div>
  );
}
