"use client";

import { ViewTransition, type PointerEvent } from "react";
import { ahorro, ganadoras, maximo, minimo } from "@/lib/calculos";
import { useCatalogo } from "@/lib/contexto";
import { lista, precio, sinCortar } from "@/lib/formato";
import { Enlace } from "@/lib/nav";
import { tienda } from "@/lib/paises";
import type { Producto } from "@/lib/tipos";
import { BotonSumar } from "./BotonSumar";
import { Foto } from "./Foto";
import { Precio } from "./Precio";

function inclinar(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const r = e.currentTarget.getBoundingClientRect();
  const s = e.currentTarget.style;
  s.setProperty("--gy", String(((e.clientX - r.left) / r.width - 0.5) * 34));
  s.setProperty("--gx", String((0.5 - (e.clientY - r.top) / r.height) * 12));
  s.setProperty("--gs", "1.07");
}
function soltar(e: PointerEvent<HTMLElement>) {
  for (const v of ["--gx", "--gy", "--gs"]) e.currentTarget.style.removeProperty(v);
}

/** Producto parado en la repisa, con su fleje colgando del canto. `vuela`: la foto viaja a la página del producto. */
export function TarjetaProducto({ p, vuela = true, prioridad = false }: { p: Producto; vuela?: boolean; prioridad?: boolean }) {
  const { pais } = useCatalogo();
  const ganan = ganadoras(p.precios).map((t) => tienda(t).nombre);
  const dif = ahorro(p);
  const foto = <Foto pais={pais.id} p={p} prioridad={prioridad} />;
  return (
    <article data-tarjeta className="group relative flex flex-col" onPointerMove={inclinar} onPointerLeave={soltar}>
      <div className="nicho">
        <span className="huella" />
        <div className="llega absolute inset-x-3 bottom-0 top-[22px] z-1">
          {vuela ? <ViewTransition name={`foto-${p.id}`} share="vuela" default="none">{foto}</ViewTransition> : foto}
        </div>
      </div>
      <div className="canto" />
      <div className="relative z-2 -mt-[5px] px-1.5 sm:px-2.5">
        <div className="fleje flex min-h-[70px] items-center justify-between gap-1 pr-[52px]">
          <div className="min-w-0">
            <Precio pais={pais} valor={minimo(p).p} className={minimo(p).p >= 100_000 ? "text-[1.95rem]" : "text-[2.35rem] sm:text-[2.6rem]"} />
            <p className="mt-[5px] truncate text-[0.8rem] font-semibold leading-tight [font-stretch:88%]">{ganan.length === p.precios.length ? "Igual en todas" : lista(ganan)}</p>
          </div>
        </div>
        <BotonSumar p={p} className="absolute right-3 top-1/2 z-3 -mt-[22px] sm:right-4" />
      </div>
      <div className="px-2.5 pt-2.5 sm:px-3.5">
        <h3 className="line-clamp-2 text-[0.94rem] font-semibold leading-[1.25]">
          <Enlace a={`/${pais.id}/producto/${p.id}`} rumbo="va-adelante" className="after:absolute after:inset-0 after:z-2 after:content-['']">{sinCortar(p.nombre)}</Enlace>
        </h3>
        {dif > 0 && (
          <p className="mt-1 text-[0.83rem] leading-tight text-texto-2">
            <b className="font-bold text-acento">+{precio(pais, dif)}</b> en {tienda(maximo(p).t).nombre}
          </p>
        )}
      </div>
    </article>
  );
}
