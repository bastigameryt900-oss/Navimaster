"use client";

import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type SVGProps } from "react";
import { mundo, servicioPorId } from "@/lib/catalogo";
import { useCotizacion } from "@/lib/cotizacion";
import { cambiarLuz, useArriba, useLuz } from "@/lib/luz";
import { enRueda } from "@/lib/logo";
import { marca } from "@/lib/marca";
import { haciaApp } from "@/lib/nativo";
import { PESTANAS, mundoDe, type Pantalla } from "@/lib/rutas";
import { enlaceWhatsApp } from "@/lib/whatsapp";
import { Enlace, useDestino, useNavegacion } from "./Navegacion";
import { Atras, Etiqueta, Globo, Inicial, Luz, Marca, Ventana, WhatsApp } from "./ui/Iconos";

const DATOS: Record<(typeof PESTANAS)[number], { nombre: string; Icono: ComponentType<SVGProps<SVGSVGElement>> }> = {
  inicio: { nombre: "Inicio", Icono: Inicial },
  servicios: { nombre: "Servicios", Icono: Etiqueta },
  proyectos: { nombre: "Proyectos", Icono: Ventana },
  cotizar: { nombre: "Cotizar", Icono: Globo },
};

/** Una ficha abierta pertenece a Servicios; un texto legal, a la pestaña desde la que se abrió. */
const pestanaDe = (p: Pantalla) => (p === "servicio" ? "servicios" : p === "legal" ? undefined : p);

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
  const suya = pestanaDe(useDestino().pantalla);
  const { unidades } = useCotizacion();
  const [ola, setOla] = useState(() => {
    const i = suya ? PESTANAS.indexOf(suya) : 0;
    return { i, desde: i, vez: -1 };
  });
  const i = suya ? PESTANAS.indexOf(suya) : ola.i;
  if (ola.i !== i) setOla({ i, desde: ola.i, vez: ola.vez + 1 });

  return (
    <nav className="pestanas" aria-label="Secciones" data-ola={ola.vez < 0 ? undefined : ola.vez % 2}>
      {PESTANAS.map((p, n) => {
        const { nombre, Icono } = DATOS[p];
        return (
          <Enlace
            key={p}
            a={{ pantalla: p }}
            className="pestana gajo ola"
            data-mundo={mundoDe({ pantalla: p })}
            style={{ ...enRueda((n - 1.5) * 6), "--lejos": Math.abs(n - ola.desde) } as CSSProperties}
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
  const { ruta, volver } = useNavegacion();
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
          {ruta.pantalla === "legal" && (
            <button type="button" className="cabecera-volver gajo ola" onClick={volver}>
              <span>
                <Atras /> Volver
              </span>
            </button>
          )}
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
