"use client";

import { useCatalogo } from "@/lib/contexto";
import { lista } from "@/lib/formato";
import { Enlace } from "@/lib/nav";
import { cerrar } from "@/lib/panel";
import { conPrecios, LISTA_PAISES } from "@/lib/paises";
import type { PaisId } from "@/lib/tipos";
import { Bandera } from "./Bandera";
import { Icono } from "./Iconos";

/** Se guarda en una cookie para que la próxima visita abra directo en ese país. */
export const recordarPais = (id: PaisId) => {
  try {
    document.cookie = `pais=${id}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // Dentro de un marco sin permisos no hay cookies: la próxima visita parte en Chile.
  }
};

export function SelectorPais() {
  const { pais } = useCatalogo();
  return (
    <>
      <ul className="-mx-2">
        {LISTA_PAISES.map((p) => (
          <li key={p.id}>
            <Enlace
              a={`/${p.id}`}
              aria-current={p.id === pais.id ? "true" : undefined}
              onClick={() => {
                recordarPais(p.id);
                cerrar();
              }}
              className="flex items-center gap-4 rounded-lg px-2 py-3 hover:bg-pared"
            >
              <Bandera pais={p.id} ancho={40} />
              <span className="min-w-0 flex-1">
                <b className="block text-lg font-extrabold leading-tight [font-stretch:88%]">{p.nombre}</b>
                <span className="block text-sm text-texto-2">{lista(conPrecios(p).map((t) => t.nombre))}</span>
              </span>
              {p.id === pais.id && <Icono nombre="listo" strokeWidth={3} />}
            </Enlace>
          </li>
        ))}
      </ul>
      <p className="mt-3 border-t border-linea pt-3 text-sm text-texto-2">
        <b className="text-texto">México, en preparación.</b> Por ahora solo se puede leer una cadena (Chedraui), y con una sola tienda no hay nada que comparar.
      </p>
    </>
  );
}
