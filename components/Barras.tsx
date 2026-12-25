"use client";

import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type SVGProps } from "react";
import { mundo, servicioPorId } from "@/lib/catalogo";
import { useCotizacion } from "@/lib/cotizacion";
import { cambiarLuz, useLuz } from "@/lib/luz";
import { marca } from "@/lib/marca";
import { abrirApp } from "@/lib/nativo";
import { PESTANAS, type Pantalla } from "@/lib/rutas";
import { enlaceWhatsApp } from "@/lib/whatsapp";
import { Enlace, useNavegacion } from "./Navegacion";
import { Etiqueta, Globo, Horizonte, Marca, Puerta, Ventana, WhatsApp } from "./ui/Iconos";

const DATOS: Record<(typeof PESTANAS)[number], { nombre: string; Icono: ComponentType<SVGProps<SVGSVGElement>> }> = {
  inicio: { nombre: "Inicio", Icono: Puerta },
  servicios: { nombre: "Servicios", Icono: Etiqueta },
  proyectos: { nombre: "Proyectos", Icono: Ventana },
  cotizar: { nombre: "Cotizar", Icono: Globo },
};

/** Una ficha abierta pertenece a Servicios. */
const pestanaDe = (p: Pantalla) => (p === "servicio" ? "servicios" : p);

function Contador({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span key={n} className="contador" aria-hidden="true">
      {n > 99 ? "99+" : n}
    </span>
  );
}

/**
 * Pestañas del celular. En la activa ha salido el sol: al cambiar se pone tras
 * el borde de la barra y sale en la nueva. La capa del sol repite los iconos en
 * tinta y solo se recorta, así cada trazo cambia de color justo por donde pasa.
 */
export function BarraPestanas() {
  const { ruta } = useNavegacion();
  const { unidades } = useCotizacion();
  const i = PESTANAS.indexOf(pestanaDe(ruta.pantalla));
  const [sol, setSol] = useState({ i, previa: -1, vez: 0 });
  if (sol.i !== i) setSol({ i, previa: sol.i, vez: sol.vez + 1 });

  const interior = (p: (typeof PESTANAS)[number], copia: boolean) => {
    const { nombre, Icono } = DATOS[p];
    return (
      <>
        <span className="pestana-icono" data-cotizar={!copia && p === "cotizar" ? "" : undefined}>
          <Icono />
          {p === "cotizar" && <Contador n={unidades} />}
        </span>
        <span>{nombre}</span>
      </>
    );
  };
  const capa = (n: number, va: "sale" | "pone") => (
    <div key={`${va}-${sol.vez}`} className="pestanas-sol" data-va={va} aria-hidden="true" style={{ "--n": n } as CSSProperties}>
      {PESTANAS.map((p) => (
        <span key={p} className="pestana">
          {interior(p, true)}
        </span>
      ))}
    </div>
  );

  return (
    <nav className="pestanas" aria-label="Secciones">
      {PESTANAS.map((p) => (
        <Enlace
          key={p}
          a={{ pantalla: p }}
          className="pestana"
          aria-current={p === PESTANAS[i] ? "page" : undefined}
          aria-label={p === "cotizar" && unidades ? `Cotizar, ${unidades} en tu cotización` : DATOS[p].nombre}
        >
          {interior(p, false)}
        </Enlace>
      ))}
      {sol.previa >= 0 && capa(sol.previa, "pone")}
      {capa(sol.i, "sale")}
    </nav>
  );
}

/** Cambia de día a noche desde cualquier pantalla; en la portada se ve moverse el sol grande. */
function BotonLuz() {
  const luz = useLuz();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={luz === "dia"}
      aria-label="Luz de día"
      title={luz === "dia" ? "Pasar a noche" : "Pasar a día"}
      className="boton-icono boton-luz"
      onClick={() => cambiarLuz(luz === "dia" ? "noche" : "dia")}
    >
      <Horizonte />
    </button>
  );
}

export function Cabecera() {
  const { ruta } = useNavegacion();
  const { unidades } = useCotizacion();
  const centinela = useRef<HTMLDivElement>(null);
  const [pegada, setPegada] = useState(false);
  const actual = pestanaDe(ruta.pantalla);
  const abierto = ruta.pantalla === "servicio" ? servicioPorId(ruta.id) : undefined;

  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setPegada(!e.isIntersecting));
    o.observe(centinela.current!);
    return () => o.disconnect();
  }, []);

  return (
    <>
      <div ref={centinela} className="centinela" />
      <header className="cabecera" data-pegada={pegada} data-mundo={abierto && mundo(abierto)}>
        <div className="contenido cabecera-fila">
          <Enlace a={{ pantalla: "inicio" }} className="logo" aria-label={`${marca.nombre}, inicio`}>
            <Marca />
            <span aria-hidden="true">
              <b>aurora</b>studios
            </span>
          </Enlace>
          <nav className="cabecera-enlaces" aria-label="Principal">
            {(["servicios", "proyectos"] as const).map((p) => (
              <Enlace key={p} a={{ pantalla: p }} className="cabecera-enlace" aria-current={actual === p ? "page" : undefined}>
                {DATOS[p].nombre}
              </Enlace>
            ))}
          </nav>
          <BotonLuz />
          <a
            href={enlaceWhatsApp()}
            target="_blank"
            rel="noopener"
            aria-label="Escríbenos por WhatsApp"
            title="Escríbenos por WhatsApp"
            className="boton-icono amanece"
            onClick={(e) => (e.preventDefault(), abrirApp(enlaceWhatsApp()))}
          >
            <WhatsApp />
          </a>
          <Enlace a={{ pantalla: "cotizar" }} className="boton boton-tinta amanece cabecera-cotizar" aria-current={actual === "cotizar" ? "page" : undefined} data-cotizar="">
            <span className="boton-texto">
              Cotizar <Contador n={unidades} />
            </span>
          </Enlace>
        </div>
      </header>
    </>
  );
}
