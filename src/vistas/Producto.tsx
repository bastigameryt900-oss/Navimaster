"use client";

import { lazy, Suspense, useMemo, useRef, useState, ViewTransition } from "react";
import { Cantidad } from "@/componentes/BotonSumar";
import { CodigoBarras } from "@/componentes/CodigoBarras";
import { Escalera } from "@/componentes/Escalera";
import { Foto } from "@/componentes/Foto";
import { Icono } from "@/componentes/Iconos";
import { Precio } from "@/componentes/Precio";
import { TarjetaProducto } from "@/componentes/TarjetaProducto";
import { useEscena3D } from "@/componentes/3d/usar";
import { useMenosMovimiento } from "@/lib/almacen";
import { ganadoras, parecidos } from "@/lib/calculos";
import { useCanasta } from "@/lib/canasta";
import { useCatalogo } from "@/lib/contexto";
import { fecha, lista, porMedida, porciento, precio, sinCortar } from "@/lib/formato";
import { rutaFoto } from "@/lib/fotos";
import { EN_VIVO, Enlace } from "@/lib/nav";
import { categoria, tienda } from "@/lib/paises";
import type { Precio as DatoPrecio } from "@/lib/tipos";
import { volarACanasta } from "@/lib/volar";

const EscenaProducto = lazy(() => import("@/componentes/3d/EscenaProducto"));

type Vivo = { estado: "quieto" | "cargando" | "listo" | "error"; precios?: DatoPrecio[]; sinRespuesta?: string[] };

export function Producto({ id }: { id: string }) {
  const { catalogo, pais, porId } = useCatalogo();
  const p = porId.get(id);
  const quieto = useMenosMovimiento();
  const { items, sumar } = useCanasta(pais.id);
  const { activa, lista: lista3d, oscuro, alFallar, alListo } = useEscena3D();
  const [vivo, setVivo] = useState<Vivo>({ estado: "quieto" });
  const foto = useRef<HTMLDivElement>(null);
  const otros = useMemo(() => (p ? parecidos(catalogo, p, 10) : []), [catalogo, p]);
  if (!p) return null;

  const precios = vivo.precios ?? p.precios;
  const barato = precios[0];
  const caro = precios[precios.length - 1];
  const ganan = ganadoras(precios);
  const cat = categoria(p.cat);
  const base = `/${pais.id}`;

  const verificar = async () => {
    setVivo({ estado: "cargando" });
    try {
      const r = await fetch(`/api/precio?${new URLSearchParams({ pais: pais.id, id: p.id })}`);
      if (!r.ok) throw new Error(String(r.status));
      const d = (await r.json()) as { precios: DatoPrecio[]; sinRespuesta: string[] };
      setVivo({ estado: "listo", ...d });
    } catch {
      setVivo({ estado: "error" });
    }
  };

  return (
    <>
      <div className="lg:envoltura lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12 lg:pt-8">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div ref={foto} data-tarjeta className="relative h-[min(86vw,46dvh)] min-h-[290px] overflow-hidden bg-campo lg:h-[540px] lg:rounded-xl">
            <Enlace a={`${base}/buscar?pasillo=${p.cat}`} rumbo="va-atras" className="absolute left-3 top-3 z-10 inline-flex min-h-11 items-center gap-2 rounded-md bg-white/90 px-3.5 font-bold text-tinta backdrop-blur-sm"><Icono nombre="izquierda" tamano={19} /> {cat.nombre}</Enlace>
            <div className={`absolute inset-x-[14%] bottom-[13%] top-[17%] transition-opacity duration-300 ${lista3d ? "opacity-0" : ""}`}>
              <ViewTransition name={`foto-${p.id}`} share="vuela" default="none"><Foto pais={pais.id} p={p} prioridad /></ViewTransition>
            </div>
            <div className={`absolute bottom-[9%] left-1/2 h-[26px] w-[64%] -translate-x-1/2 rounded-[50%] bg-white shadow-[0_12px_0_#dfe3e3,0_30px_26px_-8px_rgb(0_0_0/.35)] transition-opacity duration-300 ${lista3d ? "opacity-0" : ""}`} style={{ zIndex: -1 }} />
            {activa && !p.foto && (
              <Suspense fallback={null}>
                <EscenaProducto className={`absolute inset-0 transition-opacity duration-300 ${lista3d ? "" : "pointer-events-none opacity-0"}`} foto={rutaFoto(pais.id, p.id)} oscuro={oscuro} quieto={quieto} alFallar={alFallar} alListo={alListo} />
              </Suspense>
            )}
            {lista3d && <p className="pointer-events-none absolute bottom-2.5 right-3.5 flex items-center gap-1.5 text-sm font-semibold text-sobre-campo opacity-80"><Icono nombre="mover" tamano={18} /> Gíralo</p>}
          </div>
        </div>

        <div className="px-4 pt-5 md:px-7 lg:px-0 lg:pt-1">
          <h1 className="titulo !text-[clamp(1.6rem,1.200rem+1.700vw,2.350rem)]">{sinCortar(p.nombre)}</h1>

          <div className="fleje mt-4 !p-4 sm:!p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[0.95rem] font-bold [font-stretch:90%]">{ganan.length === precios.length ? "Cuesta igual en todas" : `Más barato en ${lista(ganan.map((t) => tienda(t).nombre))}`}</p>
                <Precio pais={pais} valor={barato.p} rueda={vivo.estado === "listo"} className="mt-2.5 text-[clamp(4rem,19vw,5.800rem)]" />
                {porMedida(pais, barato.p, p.medida) && <p className="mt-3 font-semibold [font-stretch:90%]">{porMedida(pais, barato.p, p.medida)}</p>}
              </div>
              {p.ean && (
                <div className="hidden w-[104px] shrink-0 pt-1 text-center min-[360px]:block">
                  <CodigoBarras ean={p.ean} alto={46} className="h-12 w-full" />
                  <p className="mt-1 text-[0.68rem] font-semibold tabular-nums tracking-wide">{p.ean}</p>
                </div>
              )}
            </div>
            {caro.p > barato.p && (
              <p className="mt-3 border-t-[1.5px] border-dashed border-tinta/35 pt-3 font-semibold leading-snug">
                Pagas <b className="font-black">{precio(pais, caro.p - barato.p)} menos</b> ({porciento((caro.p - barato.p) / caro.p)}) que en {tienda(caro.t).nombre}.
              </p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            {items[p.id] ? (
              <span className="flex flex-1 items-center justify-between gap-3 rounded-md bg-pared px-4 py-1 font-bold">En tu {pais.palabras.canasta} <Cantidad p={p} /></span>
            ) : (
              <button type="button" onClick={() => { volarACanasta(foto.current?.querySelector("img") ?? null); sumar(p.id); }} className="boton flex-1 whitespace-nowrap"><Icono nombre="canasta" /> Agregar</button>
            )}
            <a href={barato.u} target="_blank" rel="noopener noreferrer" className="boton boton-claro flex-1 whitespace-nowrap">Ir a {tienda(barato.t).nombre} <Icono nombre="afuera" tamano={17} /></a>
          </div>

          <div className="mb-2 mt-9 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <h2 className="text-xl font-extrabold [font-stretch:85%]">Precio en cada súper</h2>
            {EN_VIVO && !p.foto && (
              <button type="button" onClick={verificar} disabled={vivo.estado === "cargando"} className="inline-flex min-h-11 items-center gap-2 font-bold underline decoration-2 underline-offset-4 disabled:opacity-60">
                <Icono nombre="reloj" tamano={18} className={vivo.estado === "cargando" ? "animate-spin" : ""} /> {vivo.estado === "cargando" ? "Preguntando a las tiendas" : "Verificar ahora"}
              </button>
            )}
          </div>
          <Escalera key={vivo.estado} p={p} precios={precios} rueda={vivo.estado === "listo"} />
          <p className="mt-4 text-sm text-texto-2" aria-live="polite">
            {vivo.estado === "listo" ? "Precios recién consultados." : vivo.estado === "error" ? "Las tiendas no respondieron. Prueba de nuevo en un rato." : `Leídos el ${fecha(pais, catalogo.leido)}.`}
            {!!vivo.sinRespuesta?.length && ` No respondió ${lista(vivo.sinRespuesta.map((t) => tienda(t).nombre))}: se muestra su último precio.`}
            {precios.some((x) => x.m === "nombre") && ` ${lista(precios.filter((x) => x.m === "nombre").map((x) => tienda(x.t).nombre))} no publica${precios.filter((x) => x.m === "nombre").length > 1 ? "n" : ""} el código de barras: lo reconocimos por marca, tamaño y nombre.`}
          </p>
        </div>
      </div>

      {otros.length > 0 && (
        <section className="envoltura pb-6 pt-16" aria-labelledby="t-otros">
          <h2 id="t-otros" className="titulo mb-6">En el mismo pasillo</h2>
          <div className="repisa repisa-justa -mx-4 md:mx-0">{otros.map((x) => <TarjetaProducto key={x.id} p={x} />)}</div>
        </section>
      )}
    </>
  );
}
