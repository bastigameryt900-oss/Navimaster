/* eslint-disable @next/next/no-img-element -- La web se exporta estática: no hay servidor que optimice imágenes. */
"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { apuntar, gajosQuietos, prepararAnillo, type Encaje } from "@/lib/escena/anillo";
import { N } from "@/lib/escena/figuras";
import { seguirLuz } from "@/lib/luz";
import { sinMovimiento } from "@/lib/movimiento";
import { vibrar } from "@/lib/nativo";
import { recurso } from "@/lib/recursos";
import { Girar } from "./ui/Iconos";

const TAU = Math.PI * 2;
const PASO = TAU / N;
/** A qué altura mira la cámara en reposo y desde dónde llega al abrir la app. */
const ALTURA = { reposo: 0.62, inicio: 1.5 };
/** Vueltas por segundo en reposo, y lo que tarda la ola en pasar de un gajo al siguiente. */
const DERIVA = 0.13;
const TURNO = 0.045;
/** Menos de 11 cuadros por segundo: así de lento, dibujar el anillo le quita a la app el tiempo de responder. */
const CUADRO_LENTO = 90;
const TANDA = 20;

/** Rebote que se apaga: sale de 0, se pasa un poco y se queda en 1. */
const muelle = (t: number, w = 11, z = 0.5) => (t <= 0 ? 0 : 1 - Math.exp(-z * w * t) * Math.cos(w * Math.sqrt(1 - z * z) * t));
const suave = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
/** Caída con tres botes desde la altura `h`. */
function botes(t: number, h: number) {
  const g = 14;
  let v = 0;
  let cae = Math.sqrt((2 * h) / g);
  if (t < cae) return h - (g * t * t) / 2;
  v = g * cae;
  t -= cae;
  for (let i = 0; i < 3; i++) {
    v *= 0.52;
    cae = (2 * v) / g;
    if (t < cae) return v * t - (g * t * t) / 2;
    t -= cae;
  }
  return 0;
}

/** El anillo llena el hueco que le deja el texto; en pantallas anchas, su media pantalla. */
function encajar(zona: HTMLElement, hueco: HTMLElement): Encaje {
  const [w, h] = [hueco.offsetWidth, hueco.offsetHeight];
  const ancho = Math.min(w * 1.04, h / 0.79, 820);
  return { x: hueco.offsetLeft + w / 2, y: hueco.offsetTop + h - ancho * 0.355, ancho: Math.min(ancho, zona.clientWidth * 1.1) };
}

/**
 * El anillo de gajos alrededor de la A. Se gira con el dedo, sigue girando con el
 * impulso y, al tocarlo, la ola lo recorre desde el gajo tocado. De noche se enciende.
 */
export function Anillo({ activa, hueco }: { activa: boolean; hueco: RefObject<HTMLDivElement | null> }) {
  const caja = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const encaje = useRef<Encaje | null>(null);
  /** El giro, su velocidad y las olas en marcha: [ángulo del que salen, cuándo, fuerza]. */
  const estado = useRef({ giro: 0.1, v: 0, agarrado: false, olas: [] as [number, number, number][], altura: ALTURA.reposo, nacio: 0 });
  const repintar = useRef(() => {});
  const [modo, setModo] = useState<"espera" | "vivo" | "fijo">("espera");

  // Dónde queda, también para la zona que se toca y la imagen fija.
  useEffect(() => {
    const zona = caja.current!;
    const libre = hueco.current!;
    const medir = () => {
      if (!zona.clientWidth) return; // Oculta: la portada no es la pantalla actual.
      const d = (encaje.current = encajar(zona, libre));
      zona.style.setProperty("--x", `${d.x}px`);
      zona.style.setProperty("--y", `${d.y}px`);
      zona.style.setProperty("--w", `${d.ancho}px`);
      repintar.current();
    };
    medir();
    const o = new ResizeObserver(medir);
    o.observe(zona);
    o.observe(libre);
    return () => o.disconnect();
  }, [hueco]);

  useEffect(() => {
    if (!activa) return;
    const el = lienzo.current!;
    const quieto = sinMovimiento();
    const e = estado.current;
    const gajos = gajosQuietos();
    let cancelado = false;
    let cuadro = 0;
    let par = false;
    let dia = 1;
    let aLaVista = true;
    let antes = 0;
    let propia = 0;
    let vivo = false;
    const ritmo = { cuadros: 0, ms: 0, lentas: 0 };
    let pintar: ReturnType<typeof prepararAnillo>;

    const rendirse = () => {
      pintar = undefined;
      if (!cancelado) setModo("fijo");
    };

    /** Un teléfono que no da para moverlo dos tandas seguidas se queda con la imagen fija. */
    const vaLento = (ms: number) => {
      ritmo.ms += Math.min(400, ms); // Una pausa suelta (un aviso del sistema, cargar algo) no cuenta como lentitud.
      if (++ritmo.cuadros < TANDA) return false;
      ritmo.lentas = ritmo.ms > TANDA * CUADRO_LENTO ? ritmo.lentas + 1 : 0;
      ritmo.cuadros = ritmo.ms = 0;
      return ritmo.lentas > 1;
    };

    const paso = (ahora: number) => {
      cuadro = 0;
      if (cancelado || !pintar || !encaje.current || !aLaVista || document.hidden) {
        antes = 0;
        return;
      }
      const ms = antes ? ahora - antes : 16;
      if (!quieto && antes && vaLento(ms)) return rendirse();
      antes = ahora;
      const dt = Math.min(0.05, ms / 1000);
      e.nacio ||= ahora;
      const t = quieto ? 99 : (ahora - e.nacio) / 1000;

      if (!e.agarrado && !quieto) {
        e.v += (DERIVA - e.v) * (1 - Math.exp(-dt * 1.5));
        e.giro += e.v * dt;
      }
      // Cada tanto, el público se anima solo.
      if (t > 3 && ahora - propia > 7600 && !e.agarrado && !quieto) {
        propia = ahora;
        e.olas.push([Math.random() * TAU, ahora, 0.62]);
      }
      e.olas = e.olas.filter(([, cuando]) => ahora - cuando < 1600);

      // Al bajar por la página, la cámara sube hasta mirar el anillo desde arriba.
      const baja = quieto ? 0 : Math.min(1, scrollY / 620);
      const llega = ALTURA.inicio + (ALTURA.reposo - ALTURA.inicio) * suave(t / 1.5);
      e.altura = llega + (1.48 - llega) * baja * baja * (3 - 2 * baja);

      for (let i = 0; i < N; i++) {
        const angulo = i * PASO + e.giro;
        let sube = 0;
        for (const [desde, cuando, fuerza] of e.olas) {
          const lejos = Math.abs(((angulo - desde) % TAU + TAU * 1.5) % TAU - Math.PI) / PASO;
          const u = (ahora - cuando) / 1000 - lejos * TURNO;
          if (u > 0 && u < 0.62) sube += Math.sin((u / 0.62) * Math.PI) ** 2 * fuerza * (1 - lejos / 40);
        }
        const nace = muelle(t - 0.1 - Math.abs(((i + N / 2) % N) - N / 2) * 0.042, 12, 0.56);
        gajos[i * 4] = sube * 0.85;
        gajos[i * 4 + 1] = (1 - Math.min(1, nace)) * -0.5;
        gajos[i * 4 + 2] = sube * 0.2;
        gajos[i * 4 + 3] = nace;
      }
      const agitado = e.agarrado || e.olas.length > 0 || t < 3 || Math.abs(e.v - DERIVA) > 0.05 || (dia > 0 && dia < 1);
      par = !par;
      if (agitado || par || quieto) {
        const m = { giro: e.giro, gajos, a: muelle(t - 0.55, 9, 0.46), bola: botes(t - 0.85, 2.6), dia, altura: e.altura };
        if (!pintar(m, encaje.current)) return rendirse();
        if (!vivo) {
          vivo = true;
          setModo("vivo");
        }
      }
      if (!quieto) cuadro = requestAnimationFrame(paso);
    };
    const pedir = () => {
      if (!cuadro && !cancelado) cuadro = requestAnimationFrame(paso);
    };
    repintar.current = pedir;

    // El primer cuadro compila los sombreadores: va después de que se vea el titular.
    const inicio = setTimeout(() => {
      try {
        pintar = prepararAnillo(el);
      } catch {}
      if (pintar) pedir();
      else rendirse();
    }, 60);

    const dejar = seguirLuz((d) => {
      dia = d;
      pedir();
    });
    const vista = new IntersectionObserver(([x]) => {
      aLaVista = x.isIntersecting;
      if (aLaVista) pedir();
    });
    vista.observe(el);
    el.addEventListener("webglcontextlost", rendirse);
    document.addEventListener("visibilitychange", pedir);
    return () => {
      cancelado = true;
      clearTimeout(inicio);
      cancelAnimationFrame(cuadro);
      repintar.current = () => {};
      dejar();
      vista.disconnect();
      el.removeEventListener("webglcontextlost", rendirse);
      document.removeEventListener("visibilitychange", pedir);
    };
  }, [activa]);

  const gesto = useRef<{ x: number; y: number; giro: number; ultimo: number; cuando: number; movido: boolean; tic: number } | null>(null);

  /** La ola sale de un ángulo de la escena; el 0 es el gajo más cercano. */
  const lanzar = (desde: number) => {
    estado.current.olas.push([desde, performance.now(), 1]);
    caja.current!.dataset.girado = "";
    vibrar("medio");
    repintar.current();
  };
  const soltar = () => {
    estado.current.agarrado = false;
    gesto.current = null;
  };

  return (
    <div ref={caja} className="anillo" data-modo={modo}>
      {modo === "fijo" && (
        <span className="anillo-fijo">
          <img src={recurso("/media/anillo-dia.webp")} alt="" />
          <img src={recurso("/media/anillo-noche.webp")} alt="" />
        </span>
      )}
      <canvas ref={lienzo} aria-hidden="true" />
      <button
        type="button"
        className="anillo-asa"
        data-quieto=""
        aria-label="Girar el anillo y hacer la ola"
        onPointerDown={(ev) => {
          if (ev.button !== 0) return;
          const e = estado.current;
          gesto.current = { x: ev.clientX, y: ev.clientY, giro: e.giro, ultimo: ev.clientX, cuando: ev.timeStamp, movido: false, tic: Math.round(e.giro / PASO) };
        }}
        onPointerMove={(ev) => {
          const g = gesto.current;
          const e = estado.current;
          if (!g) return;
          if (!g.movido) {
            if (Math.abs(ev.clientX - g.x) < 6) return;
            g.movido = e.agarrado = true;
            g.x = ev.clientX;
            ev.currentTarget.setPointerCapture(ev.pointerId);
            caja.current!.dataset.girado = "";
          }
          // El gajo de delante va justo debajo del dedo.
          const radio = (encaje.current?.ancho ?? 380) * 0.44;
          const dt = Math.max(1, ev.timeStamp - g.cuando) / 1000;
          e.v = 0.55 * e.v + (0.45 * (ev.clientX - g.ultimo)) / radio / dt;
          g.ultimo = ev.clientX;
          g.cuando = ev.timeStamp;
          e.giro = g.giro + (ev.clientX - g.x) / radio;
          const tic = Math.round(e.giro / PASO);
          if (tic !== g.tic) vibrar("suave");
          g.tic = tic;
          repintar.current();
        }}
        onPointerUp={(ev) => {
          const e = estado.current;
          if (gesto.current?.movido) {
            // Quien se detiene antes de soltar no quería impulso.
            e.v = ev.timeStamp - gesto.current.cuando > 90 ? 0 : Math.max(-9, Math.min(9, e.v));
            // El clic que viene detrás es del mismo arrastre: no es un toque.
            ev.currentTarget.dataset.arrastrado = "";
          }
          soltar();
        }}
        onPointerCancel={soltar}
        onClick={(ev) => {
          const arrastrado = "arrastrado" in ev.currentTarget.dataset;
          delete ev.currentTarget.dataset.arrastrado;
          if (arrastrado || !encaje.current) return;
          if (!ev.detail) return lanzar(0); // Con teclado.
          const r = caja.current!.getBoundingClientRect();
          lanzar(apuntar(ev.clientX - r.left, ev.clientY - r.top, encaje.current, estado.current.altura).angulo);
        }}
      />
      <span className="anillo-pista gajo" aria-hidden="true">
        <Girar /> Gira el anillo
      </span>
    </div>
  );
}
