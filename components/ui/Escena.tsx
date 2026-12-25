/* eslint-disable @next/next/no-img-element -- La web se exporta estática: no hay servidor que optimice imágenes. */
"use client";

import { useEffect, useRef } from "react";
import { mundo, type Servicio } from "@/lib/catalogo";
import { sinMovimiento } from "@/lib/movimiento";
import { recurso } from "@/lib/recursos";

/**
 * El video 3D de un servicio. La imagen fija es su primer cuadro: el video se
 * pone encima sin salto cuando la escena está a la vista, y se detiene al salir.
 */
export function Escena({ servicio, prioridad = false, className = "" }: { servicio: Servicio; prioridad?: boolean; className?: string }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = video.current!;
    if (sinMovimiento()) return;
    const o = new IntersectionObserver(
      ([e]) => {
        // `play` falla con el ahorro de batería del iPhone: queda la imagen fija.
        if (e.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.4 },
    );
    o.observe(el);
    return () => o.disconnect();
  }, []);

  return (
    <span className={`escena ${className}`} data-escena={servicio.id} data-mundo={mundo(servicio)}>
      <img
        src={recurso(`/media/${servicio.id}.webp`)}
        alt=""
        width={720}
        height={720}
        loading={prioridad ? "eager" : "lazy"}
        fetchPriority={prioridad ? "high" : undefined}
        decoding="async"
        draggable={false}
      />
      <video
        ref={video}
        src={recurso(`/media/${servicio.id}.mp4`)}
        muted
        loop
        playsInline
        preload="none"
        disableRemotePlayback
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={(e) => (e.currentTarget.dataset.corre = "")}
      />
    </span>
  );
}
