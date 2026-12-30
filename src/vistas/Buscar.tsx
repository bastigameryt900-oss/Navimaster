"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BusquedaViva } from "@/componentes/BusquedaViva";
import { Icono } from "@/componentes/Iconos";
import { TarjetaProducto } from "@/componentes/TarjetaProducto";
import { buscarProductos } from "@/lib/buscar";
import { ahorroPct, ganadoras, minimo } from "@/lib/calculos";
import { useCatalogo } from "@/lib/contexto";
import { Enlace, useIr, useParametro } from "@/lib/nav";
import { CATEGORIAS, conPrecios, tienda } from "@/lib/paises";
import { abrir } from "@/lib/panel";
import type { Producto } from "@/lib/tipos";

const ORDENES: Record<string, { nombre: string; comparar?: (a: Producto, b: Producto) => number }> = {
  "": { nombre: "Más relevantes" },
  ahorro: { nombre: "Más diferencia de precio", comparar: (a, b) => ahorroPct(b) - ahorroPct(a) },
  barato: { nombre: "Más baratos", comparar: (a, b) => minimo(a).p - minimo(b).p },
  nombre: { nombre: "De la A a la Z", comparar: (a, b) => a.nombre.localeCompare(b.nombre, "es") },
};
const TANDA = 40;

export function Buscar() {
  const { catalogo, pais } = useCatalogo();
  const { reemplazar } = useIr();
  const actual = { q: useParametro("q"), pasillo: useParametro("pasillo"), tienda: useParametro("tienda"), orden: useParametro("orden") };
  const { q, pasillo, orden } = actual;
  const base = `/${pais.id}/buscar`;
  const campo = useRef<HTMLInputElement>(null);

  // La dirección manda; el campo solo se corrige cuando el cambio vino de otro lado.
  useEffect(() => {
    const x = campo.current;
    if (x && x !== document.activeElement && x.value !== q) x.value = q;
  }, [q]);

  // El pasillo elegido se ve aunque esté al final de la fila.
  const chapas = useRef<HTMLElement>(null);
  useEffect(() => {
    const fila = chapas.current;
    const elegida = fila?.querySelector<HTMLElement>("[aria-current=true]");
    if (fila && elegida) fila.scrollTo({ left: elegida.offsetLeft - fila.offsetLeft - (fila.clientWidth - elegida.offsetWidth) / 2 });
  }, [pasillo]);

  const direccion = (cambio: Partial<typeof actual>) => {
    const x = new URLSearchParams(Object.entries({ ...actual, ...cambio }).filter(([, v]) => v));
    return x.size ? `${base}?${x}` : base;
  };
  const poner = (cambio: Partial<typeof actual>) => reemplazar(direccion(cambio));

  const encontrados = useMemo(() => {
    const filtrados = buscarProductos(catalogo.productos, q).filter((p) => (!pasillo || p.cat === pasillo) && (!actual.tienda || ganadoras(p.precios).includes(actual.tienda)));
    const { comparar } = ORDENES[orden] ?? ORDENES[""];
    return comparar ? [...filtrados].sort(comparar) : filtrados;
  }, [catalogo, q, pasillo, actual.tienda, orden]);

  const recorrer = !q && !pasillo && !actual.tienda && !orden;
  const cat = CATEGORIAS.find((c) => c.id === pasillo);
  return (
    <>
      <section className="bg-campo pb-4 pt-2 text-sobre-campo">
        <div className="envoltura">
          <h1 className="cartel mb-3 text-[clamp(2.9rem,14vw,4.600rem)]">{q ? <>Buscando <span className="break-words">«{q}»</span></> : (cat?.nombre ?? "Todos los pasillos")}</h1>
          <form role="search" onSubmit={(e) => { e.preventDefault(); campo.current?.blur(); }} className="flex h-14 max-w-2xl items-center rounded-lg bg-white pl-4 pr-1 text-tinta shadow-[0_0_0_2.5px_#111311] focus-within:shadow-[0_0_0_4px_#111311]">
            <Icono nombre="buscar" className="shrink-0" strokeWidth={2.6} />
            <input ref={campo} type="search" enterKeyHint="search" autoComplete="off" defaultValue={q} onChange={(e) => poner({ q: e.target.value.trimStart() })} placeholder="¿Qué vas a comprar?" aria-label="Buscar un producto" className="h-full min-w-0 flex-1 bg-transparent px-3 text-[1.06rem] font-semibold outline-none placeholder:font-medium placeholder:text-[#5a605c]" />
            {q && <button type="button" className="redondo hover:bg-black/6" aria-label="Borrar la búsqueda" onClick={() => { if (campo.current) { campo.current.value = ""; campo.current.focus(); } poner({ q: "" }); }}><Icono nombre="cerrar" /></button>}
            <button type="button" onClick={() => abrir("escaner")} className="redondo hover:bg-black/6" aria-label="Buscar con el código de barras"><Icono nombre="codigo" /></button>
          </form>
        </div>
      </section>

      <div className="sticky top-15 z-30 border-b border-linea bg-fondo md:top-17">
        <nav ref={chapas} aria-label="Filtrar por pasillo" className="envoltura sin-barra flex gap-2 overflow-x-auto py-2.5">
          <Enlace a={direccion({ pasillo: "" })} replace scroll={false} className="ficha" aria-current={!pasillo ? "true" : undefined}>Todos</Enlace>
          {CATEGORIAS.map((c) => <Enlace key={c.id} a={direccion({ pasillo: c.id })} replace scroll={false} className="ficha" aria-current={pasillo === c.id ? "true" : undefined}>{c.nombre}</Enlace>)}
        </nav>
      </div>

      <div className="envoltura pt-4">
        <div className="mb-5 grid grid-cols-2 items-center gap-2.5 sm:flex">
          <p className="col-span-2 mr-auto font-semibold" aria-live="polite">{encontrados.length} {encontrados.length === 1 ? "producto" : "productos"}</p>
          <Elegir etiqueta="Más barato en" valor={actual.tienda} alCambiar={(v) => poner({ tienda: v })} opciones={[["", "Cualquier súper"], ...conPrecios(pais).map((t): [string, string] => [t.id, `Más barato en ${t.nombre}`])]} />
          <Elegir etiqueta="Ordenar" valor={orden} alCambiar={(v) => poner({ orden: v })} opciones={Object.entries(ORDENES).map(([id, o]): [string, string] => [id, o.nombre])} />
        </div>
      </div>

      {recorrer ? (
        <div className="flex flex-col gap-12 pb-10">
          {CATEGORIAS.map((c) => {
            const suyos = encontrados.filter((p) => p.cat === c.id).sort((a, b) => b.popular - a.popular);
            if (!suyos.length) return null;
            return (
              <section key={c.id} aria-labelledby={`p-${c.id}`}>
                <div className="envoltura mb-4 flex items-end justify-between gap-4">
                  <h2 id={`p-${c.id}`} className="titulo">{c.nombre}</h2>
                  <Enlace a={direccion({ pasillo: c.id })} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-bold underline decoration-2 underline-offset-4">Ver {suyos.length}</Enlace>
                </div>
                <div className="repisa-larga sin-barra">{suyos.slice(0, 10).map((p) => <TarjetaProducto key={p.id} p={p} />)}</div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="envoltura pb-10">
          {encontrados.length > 0 && <Repisa key={direccion({})} productos={encontrados} />}
          {q.length > 2 && encontrados.length < 8 && <BusquedaViva key={q} q={q} hay={encontrados.length} vistos={encontrados} />}
          {encontrados.length === 0 && q.length <= 2 && <p className="py-10 text-lg text-texto-2">{actual.tienda ? `No hay productos donde ${tienda(actual.tienda)?.nombre ?? "ese súper"} sea el más barato con estos filtros.` : "Escribe un poco más para buscar."}</p>}
        </div>
      )}
    </>
  );
}

/** Muestra de a tandas: una lista de 200 fotos de una vez se siente pesada en el teléfono. */
function Repisa({ productos }: { productos: Producto[] }) {
  const [hasta, setHasta] = useState(TANDA);
  const fin = useRef<HTMLDivElement>(null);
  const quedan = productos.length > hasta;
  useEffect(() => {
    if (!quedan || !fin.current) return;
    const o = new IntersectionObserver(([e]) => e.isIntersecting && setHasta((n) => n + TANDA), { rootMargin: "900px" });
    o.observe(fin.current);
    return () => o.disconnect();
  }, [quedan, hasta]);
  return (
    <>
      <div className="repisa -mx-4 md:mx-0">{productos.slice(0, hasta).map((p) => <TarjetaProducto key={p.id} p={p} />)}</div>
      {quedan && <div ref={fin} className="py-6 text-center"><button type="button" className="boton boton-claro" onClick={() => setHasta((n) => n + TANDA)}>Ver más</button></div>}
    </>
  );
}

function Elegir({ etiqueta, valor, opciones, alCambiar }: { etiqueta: string; valor: string; opciones: [string, string][]; alCambiar: (v: string) => void }) {
  return (
    <label className="relative inline-flex min-w-0 max-w-full items-center">
      <span className="sr-only">{etiqueta}</span>
      <select value={valor} onChange={(e) => alCambiar(e.target.value)} className="ficha w-full cursor-pointer appearance-none truncate pr-9 text-base sm:text-[0.94rem]">
        {opciones.map(([v, texto]) => <option key={v} value={v} className="bg-panel text-texto">{texto}</option>)}
      </select>
      <Icono nombre="derecha" tamano={16} className="pointer-events-none absolute right-3 rotate-90" />
    </label>
  );
}
