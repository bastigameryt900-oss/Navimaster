"use client";

import { lazy, Suspense, useState } from "react";
import { useMenosMovimiento } from "@/lib/almacen";
import { useCatalogo } from "@/lib/contexto";
import { lista } from "@/lib/formato";
import { Enlace, useIr } from "@/lib/nav";
import { conPrecios, LISTA_PAISES } from "@/lib/paises";
import type { PaisId } from "@/lib/tipos";
import { useEscena3D } from "./3d/usar";
import { Bandera } from "./Bandera";
import { recordarPais } from "./SelectorPais";

const EscenaMapa = lazy(() => import("./3d/EscenaMapa"));

/** Elegir país tocando el mapa. La lista de al lado hace lo mismo sin 3D. */
export function MapaPaises() {
  const { pais } = useCatalogo();
  const { ir } = useIr();
  const quieto = useMenosMovimiento();
  const [sobre, setSobre] = useState<PaisId | null>(null);
  const { activa, lista: lista3d, oscuro, alFallar, alListo } = useEscena3D();
  const elegir = (id: PaisId) => {
    recordarPais(id);
    ir(`/${id}`);
  };
  return (
    <section className="envoltura py-14 lg:py-20" aria-labelledby="t-paises">
      <div className={`grid items-center gap-6 ${activa ? "lg:grid-cols-[1.150fr_1fr]" : ""}`}>
        {activa && (
          <div className="relative -mx-4 h-[380px] md:mx-0 lg:order-none lg:h-[560px]">
            <Suspense fallback={null}>
              <EscenaMapa className={`absolute inset-0 transition-opacity duration-700 ${lista3d ? "" : "opacity-0"}`} actual={pais.id} sobre={sobre} oscuro={oscuro} quieto={quieto} alElegir={elegir} alPasar={setSobre} alFallar={alFallar} alListo={alListo} />
            </Suspense>
          </div>
        )}
        <div>
          <h2 id="t-paises" className="titulo">También en otros países</h2>
          <p className="mt-3 max-w-[52ch] text-texto-2">Cada país con sus supermercados, sus productos y su moneda.</p>
          <ul className="mt-5 grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
            {LISTA_PAISES.map((p) => (
              <li key={p.id}>
                <Enlace
                  a={`/${p.id}`}
                  aria-current={p.id === pais.id ? "true" : undefined}
                  onClick={() => recordarPais(p.id)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setSobre(p.id)}
                  onPointerLeave={() => setSobre(null)}
                  className={`-mx-2 flex items-center gap-4 rounded-lg px-2 py-2.5 transition-colors ${sobre === p.id ? "bg-pared" : ""}`}
                >
                  <Bandera pais={p.id} ancho={36} />
                  <span className="min-w-0">
                    <b className="block font-extrabold leading-tight">{p.nombre}{p.id === pais.id && <span className="font-semibold text-texto-2"> (estás aquí)</span>}</b>
                    <span className="block truncate text-sm text-texto-2">{lista(conPrecios(p).map((t) => t.nombre))}</span>
                  </span>
                </Enlace>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
