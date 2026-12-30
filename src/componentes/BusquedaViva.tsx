"use client";

import { useState } from "react";
import { useCatalogo } from "@/lib/contexto";
import { porMedida, precio, sinCortar } from "@/lib/formato";
import { EN_VIVO, Enlace } from "@/lib/nav";
import { conPrecios, tienda } from "@/lib/paises";
import type { Hallazgo } from "@/lib/tiendas/juntar";
import type { Producto } from "@/lib/tipos";
import { Icono } from "./Iconos";
import { Justo } from "./Justo";
import { Precio } from "./Precio";

type Estado = { cual: "quieto" | "buscando" | "listo" | "error"; hallazgos: Hallazgo[]; sinRespuesta: string[] };

/** Lo que no está en el catálogo se le puede preguntar directo a las tiendas. */
export function BusquedaViva({ q, hay, vistos }: { q: string; hay: number; vistos: Producto[] }) {
  const { pais } = useCatalogo();
  const [estado, setEstado] = useState<Estado>({ cual: "quieto", hallazgos: [], sinRespuesta: [] });
  const buscar = async () => {
    setEstado({ cual: "buscando", hallazgos: [], sinRespuesta: [] });
    try {
      const r = await fetch(`/api/buscar?${new URLSearchParams({ pais: pais.id, q })}`);
      if (!r.ok) throw new Error(String(r.status));
      const d = (await r.json()) as { hallazgos: Hallazgo[]; sinRespuesta: string[] };
      const yaEstan = new Set(vistos.map((p) => p.ean));
      setEstado({ cual: "listo", hallazgos: d.hallazgos.filter((h) => !h.ean || !yaEstan.has(h.ean)), sinRespuesta: d.sinRespuesta });
    } catch {
      setEstado({ cual: "error", hallazgos: [], sinRespuesta: [] });
    }
  };
  const directos = (
    <ul className="mt-4 flex flex-wrap gap-2">
      {pais.tiendas.map((t) => <li key={t.id}><a href={t.buscar(q)} target="_blank" rel="noopener noreferrer" className="ficha">{t.nombre} <Icono nombre="afuera" tamano={15} /></a></li>)}
    </ul>
  );
  return (
    <section className={hay ? "mt-14" : "py-6"} aria-labelledby="t-viva">
      {estado.cual !== "listo" && (
        <div className="flex flex-col items-start gap-5 rounded-xl bg-pared p-5 sm:flex-row sm:p-7">
          <Justo tamano={76} estado={estado.cual === "buscando" ? "pensando" : "quieto"} contorno />
          <div className="min-w-0 flex-1">
            <h2 id="t-viva" className="text-xl font-extrabold leading-tight [font-stretch:85%]">{hay ? "¿No es lo que buscabas?" : `«${q}» no está en mi lista`}</h2>
            <p className="mt-1.5 max-w-[56ch] text-texto-2">
              {EN_VIVO ? `Puedo preguntar ahora mismo a ${conPrecios(pais).length === 2 ? "los dos supermercados" : `los ${conPrecios(pais).length} supermercados`} de ${pais.nombre} que dejan leer sus precios.` : "Búscalo directo en cada supermercado:"}
              {estado.cual === "error" && <b className="mt-1 block text-acento">No respondieron. Prueba de nuevo en un rato.</b>}
            </p>
            {EN_VIVO ? (
              <button type="button" className="boton mt-4" onClick={buscar} disabled={estado.cual === "buscando"}>
                {estado.cual === "buscando" ? "Preguntando a las tiendas…" : <>Buscar en las tiendas <Icono nombre="derecha" tamano={19} /></>}
              </button>
            ) : directos}
            {!EN_VIVO && !hay && <p className="mt-4"><Enlace a={`/${pais.id}/buscar`} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Ver todos los pasillos</Enlace></p>}
          </div>
        </div>
      )}
      {estado.cual === "listo" && (
        <>
          <h2 id="t-viva" className="titulo">Recién encontrado en las tiendas</h2>
          <p className="mb-5 mt-2 text-texto-2">
            {estado.hallazgos.length ? "Precios de este momento." : "Tampoco apareció. Puedes buscarlo directo en cada sitio:"}
            {estado.sinRespuesta.length > 0 && ` No respondió: ${estado.sinRespuesta.map((t) => tienda(t).nombre).join(", ")}.`}
          </p>
          {estado.hallazgos.length ? <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{estado.hallazgos.map((h) => <Ficha key={h.id} h={h} />)}</ul> : directos}
        </>
      )}
    </section>
  );
}

function Ficha({ h }: { h: Hallazgo }) {
  const { pais } = useCatalogo();
  const menor = h.precios[0].p;
  return (
    <li className="sube flex flex-col rounded-lg bg-panel p-4" style={{ boxShadow: "inset 0 0 0 1.5px var(--linea)" }}>
      <div className="flex gap-4">
        <span className="h-24 w-24 shrink-0 overflow-hidden rounded-md bg-white p-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={h.foto} alt="" width={96} height={96} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-contain" />
        </span>
        <h3 className="line-clamp-4 font-semibold leading-snug">{sinCortar(h.nombre)}</h3>
      </div>
      <ul className="mt-3 divide-y divide-linea border-t border-linea">
        {h.precios.map((x) => (
          <li key={x.t} className="relative flex min-h-12 items-center justify-between gap-3 py-1.5">
            <a href={x.u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-bold after:absolute after:inset-0 after:content-['']">{tienda(x.t).nombre} <Icono nombre="afuera" tamano={14} className="text-texto-2" /></a>
            <span className={`flex text-[1.45rem] ${x.p === menor ? "rounded-[3px] bg-amarillo px-2 pb-1.5 pt-2 text-tinta" : "px-2"}`}><Precio pais={pais} valor={x.p} /></span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-texto-2">
        {h.precios.length === 1 ? "Solo apareció en esta tienda." : h.precios.at(-1)!.p > menor ? `${precio(pais, h.precios.at(-1)!.p - menor)} de diferencia.` : "Cuesta igual en todas."} {porMedida(pais, menor, h.medida) ?? ""}
      </p>
    </li>
  );
}
