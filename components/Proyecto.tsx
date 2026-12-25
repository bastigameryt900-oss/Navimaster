/* eslint-disable @next/next/no-img-element -- La web se exporta estática: no hay servidor que optimice imágenes. */
"use client";

import type { Proyecto as Datos } from "@/lib/catalogo";
import { abrirWeb } from "@/lib/nativo";
import { recurso } from "@/lib/recursos";
import { Estrella } from "./ui/Iconos";

/** El sitio de un cliente en un computador y un celular. Al avanzar por la pantalla, el celular se adelanta. */
export function Dispositivos({ ancha, movil, prioridad = false }: Pick<Datos, "ancha" | "movil"> & { prioridad?: boolean }) {
  const carga = prioridad ? "eager" : "lazy";
  return (
    <div className="dispositivos">
      <span className="computador">
        <img src={recurso(ancha.src)} width={ancha.ancho} height={ancha.alto} alt={ancha.alt} loading={carga} decoding="async" draggable={false} />
      </span>
      <span className="celular">
        <img src={recurso(movil.src)} width={movil.ancho} height={movil.alto} alt={movil.alt} loading={carga} decoding="async" draggable={false} />
      </span>
    </div>
  );
}

export function Resena({ resena: { texto, autor, estrellas } }: Pick<Datos, "resena">) {
  return (
    <figure className="resena">
      <span className="estrellas" role="img" aria-label={`${estrellas} de 5 estrellas`}>
        {Array.from({ length: estrellas }, (_, i) => (
          <Estrella key={i} style={{ "--i": i } as React.CSSProperties} />
        ))}
      </span>
      <blockquote>“{texto}”</blockquote>
      <figcaption>{autor}</figcaption>
    </figure>
  );
}

/** Enlace que en la app se abre sin salir de ella. */
export function EnlaceWeb({ url, children, ...p }: { url: string; children: React.ReactNode } & Omit<React.ComponentProps<"a">, "href">) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener"
      {...p}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        void abrirWeb(url);
      }}
    >
      {children}
    </a>
  );
}
