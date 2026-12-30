"use client";

import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { estrellas, ganadoras, maximo, minimo } from "@/lib/calculos";
import { useCatalogo } from "@/lib/contexto";
import { enColumna, fecha, lista, precio } from "@/lib/formato";
import { rutaFoto } from "@/lib/fotos";
import { Enlace, useIr } from "@/lib/nav";
import { conPrecios, tienda, type Pais } from "@/lib/paises";
import type { Producto } from "@/lib/tipos";
import { useMenosMovimiento } from "@/lib/almacen";
import type { Cuadro } from "./3d/EscenaPrecios";
import { useEscena3D } from "./3d/usar";
import { Buscador } from "./Buscador";
import { ColumnasPlanas } from "./ColumnasPlanas";
import { Icono } from "./Iconos";
import { Precio } from "./Precio";

const EscenaPrecios = lazy(() => import("./3d/EscenaPrecios"));
const CADA = 6200;

export function aCuadro(pais: Pais, p: Producto): Cuadro {
  const gana = ganadoras(p.precios);
  return {
    id: p.id,
    foto: rutaFoto(pais.id, p.id),
    columnas: conPrecios(pais).map((t) => {
      const x = p.precios.find((y) => y.t === t.id);
      return { t: t.id, nombre: t.corto, valor: x?.p ?? null, ...(x ? enColumna(pais, x.p) : { simbolo: "", texto: "—" }), gana: gana.includes(t.id) };
    }),
  };
}

export function Portada() {
  const { catalogo, pais } = useCatalogo();
  const { ir } = useIr();
  const quieto = useMenosMovimiento();
  const productos = useMemo(() => estrellas(catalogo, 8), [catalogo]);
  const cuadros = useMemo(() => productos.map((p) => aCuadro(pais, p)), [productos, pais]);
  const [vista, setVista] = useState<{ i: number; antes: number | null }>({ i: 0, antes: null });
  const [pausa, setPausa] = useState(false);
  const { activa, lista: lista3d, oscuro, alFallar, alListo } = useEscena3D();

  const n = productos.length;
  const mover = (paso: number) => setVista(({ i }) => ({ i: (i + paso + n) % n, antes: i }));
  const corre = !pausa && !quieto && lista3d;
  useEffect(() => {
    if (!corre) return;
    const reloj = setTimeout(() => document.visibilityState === "visible" && setVista(({ i }) => ({ i: (i + 1) % n, antes: i })), CADA);
    return () => clearTimeout(reloj);
  }, [corre, vista, n]);
  // El siguiente producto se prepara antes de que le toque, para que caiga sin demora.
  useEffect(() => {
    if (!lista3d) return;
    const reloj = setTimeout(() => void import("./3d/figura").then((m) => m.pedirFigura(cuadros[(vista.i + 1) % n].foto)).catch(() => {}), 900);
    return () => clearTimeout(reloj);
  }, [lista3d, vista, cuadros, n]);

  const p = productos[vista.i];
  const [barato, caro] = [minimo(p), maximo(p)];
  const ver = () => ir(`/${pais.id}/producto/${p.id}`, "va-adelante");
  return (
    <section className="relative z-10 overflow-x-clip bg-campo text-sobre-campo">
      <div className="envoltura grid grid-cols-[minmax(0,1fr)] lg:min-h-[640px] lg:grid-cols-[minmax(0,5fr)_minmax(0,6.500fr)] lg:items-center">
        <div className="relative z-10 pt-3 lg:pb-14 lg:pt-6">
          <h1 className="cartel leading-[0.95] text-[clamp(5.400rem,27vw,8.500rem)] lg:text-[clamp(9rem,14vw,12.500rem)]">Paga lo justo.</h1>
          <p className="mb-5 mt-4 max-w-[34ch] text-[1.12rem] font-medium leading-snug lg:text-[1.28rem]" style={{ color: "var(--sobre-campo-2)" }}>
            El mismo producto en {lista(conPrecios(pais).map((t) => t.nombre))}. Te mostramos dónde cuesta menos.
          </p>
          <Buscador />
        </div>

        <div className="relative -mx-4 md:-mx-7 lg:mx-0">
          <div className="relative h-[clamp(330px,88vw,440px)] lg:h-[540px]">
            <div className={`absolute inset-0 transition-opacity duration-200 ${lista3d ? "opacity-0" : ""}`}><ColumnasPlanas cuadro={cuadros[vista.i]} /></div>
            {activa && (
              <Suspense fallback={null}>
                <EscenaPrecios className={`absolute inset-0 transition-opacity delay-100 duration-500 ${lista3d ? "" : "opacity-0"}`} cuadro={cuadros[vista.i]} previo={vista.antes === null ? null : cuadros[vista.antes]} oscuro={oscuro} quieto={quieto} alFallar={alFallar} alListo={alListo} alTocar={ver} />
              </Suspense>
            )}
          </div>
          <div className="relative z-10 mx-4 mb-6 flex items-center gap-2 rounded-lg bg-white p-2 pl-4 text-tinta shadow-[0_18px_34px_-20px_rgb(0_0_0/.7)] md:mx-7 lg:mx-auto lg:mb-10 lg:max-w-[560px]" aria-live={corre ? "off" : "polite"}>
            <Enlace a={`/${pais.id}/producto/${p.id}`} rumbo="va-adelante" className="min-w-0 flex-1 py-1">
              <span className="line-clamp-1 font-bold leading-tight">{p.nombre}</span>
              <span className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-[0.9rem] leading-tight text-[#4c524e]">
                <Precio pais={pais} valor={barato.p} rueda className="translate-y-[1px] text-[1.55rem] text-tinta" /> en {lista(ganadoras(p.precios).map((t) => tienda(t).nombre))}
                {caro.p > barato.p && <span>· {precio(pais, caro.p)} en {tienda(caro.t).nombre}</span>}
              </span>
            </Enlace>
            <div className="flex shrink-0">
              <button type="button" className="redondo hidden hover:bg-black/6 sm:grid" aria-label="Producto anterior" onClick={() => mover(-1)}><Icono nombre="izquierda" /></button>
              {activa && !quieto && <button type="button" className="redondo hover:bg-black/6" aria-label={pausa ? "Seguir mostrando productos" : "Pausar"} onClick={() => setPausa(!pausa)}><Icono nombre={pausa ? "seguir" : "pausa"} /></button>}
              <button type="button" className="redondo hover:bg-black/6" aria-label="Producto siguiente" onClick={() => mover(1)}><Icono nombre="derecha" /></button>
            </div>
          </div>
        </div>
      </div>
      <p className="sr-only">Precios leídos el {fecha(pais, catalogo.leido)}.</p>
    </section>
  );
}
