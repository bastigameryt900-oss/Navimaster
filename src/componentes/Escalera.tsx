"use client";

import { useState } from "react";
import { useAnotados } from "@/lib/canasta";
import { useCatalogo } from "@/lib/contexto";
import { fecha, porMedida, precio } from "@/lib/formato";
import { sinPrecios, tienda } from "@/lib/paises";
import type { Precio as DatoPrecio, Producto } from "@/lib/tipos";
import { Hoja } from "./Hoja";
import { Icono } from "./Iconos";
import { Precio } from "./Precio";

type Fila = { t: string; p: number; u: string; nota: string | null; mia: boolean };

/** Todas las tiendas de la más barata a la más cara, con una barra proporcional al precio. */
export function Escalera({ p, precios, rueda }: { p: Producto; precios: DatoPrecio[]; rueda: boolean }) {
  const { pais } = useCatalogo();
  const { todos, anotar } = useAnotados(pais.id);
  const [anotando, setAnotando] = useState<string | null>(null);
  const mios = todos[p.id] ?? {};
  const cerradas = sinPrecios(pais);
  const filas: Fila[] = [
    ...precios.map((x) => ({ t: x.t, p: x.p, u: x.u, nota: x.n ? `Antes ${precio(pais, x.n)}` : null, mia: false })),
    ...cerradas.filter((t) => mios[t.id]).map((t) => ({ t: t.id, p: mios[t.id].p, u: t.buscar(p.nombre), nota: `Lo anotaste el ${fecha(pais, mios[t.id].cuando)}`, mia: true })),
  ].sort((a, b) => a.p - b.p);
  const [menor, mayor] = [filas[0].p, filas[filas.length - 1].p];
  const faltan = cerradas.filter((t) => !mios[t.id]);
  const noEsta = pais.tiendas.filter((t) => t.estado === "con-precios" && !precios.some((x) => x.t === t.id));

  return (
    <div>
      <ol className="divide-y divide-linea border-y border-linea">
        {filas.map((f, i) => {
          const gana = f.p === menor;
          return (
            <li key={f.t} className="relative py-3">
              <div className="grid grid-cols-[1fr_auto] items-center gap-x-4">
                <a href={f.u} target="_blank" rel="noopener noreferrer" className="group inline-flex min-h-7 items-center gap-1.5 text-[1.05rem] font-bold after:absolute after:inset-0 after:content-['']">
                  {tienda(f.t).nombre}
                  <Icono nombre="afuera" tamano={15} className="text-texto-2 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
                <span className={`flex ${gana ? "rounded-[3px] bg-amarillo px-2 pb-1.5 pt-2 text-tinta" : "px-2"} text-[1.6rem]`}><Precio pais={pais} valor={f.p} rueda={rueda} /></span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <span className="block h-[10px] flex-1" aria-hidden="true">
                  <span className="block h-full origin-left rounded-r-[4px] [animation:crecer_.7s_var(--suave)_both]" style={{ width: `${(f.p / mayor) * 100}%`, background: gana ? "var(--texto)" : "var(--barra)", animationDelay: `${i * 80}ms` }} />
                </span>
                <span className="w-24 shrink-0 text-right text-sm font-semibold text-texto-2">{gana ? (filas.filter((x) => x.p === menor).length > 1 ? "Empate" : "Más barato") : `+${precio(pais, f.p - menor)}`}</span>
              </div>
              {(f.nota || porMedida(pais, f.p, p.medida)) && (
                <p className="mt-1.5 text-[0.84rem] text-texto-2">{[porMedida(pais, f.p, p.medida), f.nota].filter(Boolean).join(" · ")}</p>
              )}
              {f.mia && <button type="button" onClick={() => setAnotando(f.t)} className="relative z-1 mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold underline underline-offset-4"><Icono nombre="lapiz" tamano={15} /> Cambiar</button>}
            </li>
          );
        })}
      </ol>
      {noEsta.length > 0 && (
        <p className="mt-3 text-sm text-texto-2">
          No lo encontramos en {noEsta.map((t, i) => <span key={t.id}>{i ? " ni en " : ""}<a href={t.buscar(p.nombre)} target="_blank" rel="noopener noreferrer" className="font-semibold text-texto underline underline-offset-4">{t.nombre}</a></span>)}.
        </p>
      )}
      {faltan.length > 0 && (
        <div className="mt-6">
          <h3 className="font-bold">¿Y en los demás?</h3>
          <p className="mt-1 text-sm text-texto-2">No dejan leer sus precios de forma automática. Míralo tú y anótalo: entra a la comparación.</p>
          <ul className="mt-3 flex flex-col gap-1.5">
            {faltan.map((t) => (
              <li key={t.id} className="flex items-center gap-2">
                <a href={t.buscar(p.nombre)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 flex-1 items-center gap-1.5 font-bold">{t.nombre} <Icono nombre="afuera" tamano={15} className="text-texto-2" /></a>
                <button type="button" onClick={() => setAnotando(t.id)} className="ficha"><Icono nombre="lapiz" tamano={16} /> Anotar precio</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Hoja abierta={anotando !== null} alCerrar={() => setAnotando(null)} titulo={anotando ? `Precio en ${tienda(anotando).nombre}` : ""}>
        {anotando && (
          <form
            className="pb-2"
            onSubmit={(e) => {
              e.preventDefault();
              const crudo = String(new FormData(e.currentTarget).get("valor") ?? "");
              const { miles, decimal } = pais.moneda;
              const valor = Number(crudo.replaceAll(miles, "").replace(decimal, ".").replace(/[^\d.]/g, ""));
              anotar(p.id, anotando, Number.isFinite(valor) && valor > 0 ? valor : null);
              setAnotando(null);
            }}
          >
            <label className="block">
              <span className="text-texto-2">{p.nombre}</span>
              <span className="mt-3 flex h-15 items-center gap-2 rounded-lg px-4 text-2xl font-extrabold" style={{ boxShadow: "inset 0 0 0 2px var(--texto)" }}>
                {pais.moneda.simbolo.trim()}
                <input name="valor" inputMode={pais.moneda.decimales ? "decimal" : "numeric"} autoFocus autoComplete="off" defaultValue={mios[anotando]?.p ?? ""} aria-label="Precio que viste" className="h-full min-w-0 flex-1 bg-transparent outline-none" />
              </span>
            </label>
            <p className="mt-3 text-sm text-texto-2">Queda guardado solo en este dispositivo.</p>
            <button type="submit" className="boton mt-4 w-full">Guardar precio</button>
            {mios[anotando] && <button type="button" onClick={() => { anotar(p.id, anotando, null); setAnotando(null); }} className="boton boton-claro mt-2 w-full">Borrar</button>}
          </form>
        )}
      </Hoja>
    </div>
  );
}
