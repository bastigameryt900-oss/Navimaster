"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { sinMovimiento } from "@/lib/movimiento";
import { BotonIcono } from "./ui/Boton";
import { Adelante, Atras } from "./ui/Iconos";

/** Una rueda de tarjetas que se gira con el dedo; con ratón aparecen las flechas. */
export function Carrusel({ titulo, children, clase = "" }: { titulo: ReactNode; children: ReactNode; clase?: string }) {
  const pista = useRef<HTMLUListElement>(null);
  const [borde, setBorde] = useState({ inicio: true, fin: false });

  useEffect(() => {
    const el = pista.current!;
    // Donde el CSS no puede seguir el desplazamiento, la rueda se gira desde aquí (@keyframes rueda).
    const aMano = !CSS.supports("animation-timeline: view()") && !sinMovimiento();
    const mirar = () => {
      setBorde({ inicio: el.scrollLeft < 8, fin: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
      if (!aMano) return;
      const medio = el.scrollLeft + el.clientWidth / 2;
      for (const t of el.children as HTMLCollectionOf<HTMLElement>) {
        const q = Math.max(-1, Math.min(1, (t.offsetLeft - el.offsetLeft + t.offsetWidth / 2 - medio) / ((el.clientWidth + t.offsetWidth) / 2)));
        t.style.transform = `translateY(${22 * q * q}px) rotate(${7 * q}deg)`;
      }
    };
    const o = new ResizeObserver(mirar);
    o.observe(el);
    el.addEventListener("scroll", mirar, { passive: true });
    return () => {
      o.disconnect();
      el.removeEventListener("scroll", mirar);
    };
  }, []);

  const mover = (hacia: 1 | -1) => {
    const el = pista.current!;
    el.scrollBy({ left: hacia * el.clientWidth * 0.8, behavior: sinMovimiento() ? "instant" : "smooth" });
  };

  return (
    <section className={`seccion ${clase}`}>
      <div className="seccion-titulo">
        <h2>{titulo}</h2>
        <div className="carrusel-flechas" data-sobran={borde.inicio && borde.fin}>
          <BotonIcono nombre="Anteriores" disabled={borde.inicio} onClick={() => mover(-1)}>
            <Atras />
          </BotonIcono>
          <BotonIcono nombre="Siguientes" disabled={borde.fin} onClick={() => mover(1)}>
            <Adelante />
          </BotonIcono>
        </div>
      </div>
      <ul ref={pista} className="carrusel">
        {children}
      </ul>
    </section>
  );
}
