"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { esNativa } from "@/lib/nativo";
import { marca } from "@/lib/marca";
import { RUTAS_EN_ANCLA } from "@/lib/rutas";
import { Boton, BotonIcono } from "./ui/Boton";
import { Cerrar, Compartir, Descargar, Listo, Mas } from "./ui/Iconos";

type EventoInstalar = Event & { prompt: () => Promise<void> };

function plataforma() {
  if (esNativa() || matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return "instalada";
  // El iPad moderno se presenta como un Mac con pantalla táctil.
  if (/iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) return "iphone";
  return /android/i.test(navigator.userAgent) ? "android" : "otro";
}

/** Invita a poner la app en la pantalla de inicio. No aparece si ya es una app. */
export function Instalar() {
  const donde = useSyncExternalStore(() => () => {}, plataforma, () => "instalada");
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const hoja = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const guardar = (e: Event) => {
      e.preventDefault();
      setEvento(e as EventoInstalar);
    };
    addEventListener("beforeinstallprompt", guardar);
    return () => removeEventListener("beforeinstallprompt", guardar);
  }, []);

  if (RUTAS_EN_ANCLA || donde === "instalada" || (donde !== "iphone" && !evento)) return null;

  return (
    <div className="instalar gajo">
      <p>
        <b>Ten {marca.nombre} en tu celular.</b> Se abre a pantalla completa y guarda tu cotización.
      </p>
      <Boton
        aspecto="suave"
        antes={<Descargar />}
        onClick={() => {
          if (evento) void evento.prompt().then(() => setEvento(null));
          else hoja.current?.showModal();
        }}
      >
        Instalar la app
      </Boton>
      <dialog ref={hoja} className="hoja" aria-labelledby="hoja-titulo" onClick={(e) => e.target === e.currentTarget && hoja.current?.close()}>
        <div>
          <BotonIcono nombre="Cerrar" className="hoja-cerrar" onClick={() => hoja.current?.close()}>
            <Cerrar />
          </BotonIcono>
          <h2 id="hoja-titulo">Instalar en iPhone</h2>
          <ol>
            <li>
              <Compartir /> En Safari, toca el botón Compartir.
            </li>
            <li>
              <Mas /> Elige «Agregar a inicio».
            </li>
            <li>
              <Listo /> Toca «Agregar».
            </li>
          </ol>
        </div>
      </dialog>
    </div>
  );
}
