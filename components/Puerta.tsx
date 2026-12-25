/* eslint-disable @next/next/no-img-element -- La web se exporta estática: no hay servidor que optimice imágenes. */
"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { prepararLienzo, type Encaje } from "@/lib/escena/lienzo";
import { ASPECTO_PUERTA, RADIO_SOL, proyectarSol } from "@/lib/escena/sombreador";
import { ALTURA, alturaDelSol, amanecer, arrastrarSol, cambiarLuz, claridad, seguirSol, soltarSol, useLuz } from "@/lib/luz";
import { sinMovimiento } from "@/lib/movimiento";
import { vibrar } from "@/lib/nativo";
import { recurso } from "@/lib/recursos";

/**
 * Dónde cae la escena dentro de la portada. La A ocupa del 14 % al 70 % del alto
 * de la escena: se agranda hasta llenar el hueco que dejan el titular y los botones.
 */
function encajar(zona: HTMLElement, hueco: HTMLElement): Encaje {
  const h = Math.min(hueco.offsetHeight / 0.56, (hueco.offsetWidth * 1.14) / ASPECTO_PUERTA, 940);
  const w = h * ASPECTO_PUERTA;
  return {
    x: hueco.offsetLeft + (hueco.offsetWidth - w) / 2,
    y: hueco.offsetTop + hueco.offsetHeight - h * 0.7,
    w,
    h,
    // Si es más estrecha que la portada, los lados se funden con el fondo.
    lados: w < zona.clientWidth ? 1 : 0,
  };
}

/** Menos de 11 cuadros por segundo: así de lento, dibujar la escena le quita a la app el tiempo de responder. */
const CUADRO_LENTO = 90;
const TANDA = 20;

/**
 * La puerta del logo con el sol dentro. El sol es un botón que se arrastra:
 * al bajarlo anochece en toda la app y al subirlo vuelve el día.
 */
export function Puerta({ activa, hueco }: { activa: boolean; hueco: RefObject<HTMLDivElement | null> }) {
  const caja = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const asa = useRef<HTMLButtonElement>(null);
  const encaje = useRef<Encaje | null>(null);
  const latido = useRef(0);
  const repintar = useRef(() => {});
  const [modo, setModo] = useState<"espera" | "vivo" | "fijo">("espera");
  const luz = useLuz();

  // El asa invisible va siempre encima del sol.
  useEffect(() => {
    const zona = caja.current!;
    const libre = hueco.current!;
    const poner = (z: number) => {
      const d = encaje.current;
      if (!d) return;
      const s = proyectarSol(z);
      asa.current!.style.transform = `translate(${d.x + s.x * d.w}px, ${d.y + s.y * d.h}px) translate(-50%, -50%)`;
    };
    const medir = () => {
      if (!zona.clientWidth) return; // Oculta: la portada no es la pantalla actual.
      const d = (encaje.current = encajar(zona, libre));
      const lado = Math.max(96, proyectarSol(0.3).metro * d.w * RADIO_SOL * 2 + 28);
      Object.assign(asa.current!.style, { width: `${lado}px`, height: `${lado}px` });
      zona.style.setProperty("--x", `${d.x}px`);
      zona.style.setProperty("--y", `${d.y}px`);
      zona.style.setProperty("--w", `${d.w}px`);
      zona.style.setProperty("--corte", `${zona.clientHeight - d.y}px`);
      poner(alturaDelSol());
      repintar.current();
    };
    medir();
    const o = new ResizeObserver(medir);
    o.observe(zona);
    o.observe(libre);
    const dejar = seguirSol(poner);
    return () => {
      o.disconnect();
      dejar();
    };
  }, [hueco]);

  useEffect(() => {
    if (!activa) return;
    const el = lienzo.current!;
    const quieto = sinMovimiento();
    let cancelado = false;
    let cuadro = 0;
    let par = false;
    let sol = alturaDelSol();
    let aLaVista = true;
    let estrenado = false;
    const ritmo = { antes: 0, cuadros: 0, ms: 0, lentas: 0 };
    let pintar: ReturnType<typeof prepararLienzo>;

    const rendirse = () => {
      pintar = undefined;
      if (cancelado) return;
      setModo("fijo");
      amanecer();
    };
    // Pase lo que pase con el dibujo, la app no se queda esperando a oscuras.
    const plazo = setTimeout(amanecer, 1600);

    /** Un teléfono que no da para moverla dos tandas seguidas se queda con la imagen fija. */
    const vaLento = (ahora: number) => {
      // Una pausa suelta (un aviso del sistema, cargar algo) no cuenta como lentitud.
      if (ritmo.antes) {
        ritmo.ms += Math.min(400, ahora - ritmo.antes);
        ritmo.cuadros++;
      }
      ritmo.antes = ahora;
      if (ritmo.cuadros < TANDA) return false;
      ritmo.lentas = ritmo.ms > TANDA * CUADRO_LENTO ? ritmo.lentas + 1 : 0;
      ritmo.cuadros = ritmo.ms = 0;
      return ritmo.lentas > 1;
    };

    const paso = (ahora: number) => {
      cuadro = 0;
      if (cancelado || !pintar || !encaje.current || !aLaVista || document.hidden) {
        ritmo.antes = 0;
        return;
      }
      if (!quieto && vaLento(ahora)) return rendirse();
      const deDia = Math.abs(sol - ALTURA.dia) < 0.05;
      const reposo = deDia || Math.abs(sol - ALTURA.noche) < 0.05;
      latido.current = latido.current > 0.004 ? latido.current * 0.93 : 0;
      // En reposo flota despacio, a la mitad de cuadros para no gastar batería.
      par = !par;
      if (!reposo || latido.current || quieto || par) {
        const onda = quieto || !reposo ? 0 : Math.sin(ahora / 1300);
        if (!pintar(Math.min(ALTURA.tope, sol + (deDia ? onda * 0.018 : 0)), claridad(sol), latido.current + (deDia ? 0 : onda * 0.09), encaje.current))
          return rendirse();
        if (!estrenado) {
          estrenado = true;
          setModo("vivo");
          amanecer();
        }
      }
      if (!quieto) cuadro = requestAnimationFrame(paso);
    };
    const pedir = () => {
      if (!cuadro && !cancelado) cuadro = requestAnimationFrame(paso);
    };
    repintar.current = pedir;

    const lamina = new Image();
    lamina.crossOrigin = "anonymous"; // WebGL no acepta imágenes de otro origen sin este permiso.
    lamina.src = recurso("/media/puerta.webp");
    lamina
      .decode()
      .then(() => {
        if (cancelado) return;
        pintar = prepararLienzo(el, lamina);
        if (!pintar) return rendirse();
        pedir();
      })
      .catch(rendirse);

    const dejar = seguirSol((z) => {
      sol = z;
      pedir();
    });
    const vista = new IntersectionObserver(([e]) => {
      aLaVista = e.isIntersecting;
      if (aLaVista) pedir();
    });
    vista.observe(el);
    el.addEventListener("webglcontextlost", rendirse);
    document.addEventListener("visibilitychange", pedir);
    return () => {
      cancelado = true;
      clearTimeout(plazo);
      cancelAnimationFrame(cuadro);
      repintar.current = () => {};
      dejar();
      vista.disconnect();
      el.removeEventListener("webglcontextlost", rendirse);
      document.removeEventListener("visibilitychange", pedir);
    };
  }, [activa]);

  const gesto = useRef<{ y: number; z: number; ultimo: number; cuando: number; v: number; movido: boolean } | null>(null);
  const pixelesPorMetro = () => proyectarSol(0.3).metro * (encaje.current?.w ?? 400);

  return (
    <div ref={caja} className="puerta" data-modo={modo}>
      {modo === "fijo" && (
        <span className="puerta-fija">
          <img src={recurso("/media/puerta-dia.webp")} alt="" />
          <img src={recurso("/media/puerta-noche.webp")} alt="" />
        </span>
      )}
      <canvas ref={lienzo} aria-hidden="true" />
      <button
        ref={asa}
        type="button"
        role="switch"
        aria-checked={luz === "dia"}
        aria-label="Luz de día"
        className="puerta-sol"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          gesto.current = { y: e.clientY, z: alturaDelSol(), ultimo: e.clientY, cuando: e.timeStamp, v: 0, movido: false };
          latido.current = 1;
          repintar.current();
        }}
        onPointerMove={(e) => {
          const g = gesto.current;
          if (!g || (!g.movido && Math.abs(e.clientY - g.y) < 6)) return;
          g.movido = true;
          const m = pixelesPorMetro();
          const dt = Math.max(1, e.timeStamp - g.cuando) / 1000;
          g.v = 0.6 * g.v + (0.4 * (g.ultimo - e.clientY)) / m / dt;
          g.ultimo = e.clientY;
          g.cuando = e.timeStamp;
          arrastrarSol(g.z - (e.clientY - g.y) / m);
        }}
        onPointerUp={() => {
          const g = gesto.current;
          if (!g?.movido) return; // Fue un toque: lo resuelve onClick.
          soltarSol(g.v);
          vibrar("medio");
        }}
        onPointerCancel={() => {
          if (gesto.current?.movido) soltarSol(0);
          gesto.current = null;
        }}
        onClick={() => {
          const arrastrado = gesto.current?.movido;
          gesto.current = null;
          if (!arrastrado) cambiarLuz(luz === "dia" ? "noche" : "dia");
        }}
      />
      <span className="puerta-pista" aria-hidden="true">
        Arrastra el sol
      </span>
    </div>
  );
}
