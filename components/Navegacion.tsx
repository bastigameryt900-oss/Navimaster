"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { dondeSeToco, sinMovimiento } from "@/lib/movimiento";
import { alPulsarAtras } from "@/lib/nativo";
import { PESTANAS, RUTAS_EN_ANCLA, aUrl, desdeUrl, mundoDe, type Ruta } from "@/lib/rutas";
import { viajar, type Punto } from "@/lib/telon";

type Opciones = {
  /** Contiene la imagen que crece hasta la ficha. */
  origen?: Element | null;
  /** Ocupa el lugar de la pantalla actual: volver lleva a la anterior. */
  reemplaza?: boolean;
};

type Navegacion = {
  ruta: Ruta;
  /** Cómo apareció la pantalla que se ve: al abrir la app, detrás del telón o de otra forma. */
  llegada?: "abre" | "telon";
  ir: (a: Ruta, opciones?: Opciones) => void;
  volver: () => void;
};

const Contexto = createContext<Navegacion | null>(null);
const Destino = createContext<Ruta>({ pantalla: "inicio" });

export function useNavegacion() {
  const n = useContext(Contexto);
  if (!n) throw new Error("useNavegacion necesita <ProveedorNavegacion>");
  return n;
}
/** Adónde se va, desde el mismo toque: `ruta` cambia cuando la pantalla ya está tapada. */
export const useDestino = () => useContext(Destino);

const ESCENA = "escena-servicio";
const enPantalla = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
};
/** La tarjeta de un servicio que se está viendo. */
const tarjetaDe = (id: string, dentro: ParentNode = document) =>
  [...dentro.querySelectorAll(`[data-escena="${CSS.escape(id)}"]`)].map((e) => e.closest<HTMLElement>(".servicio")).find((t) => t && enPantalla(t));

/** Volver atrás cierra primero lo que esté abierto por encima: el video o las instrucciones para instalar. */
function cerrarVentana() {
  const abierta = document.querySelector<HTMLDialogElement>("dialog[open]");
  abierta?.close();
  return !!abierta;
}

const esPestana = (r: Ruta) => (PESTANAS as readonly string[]).includes(r.pantalla);

/**
 * De la tarjeta de un servicio a su ficha, y de vuelta: una se convierte en la otra
 * (animaciones.css). Comparten nombre solo durante el viaje.
 */
function crecer(de: Ruta, a: Ruta, origen: Element | null | undefined, llegar: () => void) {
  const raiz = document.documentElement;
  const nombrar = (tarjeta?: HTMLElement | null) => {
    if (!tarjeta) return;
    const estilo = getComputedStyle(tarjeta);
    tarjeta.style.viewTransitionName = ESCENA;
    raiz.style.setProperty("--viaje-mundo", estilo.backgroundColor);
    raiz.style.setProperty("--viaje-radio", estilo.getPropertyValue("--r"));
  };
  const saliente = a.pantalla === "servicio" ? tarjetaDe(a.id, origen ?? document) : undefined;
  let entrante: HTMLElement | null | undefined;
  raiz.dataset.viaje = a.pantalla === "servicio" ? "abrir" : "cerrar";
  delete raiz.dataset.llega;
  raiz.style.removeProperty("--viaje-mundo");
  nombrar(saliente);
  const viaje = document.startViewTransition(() => {
    if (saliente) saliente.style.viewTransitionName = "";
    raiz.dataset.llega = "";
    llegar();
    if (a.pantalla !== "servicio" && de.pantalla === "servicio") nombrar((entrante = tarjetaDe(de.id)));
  });
  let interrumpido = false;
  viaje.ready.catch(() => {}); // La interrumpió otra: la pantalla ya está bien.
  viaje.finished
    .catch(() => {})
    .finally(() => {
      if (entrante) entrante.style.viewTransitionName = "";
      if (interrumpido) return;
      delete raiz.dataset.viaje;
      delete raiz.dataset.llega;
    });
  return () => {
    interrumpido = true;
    delete raiz.dataset.viaje;
    delete raiz.dataset.llega;
    viaje.skipTransition();
  };
}

export function ProveedorNavegacion({ inicial, children }: { inicial: Ruta; children: ReactNode }) {
  const [{ ruta, llegada }, setVista] = useState<Pick<Navegacion, "ruta" | "llegada">>({ ruta: inicial, llegada: "abre" });
  const [destino, setDestino] = useState(inicial);
  /** Adónde se va y qué se ve: solo se diferencian mientras dura un viaje. */
  const actual = useRef(inicial);
  const vista = useRef(inicial);
  const alturas = useRef(new Map<string, number>());
  /** Dónde se tocó para salir de cada pantalla anterior. */
  const salidas = useRef<Punto[]>([]);
  const interrumpir = useRef<() => void>(null);

  const cambiar = useCallback(
    (a: Ruta, { arriba, origen, desde, regreso = false, animar = true }: { arriba: boolean; origen?: Element | null; desde?: Punto; regreso?: boolean; animar?: boolean }) => {
      interrumpir.current?.();
      interrumpir.current = null;
      const de = vista.current;
      alturas.current.set(aUrl(de), scrollY);
      actual.current = a;
      const llegar = (llegada?: "telon") => {
        if (actual.current !== a) return; // Se tocó otra cosa a medio camino.
        vista.current = a;
        flushSync(() => {
          setDestino(a);
          setVista({ ruta: a, llegada });
        });
        scrollTo({ top: arriba ? 0 : (alturas.current.get(aUrl(a)) ?? 0), behavior: "instant" });
      };
      if (!animar || sinMovimiento() || document.hidden) return llegar();
      flushSync(() => setDestino(a));
      const ficha = a.pantalla === "servicio" || (de.pantalla === "servicio" && a.pantalla === "servicios");
      interrumpir.current =
        ficha && "startViewTransition" in document
          ? crecer(de, a, origen, llegar)
          : viajar({ desde: desde ?? { x: innerWidth / 2, y: innerHeight }, mundo: mundoDe(regreso ? de : a), regreso, llegar: () => llegar("telon") });
    },
    [],
  );

  const ir = useCallback(
    (a: Ruta, { origen, reemplaza }: Opciones = {}) => {
      if (aUrl(a) === aUrl(actual.current)) return scrollTo({ top: 0, behavior: sinMovimiento() ? "instant" : "smooth" });
      const desde = dondeSeToco();
      // Volver a una pestaña ya visitada la deja donde estaba; lo demás empieza arriba.
      cambiar(a, { arriba: !esPestana(a), origen, desde });
      if (reemplaza) return history.replaceState(null, "", aUrl(a));
      salidas.current.push(desde);
      history.pushState(null, "", aUrl(a));
    },
    [cambiar],
  );

  const volver = useCallback(() => {
    if (salidas.current.length) return history.back();
    const a: Ruta = { pantalla: actual.current.pantalla === "servicio" ? "servicios" : "inicio" };
    cambiar(a, { arriba: true, regreso: true });
    history.replaceState(null, "", aUrl(a));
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
      const desde = salidas.current.pop();
      // Si el gesto del navegador ya animó la vuelta, no se repite.
      cambiar(a, { arriba: false, regreso: true, desde, animar: !(e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition });
    };
    const alCambiarAncla = () => {
      const a = desdeUrl(location);
      if (aUrl(a) !== aUrl(actual.current)) cambiar(a, { arriba: true });
    };
    addEventListener("popstate", alVolver);
    if (RUTAS_EN_ANCLA) addEventListener("hashchange", alCambiarAncla);
    const quitarAtras = alPulsarAtras(() => {
      if (cerrarVentana()) return true;
      if (salidas.current.length) return history.back(), true;
      if (actual.current.pantalla === "inicio") return false;
      cambiar({ pantalla: "inicio" }, { arriba: false, regreso: true });
      history.replaceState(null, "", aUrl({ pantalla: "inicio" }));
      return true;
    });
    return () => {
      removeEventListener("popstate", alVolver);
      removeEventListener("hashchange", alCambiarAncla);
      quitarAtras();
    };
  }, [cambiar]);

  const valor = useMemo(() => ({ ruta, llegada, ir, volver }), [ruta, llegada, ir, volver]);
  return (
    <Contexto value={valor}>
      <Destino value={destino}>{children}</Destino>
    </Contexto>
  );
}

/** Enlace de verdad (se puede abrir en otra pestaña o copiar) que navega sin recargar. */
export function Enlace({
  a,
  children,
  alIr,
  reemplaza,
  ...p
}: { a: Ruta; children: ReactNode; reemplaza?: boolean; alIr?: (e: React.MouseEvent<HTMLAnchorElement>) => Opciones | void } & Omit<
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
        ir(a, { reemplaza, ...alIr?.(e) });
      }}
    >
      {children}
    </a>
  );
}
