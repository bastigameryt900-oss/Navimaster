"use client";

/**
 * Reemplazo de src/lib/nav.tsx para la versión de una sola página: misma forma, pero navega con el #nombre.
 * La dirección interna ("/cl/buscar?q=leche") viaja en el historial; hacia afuera solo se ve "#cl-buscar".
 */
import { addTransitionType, createContext, startTransition, use, type ComponentProps } from "react";
import { esPais } from "@/lib/paises";

export type Rumbo = "va-adelante" | "va-atras";
export type Lugar = { a: string; n: number };

export const EN_VIVO = false;
export const ContextoLugar = createContext<Lugar>({ a: "/cl", n: 0 });

export const partir = (a: string) => {
  const [ruta, busqueda = ""] = a.split("?");
  const [, pais = "", vista = "", id = ""] = ruta.split("/");
  return { ruta, pais, vista, id, busqueda };
};
const aNombre = (a: string) => {
  const { pais, vista, id } = partir(a);
  return vista === "producto" ? `${pais}-p-${id}` : vista ? `${pais}-${vista}` : pais;
};
/** `null` si el nombre no es de una página de la app, como el salto al contenido. */
export function desdeNombre(nombre: string): string | null {
  const m = /^#?([a-z]{2})(?:-(buscar|canasta|supermercados)|-p-([a-z0-9-]+))?$/.exec(nombre);
  if (!m || !esPais(m[1])) return null;
  return m[3] ? `/${m[1]}/producto/${m[3]}` : m[2] ? `/${m[1]}/${m[2]}` : `/${m[1]}`;
}

let actual: Lugar = { a: "/cl", n: 0 };
let poner: (x: Lugar) => void = () => {};
/** Hasta dónde se había bajado en cada página del historial. */
const alturas = new Map<number, number>();
export const alturaDe = (n: number) => alturas.get(n) ?? 0;

function anotar(como: "pushState" | "replaceState", x: Lugar) {
  const antes = location.hash;
  try {
    history[como](x, "", `#${aNombre(x.a)}`);
    // Cambiar el historial a mano no avisa, y la página que muestra este marco copia el nombre en su dirección.
    if (location.hash !== antes) window.dispatchEvent(new HashChangeEvent("hashchange"));
  } catch {
    // Sin historial: se navega igual, solo que "atrás" no funciona.
  }
}
function mover(x: Lugar, rumbo?: Rumbo) {
  alturas.set(actual.n, scrollY);
  actual = x;
  startTransition(() => {
    if (rumbo) addTransitionType(rumbo);
    poner(x);
  });
}
const ir = (a: string, rumbo?: Rumbo) => {
  if (a === actual.a) return scrollTo({ top: 0, behavior: "smooth" });
  const x = { a, n: actual.n + 1 };
  alturas.delete(x.n);
  mover(x, rumbo);
  anotar("pushState", x);
};
const reemplazar = (a: string) => {
  actual = { a, n: actual.n };
  anotar("replaceState", actual);
  poner(actual);
};

/** Conecta el historial con el estado de la app. Se llama una vez, desde la raíz. */
export function conectar(alCambiar: (x: Lugar) => void) {
  poner = alCambiar;
  const alVolver = (e: PopStateEvent) => {
    const x = (e.state as Lugar | null)?.a ? (e.state as Lugar) : null;
    const a = x?.a ?? desdeNombre(location.hash);
    if (!a || (!x && aNombre(a) === aNombre(actual.a))) return;
    mover(x ?? { a, n: actual.n + 1 });
  };
  window.addEventListener("popstate", alVolver);
  return () => window.removeEventListener("popstate", alVolver);
}
export function empezarEn(a: string): Lugar {
  actual = { a, n: 0 };
  try {
    history.scrollRestoration = "manual";
    history.replaceState(actual, "");
  } catch {
    // Ver `anotar`.
  }
  return actual;
}
export const dondeEstoy = () => actual.a;

type Props = Omit<ComponentProps<"a">, "href"> & { a: string; rumbo?: Rumbo; replace?: boolean; scroll?: boolean };

export function Enlace({ a, rumbo, replace, scroll, onClick, ...resto }: Props) {
  return (
    <a
      href={`#${aNombre(a)}`}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        e.preventDefault();
        if (!replace) return ir(a, rumbo);
        reemplazar(a);
        if (scroll !== false) scrollTo(0, 0);
      }}
      {...resto}
    />
  );
}

export const useIr = () => ({ ir, reemplazar });
export const useRuta = () => partir(use(ContextoLugar).a).ruta;
export const useParametro = (nombre: string) => new URLSearchParams(partir(use(ContextoLugar).a).busqueda).get(nombre) ?? "";
