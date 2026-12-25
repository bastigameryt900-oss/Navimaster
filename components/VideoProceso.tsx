"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ponerBorde } from "@/lib/luz";
import { recurso } from "@/lib/recursos";
import { alAbrirVideo, capitulos, duracion } from "@/lib/video";
import { BotonWhatsApp } from "./Contacto";
import { useNavegacion } from "./Navegacion";
import { Boton, BotonIcono } from "./ui/Boton";
import { Cerrar, Marca, Pausa, Repetir, Reproducir, Sonido } from "./ui/Iconos";

const fin = (i: number) => capitulos[i + 1]?.desde ?? duracion;

/**
 * «Cómo trabajamos», contado a pantalla completa y con voz. Arriba, un gajo por capítulo.
 * Tocar a la derecha pasa al siguiente, a la izquierda vuelve, y mantener apretado lo detiene.
 */
export function VideoProceso() {
  const { ir } = useNavegacion();
  const hoja = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const barras = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [enMarcha, setEnMarcha] = useState(false);
  const [suena, setSuena] = useState(true);
  const [capitulo, setCapitulo] = useState(0);
  const [termino, setTermino] = useState(false);
  const [espera, setEspera] = useState(false);
  const [falla, setFalla] = useState(false);

  useEffect(
    () =>
      alAbrirVideo(() => {
        const el = video.current!;
        hoja.current!.showModal();
        setAbierto(true);
        setTermino(false);
        setFalla(false);
        setSuena(true);
        el.muted = false;
        if (el.error) el.load();
        el.currentTime = 0;
        // Si el teléfono no lo deja partir con sonido, queda el botón de reproducir.
        el.play().catch(() => {});
      }),
    [],
  );

  // El avance se dibuja cuadro a cuadro, sin pasar por React.
  useEffect(() => {
    if (!abierto) return;
    let cuadro = 0;
    let antes = -1;
    const mirar = () => {
      const t = video.current!.currentTime;
      // Safari avisa de que espera, pero no siempre de que volvió a andar: lo dice el tiempo.
      if (t !== antes) setEspera(false);
      antes = t;
      let actual = 0;
      capitulos.forEach((c, i) => {
        if (t >= c.desde - 0.02) actual = i;
        const v = Math.min(1, Math.max(0, (t - c.desde) / (fin(i) - c.desde)));
        (barras.current!.children[i] as HTMLElement).style.setProperty("--v", v.toFixed(4));
      });
      setCapitulo(actual);
      cuadro = requestAnimationFrame(mirar);
    };
    cuadro = requestAnimationFrame(mirar);
    return () => cancelAnimationFrame(cuadro);
  }, [abierto]);

  const { mundo } = capitulos[capitulo];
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
    setTermino(false);
    el.currentTime = capitulos[Math.max(0, Math.min(capitulos.length - 1, i))].desde;
    el.play().catch(() => {});
  };
  const alternar = () => {
    const el = video.current!;
    if (termino) saltar(0);
    else if (el.paused) el.play().catch(() => {});
    else el.pause();
  };
  /** Se cortó la conexión: vuelve a pedirlo y sigue donde iba. */
  const reintentar = () => {
    const el = video.current!;
    const t = el.currentTime;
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

  return (
    <dialog
      ref={hoja}
      className="relato color"
      data-mundo={mundo}
      aria-label="Video: cómo trabajamos"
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
          src={recurso("/media/proceso.mp4")}
          poster={recurso("/media/proceso.webp")}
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
          <track kind="captions" src={recurso("/media/proceso.vtt")} srcLang="es" label="Español" />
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
        {termino && !falla && (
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
            <Boton aspecto="suave" className="ancho" antes={<Repetir />} onClick={() => saltar(0)}>
              Ver de nuevo
            </Boton>
          </div>
        )}
      </div>
    </dialog>
  );
}
