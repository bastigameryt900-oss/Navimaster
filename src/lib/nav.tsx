"use client";

/**
 * Lo único que la app sabe de la navegación. La versión de una sola página (scripts/artefacto)
 * reemplaza este archivo por otro con la misma forma que navega con el #hash.
 */
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ComponentProps } from "react";

/** Hacia dónde se desliza la página: adentro (ver un producto), afuera (volver) o sin moverse. */
export type Rumbo = "va-adelante" | "va-atras";

type Props = Omit<ComponentProps<typeof Link>, "href" | "transitionTypes"> & { a: string; rumbo?: Rumbo };

export function Enlace({ a, rumbo, ...resto }: Props) {
  return <Link href={a} transitionTypes={rumbo && [rumbo]} {...resto} />;
}

export function useIr() {
  const r = useRouter();
  return {
    ir: (a: string, rumbo?: Rumbo) => r.push(a, { transitionTypes: rumbo && [rumbo] }),
    /** Cambia la dirección sin sumar una página al historial, sin mover el scroll y sin pedirle nada al servidor. */
    reemplazar: (a: string) => window.history.replaceState(null, "", a),
  };
}

export const useRuta = () => usePathname();
export const useParametro = (nombre: string) => useSearchParams().get(nombre) ?? "";

/** Lo que solo existe cuando hay servidor detrás. */
export const EN_VIVO = true;
