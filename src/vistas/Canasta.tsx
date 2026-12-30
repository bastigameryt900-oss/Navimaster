"use client";

import { useMemo, useState } from "react";
import { Cantidad } from "@/componentes/BotonSumar";
import { Foto } from "@/componentes/Foto";
import { Hoja } from "@/componentes/Hoja";
import { Icono } from "@/componentes/Iconos";
import { Justo } from "@/componentes/Justo";
import { Precio } from "@/componentes/Precio";
import { TarjetaProducto } from "@/componentes/TarjetaProducto";
import { useMontado } from "@/lib/almacen";
import { estrellas, mejorPar, minimo, planesPorTienda, precioEn, type Linea, type PlanDos, type PlanTienda } from "@/lib/calculos";
import { useCanasta } from "@/lib/canasta";
import { useCatalogo } from "@/lib/contexto";
import { fecha, precio, sinCortar } from "@/lib/formato";
import { deTexto, textoParaCompartir } from "@/lib/compartir";
import { elegir } from "@/lib/justo/apoyo";
import { Enlace, useIr, useParametro } from "@/lib/nav";
import { tienda } from "@/lib/paises";
import type { Catalogo } from "@/lib/tipos";

/** Una compra corriente para probar. */
const deEjemplo = (c: Catalogo) =>
  ["leche", "pan", "huevos", "arroz", "fideos", "aceite", "azucar", "cafe", "tomate", "papel higienico", "detergente"].flatMap((x) => elegir(c.productos, x) ?? []);

export function Canasta() {
  const { catalogo, pais, porId } = useCatalogo();
  const { items, total, poner, vaciar } = useCanasta(pais.id);
  const { reemplazar } = useIr();
  const montado = useMontado();
  const recibida = useParametro("lista");
  const [borrando, setBorrando] = useState(false);
  const palabra = pais.palabras.canasta;

  const lineas = useMemo(() => Object.entries(items).flatMap(([id, cantidad]): Linea[] => (porId.has(id) ? [{ p: porId.get(id)!, cantidad }] : [])), [items, porId]);
  const planes = useMemo(() => planesPorTienda(catalogo.tiendas, lineas), [catalogo, lineas]);
  const par = useMemo(() => mejorPar(catalogo.tiendas, lineas), [catalogo, lineas]);
  const llegaron = useMemo(() => deTexto(recibida).filter((x) => porId.has(x.id)), [recibida, porId]);
  const cerrarRecibida = () => reemplazar(`/${pais.id}/canasta`);

  return (
    <div className="envoltura pb-8 pt-6 md:pt-9">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h1 className="cartel text-[clamp(3.4rem,17vw,5.500rem)]">Tu {palabra}</h1>
        {montado && lineas.length > 0 && <button type="button" onClick={() => setBorrando(true)} className="inline-flex min-h-11 items-center gap-2 font-semibold text-texto-2 underline underline-offset-4"><Icono nombre="basura" tamano={18} /> Vaciar</button>}
      </div>

      {montado && llegaron.length > 0 && (
        <div className="sube mb-6 flex flex-col gap-4 rounded-xl bg-tinta p-5 text-white ring-1 ring-white/10 sm:flex-row sm:items-center">
          <Justo tamano={60} estado="contento" />
          <p className="flex-1 text-lg font-semibold leading-snug">Te compartieron una lista con {llegaron.length} {llegaron.length === 1 ? "producto" : "productos"}.</p>
          <div className="flex gap-2">
            <button type="button" className="boton !bg-amarillo !text-tinta" onClick={() => { llegaron.forEach((x) => poner(x.id, Math.max(x.cantidad, items[x.id] ?? 0))); cerrarRecibida(); }}>Agregarla</button>
            <button type="button" className="min-h-12 px-4 font-bold underline underline-offset-4" onClick={cerrarRecibida}>No, gracias</button>
          </div>
        </div>
      )}

      {!montado ? (
        <div className="h-[60vh]" aria-hidden="true" />
      ) : !lineas.length ? (
        <Vacia alProbar={() => deEjemplo(catalogo).forEach((p) => poner(p.id, 1))} />
      ) : (
        <>
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.350fr)_minmax(0,1fr)] lg:gap-12">
            <div className="lg:order-2 lg:sticky lg:top-24"><Respuesta planes={planes} par={par} lineas={lineas} total={total} /></div>
            <ul className="divide-y divide-linea border-y border-linea">
              {lineas.map(({ p, cantidad }) => (
                <li key={p.id} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2 py-3">
                  <Enlace a={`/${pais.id}/producto/${p.id}`} rumbo="va-adelante" tabIndex={-1} aria-hidden="true" className="h-16 w-16"><Foto pais={pais.id} p={p} className="h-full w-full object-contain" tamano={64} /></Enlace>
                  <div className="min-w-0">
                    <Enlace a={`/${pais.id}/producto/${p.id}`} rumbo="va-adelante" className="line-clamp-2 font-semibold leading-snug hover:underline">{sinCortar(p.nombre)}</Enlace>
                    <p className="mt-0.5 text-sm text-texto-2">Desde <b className="text-texto">{precio(pais, minimo(p).p * cantidad)}</b> en {tienda(minimo(p).t).nombre}</p>
                  </div>
                  <Cantidad p={p} />
                </li>
              ))}
            </ul>
          </div>

          <section className="pt-14" aria-labelledby="t-uno">
            <h2 id="t-uno" className="titulo">Todo en un solo súper</h2>
            <p className="mt-2 max-w-[58ch] text-texto-2">La misma compra en cada uno, de la más conveniente a la más cara.</p>
            <ul className="sin-barra -mx-4 mt-2 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-4 pb-6 pt-5 md:mx-0 md:grid md:grid-cols-2 md:gap-y-9 md:px-0 xl:grid-cols-4">
              {planes.map((x, i) => <Boleta key={x.t} plan={x} orden={i} mejor={i === 0 && planes.length > 1} />)}
            </ul>
          </section>

          {par && <DosTiendas par={par} mejor={planes[0]} />}
        </>
      )}

      <Hoja abierta={borrando} alCerrar={() => setBorrando(false)} titulo={`¿Vaciar tu ${palabra}?`}>
        <p className="text-texto-2">Se quitan los {total} productos. No se puede deshacer.</p>
        <button type="button" className="boton mt-5 w-full !bg-rojo !text-white" onClick={() => { vaciar(); setBorrando(false); }}>Vaciar</button>
        <button type="button" className="boton boton-claro mt-2 w-full" onClick={() => setBorrando(false)}>Dejarla como está</button>
      </Hoja>
    </div>
  );
}

function Vacia({ alProbar }: { alProbar: () => void }) {
  const { catalogo, pais } = useCatalogo();
  const sugeridos = useMemo(() => estrellas(catalogo, 6), [catalogo]);
  return (
    <>
      <div className="flex flex-col items-start gap-6 rounded-xl bg-pared p-6 sm:flex-row sm:items-center md:p-9">
        <Justo tamano={96} contorno />
        <div>
          <p className="text-xl font-extrabold leading-tight [font-stretch:85%]">Está vacía</p>
          <p className="mt-1.5 max-w-[48ch] text-texto-2">Agrega lo que vas a comprar y te digo en qué súper te sale más barato, sumando todo.</p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Enlace a={`/${pais.id}/buscar`} rumbo="va-adelante" className="boton">Buscar productos</Enlace>
            <button type="button" onClick={alProbar} className="boton boton-claro">Probar con una compra de ejemplo</button>
          </div>
        </div>
      </div>
      <h2 className="titulo mb-6 mt-14">Para empezar</h2>
      <div className="repisa repisa-justa -mx-4 md:mx-0">{sugeridos.map((p) => <TarjetaProducto key={p.id} p={p} />)}</div>
    </>
  );
}

/** La respuesta que la persona vino a buscar, antes que cualquier detalle. */
function Respuesta({ planes, par, lineas, total }: { planes: PlanTienda[]; par: PlanDos | null; lineas: Linea[]; total: number }) {
  const { pais, catalogo } = useCatalogo();
  const mejor = planes[0];
  const completos = planes.filter((x) => !x.falta.length);
  const caro = completos.at(-1);
  const dif = caro && !mejor.falta.length ? caro.total - mejor.total : 0;
  const extra = par && par.falta.length <= mejor.falta.length && !mejor.falta.length ? mejor.total - par.total : 0;
  const [copiado, setCopiado] = useState<"si" | "no" | null>(null);
  const texto = textoParaCompartir(pais, lineas, mejor);
  const compartir = async () => {
    if (navigator.canShare?.({ text: texto })) {
      try {
        return await navigator.share({ text: texto });
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    // Sin menú para compartir se copia, y de inmediato: Safari solo lo permite dentro del mismo toque.
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado("si");
    } catch {
      setCopiado("no");
    }
  };
  return (
    <div>
      <div className="fleje !p-5" aria-live="polite">
        <p className="font-bold [font-stretch:90%]">{mejor.falta.length ? `Lo más completo: ${tienda(mejor.t).nombre}` : `Lo más barato: todo en ${tienda(mejor.t).nombre}`}</p>
        <Precio pais={pais} valor={mejor.total} rueda className="mt-3 text-[clamp(3.6rem,17vw,5rem)]" />
        <p className="mt-3 font-semibold leading-snug">
          {mejor.falta.length > 0 && <>Faltaría{mejor.falta.length > 1 ? "n" : ""} {mejor.falta.length} de {lineas.length} productos. </>}
          {dif > 0 && <>Ahorras <b className="font-black">{precio(pais, dif)}</b> frente a {tienda(caro!.t).nombre}.</>}
          {dif === 0 && !mejor.falta.length && completos.length > 1 && "En todos sale lo mismo."}
        </p>
        {extra > 0 && <p className="mt-3 border-t-[1.5px] border-dashed border-tinta/35 pt-3 font-semibold leading-snug">Repartiendo entre {tienda(par!.a).nombre} y {tienda(par!.b).nombre} bajas <b className="font-black">{precio(pais, extra)}</b> más.</p>}
      </div>
      <div className="mt-3 flex gap-2.5">
        <button type="button" className="boton flex-1 whitespace-nowrap" onClick={compartir}><Icono nombre="compartir" tamano={19} /> Compartir lista</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" className="boton boton-claro">WhatsApp</a>
      </div>
      <p role="status" className={copiado ? "sube mt-3 font-semibold" : "sr-only"}>{copiado === "si" ? "Lista copiada. Pégala en un mensaje." : copiado === "no" ? "No se pudo copiar. Prueba con WhatsApp." : ""}</p>
      <p className="mt-3 text-sm text-texto-2">{total} {total === 1 ? "unidad" : "unidades"}, precios del {fecha(pais, catalogo.leido)}. Precio Justo no vende: compras en el sitio o en el local de cada súper.</p>
    </div>
  );
}

function Boleta({ plan, orden, mejor }: { plan: PlanTienda; orden: number; mejor: boolean }) {
  const { pais } = useCatalogo();
  const t = tienda(plan.t);
  return (
    <li className="relative w-[82vw] max-w-[330px] shrink-0 snap-center md:w-auto md:max-w-none" style={{ filter: "drop-shadow(0 16px 14px rgb(var(--sombra) / .22))" }}>
      <div className="boleta" style={{ animation: `imprimir .7s ${orden * 110}ms var(--suave) both` }}>
        <h3 className="cartel text-center text-[2.1rem]">{t.nombre}</h3>
        <ul className="mt-4 border-t border-dashed border-tinta/40 pt-3 text-[0.9rem]">
          {plan.tiene.map(({ p, cantidad }) => {
            const x = precioEn(p, plan.t)!;
            return (
              <li key={p.id}>
                <a href={x.u} target="_blank" rel="noopener noreferrer" className="flex min-h-8 items-baseline justify-between gap-3 py-0.5 hover:underline">
                  <span className="min-w-0 truncate">{cantidad > 1 && <b>{cantidad} × </b>}{p.nombre}</span>
                  <b className="shrink-0 font-bold">{precio(pais, x.p * cantidad)}</b>
                </a>
              </li>
            );
          })}
          {plan.falta.map(({ p }) => (
            <li key={p.id} className="flex min-h-8 items-baseline justify-between gap-3 py-0.5 text-[#68706b]"><span className="min-w-0 truncate">{p.nombre}</span><span className="shrink-0">no está</span></li>
          ))}
        </ul>
        <p className="mt-3 flex items-end justify-between border-t border-dashed border-tinta/40 pt-4 font-bold">Total <Precio pais={pais} valor={plan.total} className="text-[2.3rem]" /></p>
      </div>
      {mejor && (
        <span aria-hidden="true" className="cartel pointer-events-none absolute -top-3.5 right-1.5 rounded-md border-[3px] border-rojo bg-white px-2.5 pb-1.5 pt-2 text-[1.25rem] leading-[0.86] text-rojo" style={{ "--giro": "11deg", animation: "estampar .5s .55s var(--suave) both" } as React.CSSProperties}>
          {plan.falta.length ? "Más completo" : "Más barato"}
        </span>
      )}
    </li>
  );
}

function DosTiendas({ par, mejor }: { par: PlanDos; mejor: PlanTienda }) {
  const { pais } = useCatalogo();
  const ahorra = mejor.falta.length ? 0 : mejor.total - par.total;
  if (ahorra <= 0 && par.falta.length >= mejor.falta.length) return null;
  const parte = (t: string, lineas: Linea[]) => (
    <div className="rounded-lg bg-pared p-5">
      <h3 className="flex items-baseline justify-between gap-3"><span className="text-xl font-extrabold [font-stretch:85%]">{tienda(t).nombre}</span><b>{precio(pais, lineas.reduce((a, l) => a + precioEn(l.p, t)!.p * l.cantidad, 0))}</b></h3>
      <ul className="mt-3 divide-y divide-linea">
        {lineas.map(({ p, cantidad }) => (
          <li key={p.id} className="flex items-baseline justify-between gap-3 py-2 text-[0.95rem]"><span className="min-w-0">{cantidad > 1 && <b>{cantidad} × </b>}{sinCortar(p.nombre)}</span><span className="shrink-0 font-semibold">{precio(pais, precioEn(p, t)!.p * cantidad)}</span></li>
        ))}
      </ul>
    </div>
  );
  return (
    <section className="pt-12" aria-labelledby="t-dos">
      <h2 id="t-dos" className="titulo">Si vas a dos</h2>
      <p className="mt-2 max-w-[60ch] text-texto-2">
        {ahorra > 0 ? <>Comprando cada cosa donde cuesta menos pagas <b className="text-texto">{precio(pais, par.total)}</b>: {precio(pais, ahorra)} menos que todo en {tienda(mejor.t).nombre}. Fíjate si el viaje vale la pena.</> : <>Así {par.falta.length ? "te faltan menos cosas" : "encuentras todo"}: pagas <b className="text-texto">{precio(pais, par.total)}</b>.</>}
      </p>
      <div className="mt-5 grid items-start gap-4 md:grid-cols-2">{parte(par.a, par.deA)}{parte(par.b, par.deB)}</div>
    </section>
  );
}
