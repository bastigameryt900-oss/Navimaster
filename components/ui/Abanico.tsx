import type { CSSProperties } from "react";
import { TRAZO_A, gajo } from "@/lib/logo";

const COLORES = ["rojo", "azul", "amarillo", "verde", "naranja", "celeste", "rojo", "amarillo", "azul", "naranja", "verde", "celeste", "rojo"];
const PASO = 180 / (COLORES.length - 1);

/** Medio anillo con la A al centro, que asoma por el borde. Se abre de un lado al otro al llegar a él (animaciones.css). */
export const Abanico = () => (
  <div className="abanico" aria-hidden="true">
    <svg viewBox="0 0 1000 500">
      {COLORES.map((c, i) => (
        <path
          key={i}
          className="abanico-gajo"
          style={{ "--cierra": (-i * PASO).toFixed(1) } as CSSProperties}
          d={gajo(-90 + i * PASO, PASO / 2, 236, 474, 15, [500, 500])}
          fill={`var(--${c})`}
          stroke={`var(--${c})`}
          strokeWidth="22"
          strokeLinejoin="round"
        />
      ))}
      <g transform="translate(374 262) scale(2.52)">
        <path d={TRAZO_A} fill="none" stroke="var(--sobre-pagina)" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="50" cy="80" r="10.5" fill="var(--amarillo)" />
      </g>
    </svg>
  </div>
);
