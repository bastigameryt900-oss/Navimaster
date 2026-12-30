"use client";

import { partes, precio } from "@/lib/formato";
import type { Pais } from "@/lib/paises";

const DIGITOS = "0123456789".split("");

/** Un precio escrito como en la etiqueta: símbolo chico, número grande, centavos arriba. */
export function Precio({ pais, valor, rueda = false, className = "" }: { pais: Pais; valor: number; rueda?: boolean; className?: string }) {
  const { simbolo, entero, centavos } = partes(pais, valor);
  return (
    <span className={`precio ${className}`}>
      <span className="sr-only">{precio(pais, valor)}</span>
      <span aria-hidden="true" className="contents">
        <span className="simbolo">{simbolo}</span>
        <span>
          {rueda
            ? [...entero].map((c, i) => {
                const desde = entero.length - i;
                const n = DIGITOS.indexOf(c);
                return n < 0 ? (
                  <span key={`s${desde}`}>{c}</span>
                ) : (
                  <span key={desde} className="rodillo">
                    <span style={{ transform: `translateY(${-n * 0.8}em)`, transitionDelay: `${i * 45}ms` }}>
                      {DIGITOS.map((d) => <i key={d}>{d}</i>)}
                    </span>
                  </span>
                );
              })
            : entero}
        </span>
        {centavos && <span className="centavos">{centavos}</span>}
      </span>
    </span>
  );
}
