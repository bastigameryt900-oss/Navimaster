"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { estudio } from "@/lib/catalogo";
import { sinMovimiento } from "@/lib/movimiento";

/** El arco que recorre el sol: de un pie a otro de la puerta. */
const ARCO = "M 24 132 C 84 20, 236 20, 296 132";
/** Dónde queda cada paso sobre el arco (0..1). */
const PUNTOS = [0.06, 0.35, 0.65, 0.94];
const punto = (t: number) => {
  const m = 1 - t;
  const b = (a: number, c: number, d: number, e: number) => m ** 3 * a + 3 * m * m * t * c + 3 * m * t * t * d + t ** 3 * e;
  return [b(24, 84, 236, 296), b(132, 20, 20, 132)];
};

/** Los cuatro pasos, de la idea a la entrega: al pasarlos, el sol recorre el cielo y aclara el día. */
export function Proceso() {
  const pista = useRef<HTMLOListElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const [paso, setPaso] = useState(0);
  const { proceso } = estudio;

  useEffect(() => {
    const el = pista.current!;
    const poner = (p: number) => caja.current!.style.setProperty("--p", p.toFixed(4));
    const mirar = () => {
      const resto = el.scrollWidth - el.clientWidth;
      if (resto < 4) return; // En pantallas anchas se ven los cuatro a la vez.
      const p = Math.min(1, Math.max(0, el.scrollLeft / resto));
      poner(p);
      setPaso(Math.round(p * (proceso.length - 1)));
    };
    el.addEventListener("scroll", mirar, { passive: true });
    return () => el.removeEventListener("scroll", mirar);
  }, [proceso.length]);

  function ir(i: number) {
    const el = pista.current!;
    const resto = el.scrollWidth - el.clientWidth;
    if (resto > 4) return el.scrollTo({ left: (resto * i) / (proceso.length - 1), behavior: sinMovimiento() ? "instant" : "smooth" });
    setPaso(i);
    caja.current!.style.setProperty("--p", String(i / (proceso.length - 1)));
  }

  return (
    <section className="seccion proceso" id="proceso">
      <h2>¿Cómo trabajamos?</h2>
      <p className="entradilla">Un proceso corto y transparente, de tu idea a la entrega.</p>
      <div ref={caja} className="proceso-caja">
        <div className="cielo" role="group" aria-label="Pasos">
          <svg viewBox="0 0 320 150" aria-hidden="true">
            <path className="cielo-arco" d={ARCO} />
            <path className="cielo-suelo" d="M0 132H320" />
          </svg>
          <span className="cielo-recorte" aria-hidden="true">
            <span className="cielo-sol" />
          </span>
          {proceso.map((p, i) => {
            const [x, y] = punto(PUNTOS[i]);
            return (
              <button
                key={p.titulo}
                type="button"
                className="cielo-paso"
                aria-current={i === paso ? "step" : undefined}
                aria-label={`Paso ${i + 1}: ${p.titulo}`}
                style={{ left: `${(x / 320) * 100}%`, top: `${(y / 150) * 100}%` } as CSSProperties}
                onClick={() => ir(i)}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        {/* En el celular se desliza: con teclado también tiene que poder. */}
        <ol ref={pista} className="pasos" tabIndex={0} aria-label="Pasos">
          {proceso.map((p, i) => (
            <li key={p.titulo} data-actual={i === paso}>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
