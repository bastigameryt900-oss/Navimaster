"use client";

import { useMemo } from "react";
import { GraficoTiendas } from "@/componentes/GraficoTiendas";
import { Icono } from "@/componentes/Iconos";
import { Justo } from "@/componentes/Justo";
import { MapaPaises } from "@/componentes/MapaPaises";
import { Pasillos } from "@/componentes/Pasillos";
import { Portada } from "@/componentes/Portada";
import { TarjetaProducto } from "@/componentes/TarjetaProducto";
import { estrellas, ranking } from "@/lib/calculos";
import { useCatalogo } from "@/lib/contexto";
import { monto } from "@/lib/formato";
import { Enlace } from "@/lib/nav";
import { abrir } from "@/lib/panel";
import { tienda } from "@/lib/paises";

export function Inicio() {
  const { catalogo, pais } = useCatalogo();
  const mejores = useMemo(() => estrellas(catalogo, 10), [catalogo]);
  const { productos, filas } = useMemo(() => ranking(catalogo), [catalogo]);
  const [primera, ultima] = [filas[0], filas[filas.length - 1]];
  const base = `/${pais.id}`;
  const preguntas = [`¿Dónde sale menos mi ${pais.palabras.canasta}?`, `¿Dónde conviene comprar ${pais.palabras.ejemplo[0]}?`, "¿Qué conviene comprar hoy?"];
  return (
    <>
      <Portada />
      <Pasillos />

      <section className="envoltura py-8 lg:py-12" aria-labelledby="t-estrella">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <div>
            <h2 id="t-estrella" className="titulo">Productos estrella</h2>
            <p className="mt-2 max-w-[54ch] text-texto-2">Donde más cambia el precio de un supermercado a otro. En rojo, lo que pagas de más en el más caro.</p>
          </div>
          <Enlace a={`${base}/buscar`} rumbo="va-adelante" className="inline-flex min-h-11 items-center gap-2 font-bold underline decoration-2 underline-offset-4">Ver los {catalogo.productos.length} productos <Icono nombre="derecha" tamano={18} /></Enlace>
        </div>
        <div className="repisa repisa-justa -mx-4 md:mx-0">{mejores.map((p) => <TarjetaProducto key={p.id} p={p} />)}</div>
      </section>

      <section className="bg-pared" aria-labelledby="t-ranking">
        <div className="envoltura grid items-center gap-x-16 gap-y-8 py-14 lg:grid-cols-2 lg:py-20">
          <div>
            <h2 id="t-ranking" className="titulo">La misma compra, {monto(pais, ultima.total - primera.total)} de diferencia</h2>
            <p className="mt-4 max-w-[50ch] text-lg leading-relaxed text-texto-2">
              Sumamos los {productos} productos que están en {filas.length === 2 ? "los dos supermercados" : `los ${filas.length} supermercados`}. En <b className="text-texto">{tienda(primera.t).nombre}</b> suman {monto(pais, primera.total)}; en {tienda(ultima.t).nombre}, {monto(pais, ultima.total)}.
            </p>
            <Enlace a={`${base}/supermercados`} rumbo="va-adelante" className="boton mt-6">Comparar supermercados <Icono nombre="derecha" tamano={19} /></Enlace>
          </div>
          <GraficoTiendas
            titulo="Cuánto más pagas que en el más barato"
            barras={filas.map((f) => ({
              id: f.t, nombre: tienda(f.t).nombre, valor: f.total - primera.total, destacada: f === primera,
              etiqueta: f === primera ? "El más barato" : `+${monto(pais, f.total - primera.total)}`,
              detalle: `Los ${productos} productos suman ${monto(pais, f.total)}.`,
            }))}
          />
        </div>
      </section>

      <section className="envoltura py-14 lg:py-20" aria-labelledby="t-justo">
        <div className="flex flex-col items-start gap-6 rounded-xl bg-tinta p-6 text-white ring-1 ring-white/10 sm:flex-row sm:items-center md:p-9">
          <Justo tamano={104} estado="contento" />
          <div className="min-w-0 flex-1">
            <h2 id="t-justo" className="titulo">Pregúntale a Justo</h2>
            <p className="mt-2 max-w-[54ch] text-white/75">Te busca precios y arma tu compra. No vende, no cobra y nunca te va a pedir tus datos.</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {preguntas.map((x) => (
                <li key={x}><button type="button" onClick={() => abrir("chat", x)} className="min-h-11 rounded-md bg-white/10 px-4 py-2 text-left font-semibold transition-colors hover:bg-amarillo hover:text-tinta">{x}</button></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <MapaPaises />
    </>
  );
}
