"use client";

import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { gajo } from "@/lib/logo";
import { ponerBorde } from "@/lib/luz";
import type { Mundo } from "@/lib/paleta";
import { Grada } from "./Grada";
import { Letras } from "./Letras";

/** Mientras el elemento pasa por detrás de la cabecera, ella y la hora del teléfono toman su color. */
function useCabeceraDeColor<T extends HTMLElement>(mundo: Mundo) {
  const bloque = useRef<T>(null);
  useEffect(() => {
    const el = bloque.current!;
    const alto = document.querySelector<HTMLElement>(".cabecera")?.offsetHeight ?? 60;
    // Una línea a media cabecera: manda el bloque que la cruza.
    const linea = Math.round(alto * 0.72);
    const o = new IntersectionObserver(([e]) => ponerBorde("arriba", el, e.isIntersecting ? mundo : undefined), {
      root: document,
      rootMargin: `${-linea}px 0px ${linea + 1 - innerHeight}px`,
    });
    o.observe(el);
    return () => {
      o.disconnect();
      ponerBorde("arriba", el);
    };
  }, [mundo]);
  return bloque;
}

/** Un anillo de 24 gajos en dos vueltas. */
const RUEDA = Array.from({ length: 24 }, (_, i) => gajo(i * 15, 7.5, 27, 35.5, 0.75) + gajo(i * 15, 7.5, 37.5, 49, 0.75)).join("");

/** Lo primero de cada pestaña: un bloque de su color, con los gajos colgando. */
export function Cabeza({ mundo, titulo, children, desde = 0 }: { mundo: Mundo; titulo: string; children: ReactNode; desde?: number }) {
  return (
    <header ref={useCabeceraDeColor<HTMLElement>(mundo)} className="cabeza color" data-mundo={mundo}>
      <div className="cabeza-rueda" aria-hidden="true">
        <svg viewBox="0 0 100 100">
          <path d={RUEDA} strokeWidth="0.9" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="contenido">
        <h1 className="letras" aria-label={titulo}>
          <Letras texto={titulo} />
        </h1>
        {children}
      </div>
      <Grada cuelga desde={desde} />
    </header>
  );
}

/** Una sección entera de un color, con su grada de pie encima. */
export function Banda({ mundo, children, desde = 0, ...p }: { mundo: Mundo; children: ReactNode; desde?: number } & ComponentProps<"section">) {
  return (
    <section ref={useCabeceraDeColor<HTMLElement>(mundo)} className="banda color" data-mundo={mundo} {...p}>
      <Grada desde={desde} />
      {children}
    </section>
  );
}
