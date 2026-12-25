"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { sinMovimiento } from "@/lib/movimiento";
import { alPulsarAtras } from "@/lib/nativo";
import { PESTANAS, RUTAS_EN_ANCLA, aUrl, desdeUrl, type Ruta } from "@/lib/rutas";

type Opciones = {
  /** Contiene la imagen que crece hasta la ficha. */
  origen?: Element | null;
  /** Al llegar, baja hasta el elemento con este id. */
  hasta?: string;
};

type Navegacion = {
  ruta: Ruta;
  ir: (a: Ruta, opciones?: Opciones) => void;
  volver: () => void;
};

const Contexto = createContext<Navegacion | null>(null);

export function useNavegacion() {
  const n = useContext(Contexto);
  if (!n) throw new Error("useNavegacion necesita <ProveedorNavegacion>");
  return n;
}

const ESCENA = "escena-servicio";
const enPantalla = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
};
/** Donde se ve un servicio fuera de su ficha: su tarjeta o, en Cotizar, su miniatura. */
const tarjetaDe = (id: string, dentro: ParentNode = document) =>
  [...dentro.querySelectorAll(`[data-escena="${CSS.escape(id)}"]`)].map((e) => e.closest<HTMLElement>(".servicio, .grupo-foto")).find((t) => t && enPantalla(t));

/** Volver atrás cierra primero lo que esté abierto por encima: el video o las instrucciones para instalar. */
function cerrarVentana() {
  const abierta = document.querySelector<HTMLDialogElement>("dialog[open]");
  abierta?.close();
  return !!abierta;
}

/** Hacia dónde se mueve la pantalla nueva respecto a la anterior. */
function sentido(de: Ruta, a: Ruta) {
  if (a.pantalla === "servicio") return "abrir";
  if (de.pantalla === "servicio") return "cerrar";
  const orden = (r: Ruta) => PESTANAS.indexOf(r.pantalla as (typeof PESTANAS)[number]);
  if (orden(a) === orden(de)) return "misma";
  return orden(a) > orden(de) ? "derecha" : "izquierda";
}

export function ProveedorNavegacion({ inicial, children }: { inicial: Ruta; children: ReactNode }) {
  const [ruta, setRuta] = useState(inicial);
  const actual = useRef(inicial);
  const alturas = useRef(new Map<string, number>());
  const profundidad = useRef(0);
  const enCurso = useRef<ViewTransition>(null);

  /** Cambia de pantalla con View Transitions; donde no existen, el cambio es inmediato. */
  const cambiar = useCallback((a: Ruta, { arriba, origen, animar = true }: { arriba: boolean; origen?: Element | null; animar?: boolean }) => {
    const de = actual.current;
    const tipo = sentido(de, a);
    alturas.current.set(aUrl(de), scrollY);
    const aplicar = () => {
      actual.current = a;
      flushSync(() => setRuta(a));
      scrollTo({ top: arriba ? 0 : (alturas.current.get(aUrl(a)) ?? 0), behavior: "instant" });
    };
    if (!animar || !document.startViewTransition || sinMovimiento() || document.hidden) return aplicar();

    // La tarjeta y la escena de la ficha comparten nombre solo durante el viaje: una se convierte en la otra.
    const raiz = document.documentElement;
    const nombrar = (tarjeta: HTMLElement | null | undefined) => {
      if (!tarjeta) return;
      const estilo = getComputedStyle(tarjeta);
      tarjeta.style.viewTransitionName = ESCENA;
      raiz.style.setProperty("--viaje-mundo", estilo.backgroundColor);
      raiz.style.setProperty("--viaje-radio", estilo.getPropertyValue("--r"));
    };
    const saliente = tipo === "abrir" && a.pantalla === "servicio" ? tarjetaDe(a.id, origen ?? document) : undefined;
    let entrante: HTMLElement | null | undefined;
    raiz.dataset.viaje = tipo;
    delete raiz.dataset.llega;
    raiz.style.removeProperty("--viaje-mundo");
    nombrar(saliente);
    const viaje = document.startViewTransition(() => {
      if (saliente) saliente.style.viewTransitionName = "";
      if (enCurso.current === viaje) raiz.dataset.llega = a.pantalla;
      aplicar();
      if (tipo === "cerrar" && de.pantalla === "servicio") nombrar((entrante = tarjetaDe(de.id)));
    });
    enCurso.current = viaje;
    viaje.ready.catch(() => {}); // Otra navegación la interrumpió: la pantalla ya está bien.
    viaje.finished
      .catch(() => {})
      .finally(() => {
        if (entrante) entrante.style.viewTransitionName = "";
        if (enCurso.current !== viaje) return;
        delete raiz.dataset.viaje;
        delete raiz.dataset.llega;
      });
  }, []);

  const ir = useCallback(
    (a: Ruta, { origen, hasta }: Opciones = {}) => {
      const suave = sinMovimiento() ? "instant" : "smooth";
      const bajar = () => hasta && document.getElementById(hasta)?.scrollIntoView({ behavior: suave, block: "start" });
      if (aUrl(a) === aUrl(actual.current)) {
        if (hasta) bajar();
        else scrollTo({ top: 0, behavior: suave });
        return;
      }
      profundidad.current += 1;
      // Volver a una pestaña ya visitada la deja donde estaba; una ficha empieza arriba.
      cambiar(a, { arriba: a.pantalla === "servicio", origen });
      history.pushState(null, "", aUrl(a));
      if (hasta) setTimeout(bajar, 480);
    },
    [cambiar],
  );

  const volver = useCallback(() => {
    if (profundidad.current > 0) history.back();
    else {
      cambiar({ pantalla: "servicios" }, { arriba: true });
      history.replaceState(null, "", aUrl({ pantalla: "servicios" }));
    }
  }, [cambiar]);

  useEffect(() => {
    history.scrollRestoration = "manual";
    // En la vista previa la pantalla viene en el ancla, y el servidor no la conoce.
    const real = desdeUrl(location);
    if (aUrl(real) !== aUrl(actual.current)) cambiar(real, { arriba: true, animar: false });
    const alVolver = (e: PopStateEvent) => {
      cerrarVentana();
      const a = desdeUrl(location);
      if (aUrl(a) === aUrl(actual.current)) return;
      profundidad.current = Math.max(0, profundidad.current - 1);
      // Si el gesto del navegador ya animó la vuelta, no se repite.
      cambiar(a, { arriba: false, animar: !(e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition });
    };
    const alCambiarAncla = () => {
      const a = desdeUrl(location);
      if (aUrl(a) !== aUrl(actual.current)) cambiar(a, { arriba: true });
    };
    addEventListener("popstate", alVolver);
    if (RUTAS_EN_ANCLA) addEventListener("hashchange", alCambiarAncla);
    const quitarAtras = alPulsarAtras(() => {
      if (cerrarVentana()) return true;
      if (profundidad.current > 0) return history.back(), true;
      if (actual.current.pantalla === "inicio") return false;
      cambiar({ pantalla: "inicio" }, { arriba: false });
      history.replaceState(null, "", aUrl({ pantalla: "inicio" }));
      return true;
    });
    return () => {
      removeEventListener("popstate", alVolver);
      removeEventListener("hashchange", alCambiarAncla);
      quitarAtras();
    };
  }, [cambiar]);

  const valor = useMemo(() => ({ ruta, ir, volver }), [ruta, ir, volver]);
  return <Contexto value={valor}>{children}</Contexto>;
}

/** Enlace de verdad (se puede abrir en otra pestaña o copiar) que navega sin recargar. */
export function Enlace({
  a,
  children,
  alIr,
  ...p
}: { a: Ruta; children: ReactNode; alIr?: (e: React.MouseEvent<HTMLAnchorElement>) => Opciones | void } & Omit<
  React.ComponentProps<"a">,
  "href"
>) {
  const { ir } = useNavegacion();
  return (
    <a
      href={aUrl(a)}
      {...p}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        ir(a, alIr?.(e) ?? {});
      }}
    >
      {children}
    </a>
  );
}
