/* eslint-disable @next/next/no-img-element -- La web se exporta estática: no hay servidor que optimice imágenes. */
"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { estudio } from "@/lib/catalogo";
import { enRueda } from "@/lib/logo";
import { sinMovimiento } from "@/lib/movimiento";
import type { Mundo } from "@/lib/paleta";
import { recurso } from "@/lib/recursos";
import { abrirVideo, videos } from "@/lib/video";
import { Banda } from "./ui/Bloque";
import { Reproducir } from "./ui/Iconos";

const TONOS: Mundo[] = ["amarillo", "rojo", "celeste", "naranja"];
const segundos = Math.round(videos.proceso.duracion);

/** Cómo trabajamos: el video con voz y, para quien prefiera leer, los cuatro pasos en una rueda. */
export function Proceso() {
  const pista = useRef<HTMLOListElement>(null);
  const [paso, setPaso] = useState(0);
  const { proceso } = estudio;

  useEffect(() => {
    const el = pista.current!;
    const mirar = () => {
      if (el.scrollWidth - el.clientWidth < 4) return; // En pantallas anchas se ven los cuatro a la vez.
      setPaso(Math.round(el.scrollLeft / el.clientWidth));
    };
    el.addEventListener("scroll", mirar, { passive: true });
    return () => el.removeEventListener("scroll", mirar);
  }, []);

  return (
    <Banda mundo="azul" desde={5} id="proceso">
      <div className="contenido proceso-caja">
        <div className="proceso-texto">
          <h2>¿Cómo trabajamos?</h2>
          <p className="entradilla">Un proceso corto y transparente, de tu idea a la entrega. Te lo contamos en un video.</p>
        </div>
        <button type="button" className="afiche gajo ola" onClick={() => abrirVideo("proceso")} aria-label={`Ver el video: cómo trabajamos, ${segundos} segundos`}>
          <img src={recurso("/media/proceso.webp")} alt="" width={720} height={1280} loading="lazy" decoding="async" draggable={false} />
          <span className="afiche-boton gajo">
            <Reproducir />
          </span>
          <span className="afiche-dura gajo">Con voz, {segundos} segundos</span>
        </button>
        <div className="rueda-pasos" role="group" aria-label="Pasos">
          {proceso.map((p, i) => (
            <button
              key={p.titulo}
              type="button"
              className="gajo ola"
              data-mundo={TONOS[i]}
              style={enRueda((i - 1.5) * 10) as CSSProperties}
              aria-current={i === paso ? "step" : undefined}
              aria-label={`Paso ${i + 1}: ${p.titulo}`}
              onClick={() => pista.current!.scrollTo({ left: pista.current!.clientWidth * i, behavior: sinMovimiento() ? "instant" : "smooth" })}
            >
              <span>{i + 1}</span>
            </button>
          ))}
        </div>
        {/* En el celular se desliza: con teclado también tiene que poder. */}
        <ol ref={pista} className="pasos" tabIndex={0} aria-label="Pasos">
          {proceso.map((p) => (
            <li key={p.titulo} className="gajo">
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </Banda>
  );
}
