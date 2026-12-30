"use client";

import { lazy, Suspense, useMemo, useState } from "react";
import type { Cuadro } from "@/componentes/3d/EscenaPrecios";
import { useEscena3D } from "@/componentes/3d/usar";
import { ColumnasPlanas } from "@/componentes/ColumnasPlanas";
import { GraficoTiendas } from "@/componentes/GraficoTiendas";
import { Icono } from "@/componentes/Iconos";
import { useMedio, useMenosMovimiento } from "@/lib/almacen";
import { ranking, type FilaTienda } from "@/lib/calculos";
import { useCatalogo } from "@/lib/contexto";
import { enColumna, fechaLarga, lista, monto, porciento } from "@/lib/formato";
import { FOTO_CANASTA } from "@/lib/fotos";
import { Enlace } from "@/lib/nav";
import { CATEGORIAS, conPrecios, sinPrecios, tienda, type Pais } from "@/lib/paises";
import type { CategoriaId } from "@/lib/tipos";

const EscenaPrecios = lazy(() => import("@/componentes/3d/EscenaPrecios"));

/** Las columnas de la portada, pero con lo que suma la misma compra en cada súper. */
function aCuadro(pais: Pais, cat: string, filas: FilaTienda[]): Cuadro {
  return {
    id: `canasta-${cat}`,
    foto: FOTO_CANASTA,
    columnas: conPrecios(pais).map((t) => {
      const total = filas.find((f) => f.t === t.id)?.total ?? null;
      return { t: t.id, nombre: t.corto, valor: total, ...(total === null ? { simbolo: "", texto: "—" } : enColumna(pais, total)), gana: total === filas[0].total };
    }),
  };
}

function Totales({ cuadro, previo }: { cuadro: Cuadro; previo: Cuadro | null }) {
  const quieto = useMenosMovimiento();
  const { activa, lista: lista3d, oscuro, alFallar, alListo } = useEscena3D();
  return (
    <div className="relative h-[460px]" aria-hidden="true">
      <div className={`absolute inset-0 transition-opacity duration-200 ${lista3d ? "opacity-0" : ""}`}><ColumnasPlanas cuadro={cuadro} /></div>
      {activa && (
        <Suspense fallback={null}>
          <EscenaPrecios className={`absolute inset-0 transition-opacity delay-100 duration-500 ${lista3d ? "" : "opacity-0"}`} cuadro={cuadro} previo={previo} oscuro={oscuro} quieto={quieto} alFallar={alFallar} alListo={alListo} />
        </Suspense>
      )}
    </div>
  );
}

export function Supermercados() {
  const { catalogo, pais } = useCatalogo();
  const [cat, setCat] = useState<CategoriaId | "">("");
  const [previo, setPrevio] = useState<Cuadro | null>(null);
  const ancha = useMedio("(min-width: 1024px)");
  const { productos, filas } = useMemo(() => ranking(cat ? { ...catalogo, productos: catalogo.productos.filter((p) => p.cat === cat) } : catalogo), [catalogo, cat]);
  // Con dos o tres productos en común no se puede decir qué súper es más barato en ese pasillo.
  const pasillos = useMemo(() => CATEGORIAS.filter((c) => catalogo.productos.filter((p) => p.cat === c.id && p.precios.length === catalogo.tiendas.length).length >= 4), [catalogo]);
  const [primera, ultima] = [filas[0], filas[filas.length - 1]];
  const porGana = [...filas].sort((a, b) => b.gana / b.de - a.gana / a.de);
  const donde = cat ? CATEGORIAS.find((c) => c.id === cat)!.nombre.toLowerCase() : "la compra completa";
  const cerradas = sinPrecios(pais);
  const cuadro = useMemo(() => aCuadro(pais, cat, filas), [pais, cat, filas]);
  const elegir = (c: CategoriaId | "") => {
    if (c === cat) return;
    setPrevio(cuadro);
    setCat(c);
  };
  return (
    <>
      <section className="overflow-clip bg-campo pb-9 pt-3 text-sobre-campo md:pb-12 lg:pb-0">
        <div className="envoltura lg:grid lg:min-h-[460px] lg:grid-cols-2 lg:items-center lg:gap-8">
          <div>
          <h1 className="cartel max-w-[12ch] text-[clamp(3.6rem,17.500vw,7.500rem)]">¿Qué súper sale más barato?</h1>
          <p className="mt-5 max-w-[52ch] text-[1.12rem] font-medium leading-snug" style={{ color: "var(--sobre-campo-2)" }}>
            Hoy, <b className="font-extrabold">{tienda(ranking(catalogo).filas[0].t).nombre}</b>. Comparamos productos idénticos que están en todos: misma marca y mismo tamaño.
          </p>
          </div>
          {ancha && <Totales cuadro={cuadro} previo={previo} />}
        </div>
      </section>

      <div className="envoltura pt-7">
        <div className="sin-barra -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Comparar por pasillo">
          <button type="button" className="ficha" aria-pressed={!cat} onClick={() => elegir("")}>Compra completa</button>
          {pasillos.map((c) => <button key={c.id} type="button" className="ficha" aria-pressed={cat === c.id} onClick={() => elegir(c.id)}>{c.nombre}</button>)}
        </div>

        <div key={cat} className="grid gap-x-16 gap-y-12 pt-9 lg:grid-cols-2">
          <GraficoTiendas
            titulo={`Cuánto más pagas que en ${tienda(primera.t).nombre} por los mismos ${productos} productos`}
            barras={filas.map((f, i) => ({
              id: f.t, nombre: tienda(f.t).nombre, valor: f.total - primera.total, destacada: i === 0,
              etiqueta: i === 0 ? "El más barato" : f.total === primera.total ? "Empate" : `+${monto(pais, f.total - primera.total)}`,
              detalle: `En ${donde}, los ${productos} productos suman ${monto(pais, f.total)}${i ? `: ${porciento((f.total - primera.total) / primera.total)} más` : ""}.`,
            }))}
          />
          <GraficoTiendas
            titulo="De cada 100 productos que vende, en cuántos tiene el precio más bajo"
            barras={porGana.map((f, i) => ({
              id: f.t, nombre: tienda(f.t).nombre, valor: (f.gana / f.de) * 100, destacada: i === 0, etiqueta: String(Math.round((f.gana / f.de) * 100)),
              detalle: `Tiene ${f.de} de los productos que comparamos y es el más barato en ${f.gana}; en ${f.solo} de ellos, sin empate.`,
            }))}
          />
        </div>

        <h2 className="titulo mt-16">Los números</h2>
        <div className="-mx-4 mt-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <table className="w-full min-w-[560px] border-collapse text-left tabular-nums">
            <caption className="sr-only">Total de la misma compra y veces que cada supermercado tiene el precio más bajo</caption>
            <thead>
              <tr className="border-b-2 border-texto text-sm text-texto-2 [&>th]:py-2.5 [&>th]:pr-4 [&>th]:font-semibold">
                <th scope="col">Supermercado</th><th scope="col" className="text-right">{productos} productos iguales</th><th scope="col" className="text-right">Contra el más barato</th><th scope="col" className="!pr-0 text-right">Precio más bajo en</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linea">
              {filas.map((f, i) => (
                <tr key={f.t} className={`[&>td]:py-3 [&>td]:pr-4 [&>th]:py-3 [&>th]:pr-4 ${i === 0 ? "font-extrabold" : ""}`}>
                  <th scope="row" className="font-bold">{tienda(f.t).nombre}</th>
                  <td className="text-right">{monto(pais, f.total)}</td>
                  <td className="text-right">{f.total === primera.total ? "—" : `+${monto(pais, f.total - primera.total)} (${porciento((f.total - primera.total) / primera.total)})`}</td>
                  <td className="!pr-0 text-right">{f.gana} de {f.de}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {ultima.total > primera.total && <p className="mt-4 max-w-[64ch] text-texto-2">Ningún súper gana en todo. Por eso conviene mirar <Enlace a={`/${pais.id}/canasta`} rumbo="va-adelante" className="font-bold text-texto underline underline-offset-4">tu propia {pais.palabras.canasta}</Enlace>: el más barato para ti depende de lo que compras.</p>}

        <div className="grid gap-x-16 gap-y-12 pb-12 pt-16 lg:grid-cols-2">
          <section aria-labelledby="t-como">
            <h2 id="t-como" className="titulo">Cómo comparamos</h2>
            <ul className="mt-4 flex max-w-[60ch] flex-col gap-3 text-texto-2">
              <li><b className="text-texto">Solo productos idénticos.</b> Se reconocen por el código de barras. Si una tienda no lo publica, por marca, tamaño y nombre; ante la duda, no se comparan.</li>
              <li><b className="text-texto">Precio para todo público.</b> No contamos descuentos con tarjeta, club o cupón. Las ofertas abiertas sí.</li>
              <li><b className="text-texto">Precios de sus tiendas en línea,</b> leídos el {fechaLarga(pais, catalogo.leido)}. En cada local pueden variar, igual que el despacho.</li>
              <li><b className="text-texto">Sin preferidos.</b> Nadie paga por aparecer primero.</li>
            </ul>
          </section>
          <section aria-labelledby="t-tiendas">
            <h2 id="t-tiendas" className="titulo">Los supermercados</h2>
            <ul className="mt-4 divide-y divide-linea border-y border-linea">
              {pais.tiendas.map((t) => (
                <li key={t.id} className="relative flex min-h-15 items-center justify-between gap-4 py-2.5">
                  <a href={t.web} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-lg font-extrabold [font-stretch:88%] after:absolute after:inset-0 after:content-['']">{t.nombre} <Icono nombre="afuera" tamano={15} className="text-texto-2" /></a>
                  <span className="text-right text-sm text-texto-2">{t.estado === "con-precios" ? `${catalogo.productos.filter((p) => p.precios.some((x) => x.t === t.id)).length} productos comparados` : "No deja leer sus precios"}</span>
                </li>
              ))}
            </ul>
            {cerradas.length > 0 && <p className="mt-4 max-w-[60ch] text-sm text-texto-2">{lista(cerradas.map((t) => t.nombre))} bloquean la lectura automática y lo respetamos. En la página de cada producto puedes abrir su buscador y anotar el precio que ves, para que entre a la comparación.</p>}
          </section>
        </div>
      </div>
    </>
  );
}
