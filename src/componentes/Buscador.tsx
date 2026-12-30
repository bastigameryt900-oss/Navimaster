"use client";

import { useId, useMemo, useState } from "react";
import { buscarProductos } from "@/lib/buscar";
import { ganadoras, minimo } from "@/lib/calculos";
import { useCatalogo } from "@/lib/contexto";
import { lista, sinCortar } from "@/lib/formato";
import { Enlace, useIr } from "@/lib/nav";
import { abrir } from "@/lib/panel";
import { tienda } from "@/lib/paises";
import { Foto } from "./Foto";
import { Icono } from "./Iconos";
import { Precio } from "./Precio";

const CUANTAS = 4;

/** El buscador grande de la portada: mientras se escribe ya muestra dónde está más barato. */
export function Buscador() {
  const { catalogo, pais } = useCatalogo();
  const { ir } = useIr();
  const id = useId();
  const [q, setQ] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [marcada, setMarcada] = useState(-1);
  const texto = q.trim();
  const hallados = useMemo(() => (texto.length > 1 ? buscarProductos(catalogo.productos, texto) : []), [catalogo, texto]);
  const vistos = hallados.slice(0, CUANTAS);
  const opciones = vistos.length + (hallados.length > CUANTAS ? 1 : 0);
  const muestra = abierto && opciones > 0;

  const verTodo = () => ir(`/${pais.id}/buscar${texto ? `?q=${encodeURIComponent(texto)}` : ""}`, "va-adelante");
  const elegir = (i: number) => (vistos[i] ? ir(`/${pais.id}/producto/${vistos[i].id}`, "va-adelante") : verTodo());
  const opcion = (i: number) => ({
    id: `${id}-${i}`,
    role: "option",
    "aria-selected": marcada === i,
    onPointerDown: (e: React.PointerEvent) => e.preventDefault(),
    onClick: () => elegir(i),
    className: `flex min-h-14 cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 ${marcada === i ? "bg-black/8" : "hover:bg-black/5"}`,
  });
  return (
    <div>
      <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setAbierto(false)}>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (muestra && marcada >= 0) elegir(marcada);
            else verTodo();
          }}
          className="flex h-15 items-center rounded-lg bg-white pl-4 pr-1.5 text-tinta shadow-[0_0_0_2.5px_#111311,0_16px_30px_-18px_rgb(0_0_0/.6)] focus-within:shadow-[0_0_0_4px_#111311,0_16px_30px_-18px_rgb(0_0_0/.6)]"
        >
          <Icono nombre="buscar" className="shrink-0" strokeWidth={2.6} />
          <input
            name="q"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="¿Qué vas a comprar?"
            aria-label="Buscar un producto"
            role="combobox"
            aria-expanded={muestra}
            aria-controls={`${id}-lista`}
            aria-autocomplete="list"
            aria-activedescendant={muestra && marcada >= 0 ? `${id}-${marcada}` : undefined}
            onChange={(e) => {
              setQ(e.target.value);
              setAbierto(true);
              setMarcada(-1);
            }}
            onFocus={() => setAbierto(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setAbierto(false);
              if (!muestra || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
              e.preventDefault();
              setMarcada((i) => (e.key === "ArrowDown" ? (i + 1) % opciones : i < 1 ? opciones - 1 : i - 1));
            }}
            className="h-full min-w-0 flex-1 bg-transparent px-3 text-[1.06rem] font-semibold outline-none placeholder:font-medium placeholder:text-[#5a605c]"
          />
          <button type="button" onClick={() => abrir("escaner")} className="redondo hover:bg-black/6" aria-label="Buscar con el código de barras"><Icono nombre="codigo" /></button>
          <button type="submit" className="ml-1 grid h-12 w-12 place-items-center rounded-md bg-tinta text-amarillo active:scale-95" aria-label="Buscar"><Icono nombre="derecha" strokeWidth={2.8} /></button>
        </form>
        <ul id={`${id}-lista`} role="listbox" aria-label="Sugerencias" hidden={!muestra} className="sube absolute inset-x-0 top-full z-30 mt-3 rounded-lg bg-white p-1.5 text-tinta shadow-[0_0_0_2.5px_#111311,0_26px_44px_-18px_rgb(0_0_0/.75)]">
          {muestra && vistos.map((p, i) => (
            <li key={p.id} {...opcion(i)}>
              <span className="h-11 w-11 shrink-0"><Foto pais={pais.id} p={p} tamano={44} className="h-full w-full object-contain" /></span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[0.95rem] font-semibold leading-tight">{sinCortar(p.nombre)}</span>
                <span className="mt-0.5 block truncate text-[0.82rem] leading-snug text-[#555b57]">{lista(ganadoras(p.precios).map((t) => tienda(t).nombre))}</span>
              </span>
              <span className="flex shrink-0 rounded-[3px] bg-amarillo px-2 pb-1.5 pt-2 text-[1.3rem]"><Precio pais={pais} valor={minimo(p).p} /></span>
            </li>
          ))}
          {muestra && hallados.length > CUANTAS && <li {...opcion(CUANTAS)} className={`${opcion(CUANTAS).className} !min-h-11 justify-center font-bold`}>Ver los {hallados.length} <Icono nombre="derecha" tamano={17} /></li>}
        </ul>
      </div>
      <ul className="sin-barra -mx-4 mt-2 flex gap-x-4 overflow-x-auto whitespace-nowrap px-4 md:mx-0 md:px-0">
        {pais.palabras.ejemplo.map((x) => (
          <li key={x}><Enlace a={`/${pais.id}/buscar?q=${encodeURIComponent(x)}`} rumbo="va-adelante" className="inline-flex min-h-11 items-center font-semibold underline decoration-2 underline-offset-4 opacity-85 hover:opacity-100">{x}</Enlace></li>
        ))}
      </ul>
    </div>
  );
}
