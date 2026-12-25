"use client";

import { useEffect, useRef, useState } from "react";
import { sinMovimiento } from "@/lib/movimiento";
import { recurso } from "@/lib/recursos";
import { BotonIcono } from "./ui/Boton";
import { Pausa, Reproducir, Sonido } from "./ui/Iconos";

/** El video de Aurora Studios. Corre en silencio mientras se ve; el sonido lo pone quien mira. */
export function VideoPromo({ activa }: { activa: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const quiereVer = useRef(true);
  const [enMarcha, setEnMarcha] = useState(false);
  const [suena, setSuena] = useState(false);
  const barra = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = video.current!;
    if (sinMovimiento()) quiereVer.current = false;
    if (!activa) return el.pause();
    const o = new IntersectionObserver(
      ([e]) => {
        // `play` falla con el ahorro de batería del iPhone: queda el botón.
        if (e.isIntersecting && quiereVer.current) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.4 },
    );
    o.observe(el);
    return () => o.disconnect();
  }, [activa]);

  function alternar() {
    const el = video.current!;
    quiereVer.current = el.paused;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }
  function alternarSonido() {
    const el = video.current!;
    el.muted = suena;
    setSuena(!suena);
    if (!suena && el.paused) alternar();
  }

  return (
    <div className="promo gajo">
      <video
        ref={video}
        src={recurso("/media/promo.mp4")}
        poster={recurso("/media/promo.webp")}
        aria-label="Video de presentación de Aurora Studios"
        muted
        loop
        playsInline
        preload="none"
        onPlay={() => setEnMarcha(true)}
        onPause={() => setEnMarcha(false)}
        onTimeUpdate={(e) => barra.current?.style.setProperty("--v", String(e.currentTarget.currentTime / (e.currentTarget.duration || 1)))}
      />
      <span ref={barra} className="promo-barra" aria-hidden="true" />
      <div className="promo-botones">
        <BotonIcono nombre={enMarcha ? "Pausar video" : "Reproducir video"} onClick={alternar}>
          {enMarcha ? <Pausa key="p" /> : <Reproducir key="r" />}
        </BotonIcono>
        <BotonIcono nombre={suena ? "Silenciar" : "Activar sonido"} onClick={alternarSonido}>
          <Sonido key={String(suena)} activo={suena} />
        </BotonIcono>
      </div>
    </div>
  );
}
