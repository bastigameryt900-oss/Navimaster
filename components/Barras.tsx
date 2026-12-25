"use client";

import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type SVGProps } from "react";
import { mundo, servicioPorId } from "@/lib/catalogo";
import { useCotizacion } from "@/lib/cotizacion";
import { cambiarLuz, useArriba, useLuz } from "@/lib/luz";
import { marca } from "@/lib/marca";
import { haciaApp } from "@/lib/nativo";
import type { Mundo } from "@/lib/paleta";
import { PESTANAS, type Pantalla } from "@/lib/rutas";
import { enlaceWhatsApp } from "@/lib/whatsapp";
import { Enlace, useNavegacion } from "./Navegacion";
import { Etiqueta, Globo, Inicial, Luz, Marca, Ventana, WhatsApp } from "./ui/Iconos";

const DATOS: Record<(typeof PESTANAS)[number], { nombre: string; mundo: Mundo; Icono: ComponentType<SVGProps<SVGSVGElement>> }> = {
  inicio: { nombre: "Inicio", mundo: "azul", Icono: Inicial },
  servicios: { nombre: "Servicios", mundo: "rojo", Icono: Etiqueta },
  proyectos: { nombre: "Proyectos", mundo: "verde", Icono: Ventana },
  cotizar: { nombre: "Cotizar", mundo: "amarillo", Icono: Globo },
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
 * Pestañas del celular: cuatro gajos de un anillo enorme que asoma por abajo. El de
 * la pantalla actual está levantado; al cambiar, la ola va del que estaba al nuevo.
 */
export function BarraPestanas() {
  const { ruta } = useNavegacion();
  const { unidades } = useCotizacion();
  const i = PESTANAS.indexOf(pestanaDe(ruta.pantalla));
  const [ola, setOla] = useState({ i, desde: i, vez: -1 });
  if (ola.i !== i) setOla({ i, desde: ola.i, vez: ola.vez + 1 });

  return (
    <nav className="pestanas" aria-label="Secciones" data-ola={ola.vez < 0 ? undefined : ola.vez % 2}>
      {PESTANAS.map((p, n) => {
        const { nombre, mundo, Icono } = DATOS[p];
        return (
          <Enlace
            key={p}
            a={{ pantalla: p }}
            className="pestana gajo ola"
            data-mundo={mundo}
            style={{ "--n": n, "--lejos": Math.abs(n - ola.desde) } as CSSProperties}
            aria-current={n === i ? "page" : undefined}
            aria-label={p === "cotizar" && unidades ? `Cotizar, ${unidades} en tu cotización` : nombre}
          >
            <span className="pestana-icono" data-cotizar={p === "cotizar" ? "" : undefined}>
              <Icono />
              {p === "cotizar" && <Contador n={unidades} />}
            </span>
            <span>{nombre}</span>
          </Enlace>
        );
      })}
    </nav>
  );
}

/** Cambia de día a noche desde cualquier pantalla; en la portada, el anillo se enciende. */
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
      <Luz />
    </button>
  );
}

export function Cabecera() {
  const { ruta } = useNavegacion();
  const { unidades } = useCotizacion();
  const arriba = useArriba();
  const centinela = useRef<HTMLDivElement>(null);
  const [pegada, setPegada] = useState(false);
  const actual = pestanaDe(ruta.pantalla);
  const abierto = ruta.pantalla === "servicio" ? servicioPorId(ruta.id) : undefined;
  // En una ficha la escena solo queda bajo el logo: el resto de la cabecera va sobre la página.
  const color = abierto ? mundo(abierto) : ruta.pantalla === "servicio" ? undefined : arriba;

  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setPegada(!e.isIntersecting));
    o.observe(centinela.current!);
    return () => o.disconnect();
  }, []);

  return (
    <>
      <div ref={centinela} className="centinela" />
      <header className={color && !abierto ? "cabecera color" : "cabecera"} data-pegada={pegada} data-mundo={color} data-ficha={abierto ? "" : undefined}>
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
            {...haciaApp(enlaceWhatsApp())}
            aria-label="Escríbenos por WhatsApp"
            title="Escríbenos por WhatsApp"
            className="boton-icono gajo ola"
          >
            <WhatsApp />
          </a>
          <Enlace a={{ pantalla: "cotizar" }} className="boton gajo ola boton-principal cabecera-cotizar" aria-current={actual === "cotizar" ? "page" : undefined} data-cotizar="">
            <span className="boton-texto">
              Cotizar <Contador n={unidades} />
            </span>
          </Enlace>
        </div>
      </header>
    </>
  );
}
