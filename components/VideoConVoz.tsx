"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { servicioPorId } from "@/lib/catalogo";
import { ponerBorde } from "@/lib/luz";
import { recurso } from "@/lib/recursos";
import { alAbrirVideo, videos, type CualVideo } from "@/lib/video";
import { preguntaPor } from "@/lib/whatsapp";
import { BotonWhatsApp } from "./Contacto";
import { useNavegacion } from "./Navegacion";
import { Boton, BotonIcono } from "./ui/Boton";
import { Adelante, Cerrar, Marca, Pausa, Repetir, Reproducir, Sonido } from "./ui/Iconos";

/** Un respiro antes de que los gajos del final de cada parte tapen los precios. */
const AIRE = 0.46;

/**
 * Un video con voz, a pantalla completa. Arriba, un gajo por capítulo. Tocar a la derecha pasa al siguiente,
 * a la izquierda vuelve, y mantener apretado lo detiene. Si se pidió un servicio, muestra solo esa parte y,
 * al terminar, deja sus precios a la vista con lo que se puede hacer.
 */
export function VideoConVoz({ cual }: { cual: CualVideo }) {
  const { titulo, capitulos, duracion } = videos[cual];
  const { ruta, ir } = useNavegacion();
  const hoja = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const barras = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [enMarcha, setEnMarcha] = useState(false);
  const [suena, setSuena] = useState(true);
  const [capitulo, setCapitulo] = useState(0);
  const [solo, setSolo] = useState(false);
  const [termino, setTermino] = useState(false);
  const [espera, setEspera] = useState(false);
  const [falla, setFalla] = useState(false);
  const fin = (i: number) => capitulos[i + 1]?.desde ?? duracion;

  useEffect(
    () =>
      alAbrirVideo(cual, (servicio) => {
        const el = video.current!;
        const i = Math.max(0, servicio ? capitulos.findIndex((c) => c.servicio === servicio) : 0);
        hoja.current!.showModal();
        setAbierto(true);
        setSolo(i > 0);
        setCapitulo(i);
        setTermino(false);
        setFalla(false);
        setSuena(true);
        el.muted = false;
        if (el.error) el.load();
        const partir = () => void (el.currentTime = i ? capitulos[i].desde + 0.02 : 0);
        // Antes de saber cuánto dura no se puede saltar.
        if (el.readyState) partir();
        else el.addEventListener("loadedmetadata", partir, { once: true });
        // Si el teléfono no lo deja partir con sonido, queda el botón de reproducir.
        el.play().catch(() => {});
      }),
    [cual, capitulos],
  );

  // El avance se dibuja cuadro a cuadro, sin pasar por React.
  useEffect(() => {
    if (!abierto) return;
    let cuadro = 0;
    let antes = -1;
    const mirar = () => {
      cuadro = requestAnimationFrame(mirar);
      const el = video.current!;
      const t = el.currentTime;
      if (t === antes) return;
      antes = t;
      // Safari avisa de que espera, pero no siempre de que volvió a andar: lo dice el tiempo.
      setEspera(false);
      const actual = solo ? capitulo : Math.max(0, capitulos.findLastIndex((c) => t >= c.desde - 0.02));
      capitulos.forEach((c, i) => {
        const v = solo && i !== actual ? 0 : (t - c.desde) / ((capitulos[i + 1]?.desde ?? duracion) - (solo ? AIRE : 0) - c.desde);
        (barras.current!.children[i] as HTMLElement).style.setProperty("--v", Math.min(1, Math.max(0, v)).toFixed(4));
      });
      setCapitulo(actual);
      const hasta = capitulos[actual + 1]?.desde;
      if (solo && hasta && !el.seeking && t >= hasta - AIRE) {
        el.pause();
        setTermino(true);
      }
    };
    cuadro = requestAnimationFrame(mirar);
    return () => cancelAnimationFrame(cuadro);
  }, [abierto, solo, capitulo, capitulos, duracion]);

  const { mundo, servicio: id } = capitulos[capitulo];
  useEffect(() => {
    const el = hoja.current!;
    for (const b of ["arriba", "abajo"] as const) ponerBorde(b, el, abierto ? mundo : undefined);
  }, [abierto, mundo]);

  // Al salir de la app se detiene; al volver, sigue quien quiera.
  useEffect(() => {
    const alOcultar = () => document.hidden && video.current!.pause();
    document.addEventListener("visibilitychange", alOcultar);
    return () => document.removeEventListener("visibilitychange", alOcultar);
  }, []);

  const saltar = (i: number) => {
    if (falla) return;
    const el = video.current!;
    const a = Math.max(0, Math.min(capitulos.length - 1, i));
    setTermino(false);
    setCapitulo(a);
    el.currentTime = capitulos[a].desde + (a ? 0.02 : 0);
    el.play().catch(() => {});
  };
  const denuevo = () => saltar(solo ? capitulo : 0);
  const alternar = () => {
    const el = video.current!;
    if (termino) denuevo();
    else if (el.paused) el.play().catch(() => {});
    else el.pause();
  };
  /** Se cortó la conexión: vuelve a pedirlo y sigue donde iba. */
  const reintentar = () => {
    const el = video.current!;
    const t = el.currentTime || capitulos[capitulo].desde;
    setFalla(false);
    el.load();
    if (t) el.addEventListener("loadedmetadata", () => void (el.currentTime = t), { once: true });
    el.play().catch(() => {});
  };
  const cerrar = () => hoja.current!.close();

  const dedo = useRef<{ x: number; reloj: number; detuvo: boolean } | null>(null);
  const soltar = (e: React.PointerEvent, cuenta: boolean) => {
    const d = dedo.current;
    dedo.current = null;
    if (!d) return;
    clearTimeout(d.reloj);
    const el = video.current!;
    if (d.detuvo) return void el.play().catch(() => {});
    if (!cuenta || Math.abs(e.clientX - d.x) > 24) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientX - r.left < r.width * 0.32) saltar(el.currentTime - capitulos[capitulo].desde > 1.6 ? capitulo : capitulo - 1);
    else if (capitulo < capitulos.length - 1) saltar(capitulo + 1);
    else el.currentTime = duracion;
  };

  const servicio = solo && id ? servicioPorId(id) : undefined;
  const siguiente = servicio && capitulos[capitulo + 1]?.servicio ? capitulos[capitulo + 1] : undefined;
  return (
    <dialog
      ref={hoja}
      className="relato color"
      data-mundo={mundo}
      aria-label={`Video: ${titulo}`}
      onClose={() => {
        video.current!.pause();
        setAbierto(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") saltar(capitulo + 1);
        else if (e.key === "ArrowLeft") saltar(capitulo - 1);
        else return;
        e.preventDefault();
      }}
    >
      <div className="relato-caja" data-espera={espera ? "" : undefined}>
        <video
          ref={video}
          src={recurso(`/media/${cual}.mp4`)}
          poster={recurso(`/media/${cual}.webp`)}
          playsInline
          preload="none"
          onPlay={() => setEnMarcha(true)}
          onPause={() => setEnMarcha(false)}
          onWaiting={() => setEspera(true)}
          onEnded={() => setTermino(true)}
          onError={() => {
            setEspera(false);
            setFalla(true);
          }}
        >
          <track kind="captions" src={recurso(`/media/${cual}.vtt`)} srcLang="es" label="Español" />
        </video>
        {!termino && !falla && (
          <div
            className="relato-toque"
            aria-hidden="true"
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              const d = { x: e.clientX, reloj: 0, detuvo: false };
              d.reloj = window.setTimeout(() => {
                if (video.current!.paused) return;
                d.detuvo = true;
                video.current!.pause();
              }, 260);
              dedo.current = d;
            }}
            onPointerUp={(e) => soltar(e, true)}
            onPointerCancel={(e) => soltar(e, false)}
            onContextMenu={(e) => e.preventDefault()}
          />
        )}
        <div className="relato-arriba">
          <div ref={barras} className="relato-capitulos" role="group" aria-label="Capítulos" hidden={falla}>
            {capitulos.map((c, i) => (
              <button
                key={c.nombre}
                type="button"
                data-quieto=""
                aria-label={c.nombre}
                aria-current={i === capitulo ? "step" : undefined}
                style={{ "--v": 0, "--i": i, flexGrow: fin(i) - c.desde } as CSSProperties}
                onClick={() => saltar(i)}
              >
                <i />
              </button>
            ))}
          </div>
          <div className="relato-botones">
            {!falla && (
              <>
                <BotonIcono nombre={termino ? "Ver de nuevo" : enMarcha ? "Pausar" : "Reproducir"} onClick={alternar}>
                  {termino ? <Repetir /> : enMarcha ? <Pausa key="p" /> : <Reproducir key="r" />}
                </BotonIcono>
                <BotonIcono
                  nombre={suena ? "Silenciar" : "Activar sonido"}
                  onClick={() => {
                    video.current!.muted = suena;
                    setSuena(!suena);
                  }}
                >
                  <Sonido key={String(suena)} activo={suena} />
                </BotonIcono>
              </>
            )}
            <BotonIcono nombre="Cerrar" onClick={cerrar}>
              <Cerrar />
            </BotonIcono>
          </div>
        </div>
        {falla && (
          <div className="relato-fin" role="alert">
            <Marca data-ola="" />
            <h2>El video no cargó</h2>
            <p>Revisa tu conexión y prueba otra vez.</p>
            <Boton className="ancho" antes={<Repetir />} onClick={reintentar}>
              Reintentar
            </Boton>
            <BotonWhatsApp className="ancho">Escríbenos por WhatsApp</BotonWhatsApp>
          </div>
        )}
        {termino && !falla && servicio && (
          <div className="relato-fin de-servicio">
            <Boton
              className="ancho"
              onClick={() => {
                cerrar();
                if (ruta.pantalla !== "servicio" || ruta.id !== servicio.id) ir({ pantalla: "servicio", id: servicio.id });
              }}
            >
              Cotizar este servicio
            </Boton>
            <BotonWhatsApp className="ancho" mensaje={preguntaPor(servicio)}>
              Preguntar por WhatsApp
            </BotonWhatsApp>
            {siguiente ? (
              <Boton aspecto="suave" className="ancho" icono={<Adelante />} onClick={() => saltar(capitulo + 1)}>
                {`Siguiente: ${siguiente.nombre}`}
              </Boton>
            ) : (
              <Boton aspecto="suave" className="ancho" antes={<Repetir />} onClick={denuevo}>
                Ver de nuevo
              </Boton>
            )}
          </div>
        )}
        {termino && !falla && !servicio && (
          <div className="relato-fin">
            <Marca data-ola="" />
            <h2>Cuéntanos tu idea</h2>
            <BotonWhatsApp className="ancho">Escríbenos por WhatsApp</BotonWhatsApp>
            <Boton
              className="ancho"
              onClick={() => {
                cerrar();
                ir({ pantalla: "cotizar" });
              }}
            >
              Armar mi cotización
            </Boton>
            <Boton aspecto="suave" className="ancho" antes={<Repetir />} onClick={denuevo}>
              Ver de nuevo
            </Boton>
          </div>
        )}
      </div>
    </dialog>
  );
}
