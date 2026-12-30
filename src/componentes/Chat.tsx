"use client";

import { useEffect, useRef, useState } from "react";
import { ganadoras, minimo } from "@/lib/calculos";
import { useCanasta } from "@/lib/canasta";
import { useCatalogo } from "@/lib/contexto";
import { lista, sinCortar } from "@/lib/formato";
import { borrarCharla, guardarBorrador, leerBorrador, preguntar, useCharla, type Mensaje } from "@/lib/justo/charla";
import { LARGO_MAXIMO } from "@/lib/justo/reglas";
import type { Accion } from "@/lib/justo/tipos";
import { Enlace } from "@/lib/nav";
import { cerrar, tomarPregunta } from "@/lib/panel";
import { tienda } from "@/lib/paises";
import type { Producto } from "@/lib/tipos";
import { volarACanasta } from "@/lib/volar";
import { Foto } from "./Foto";
import { Icono } from "./Iconos";
import { Justo } from "./Justo";
import { Precio } from "./Precio";

/** Lo único que se interpreta es **negrita**; el resto es texto tal cual. */
const Texto = ({ children }: { children: string }) => <>{children.split("**").map((x, i) => (i % 2 ? <b key={i} className="font-extrabold">{x}</b> : x))}</>;

function Fila({ p }: { p: Producto }) {
  const { pais } = useCatalogo();
  return (
    <li>
      <Enlace a={`/${pais.id}/producto/${p.id}`} rumbo="va-adelante" onClick={cerrar} className="flex items-center gap-3 rounded-md py-1.5 pr-1 hover:bg-pared">
        <span className="h-14 w-14 shrink-0 rounded-md bg-pared p-1.5"><Foto pais={pais.id} p={p} tamano={56} className="h-full w-full object-contain" /></span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[0.9rem] font-semibold leading-tight">{sinCortar(p.nombre)}</span>
          <span className="mt-0.5 block truncate text-[0.8rem] text-texto-2">{lista(ganadoras(p.precios).map((t) => tienda(t).nombre))}</span>
        </span>
        <span className="flex shrink-0 rounded-[3px] bg-amarillo px-2 pb-1.5 pt-2 text-[1.3rem] text-tinta"><Precio pais={pais} valor={minimo(p).p} /></span>
      </Enlace>
    </li>
  );
}

/** Los botones los aprieta la persona: Justo propone, nunca actúa. */
function Boton({ a }: { a: Accion }) {
  const { pais, porId } = useCatalogo();
  const { items, sumar } = useCanasta(pais.id);
  const [hecho, setHecho] = useState(false);
  if (a.tipo === "ir") return <Enlace a={a.a} rumbo="va-adelante" onClick={cerrar} className="ficha">{a.texto} <Icono nombre="derecha" tamano={16} /></Enlace>;
  if (a.tipo === "abrir") return <a href={a.url} target="_blank" rel="noopener noreferrer" className="ficha">{a.texto} <Icono nombre="afuera" tamano={15} /></a>;
  if (hecho) return <Enlace a={`/${pais.id}/canasta`} rumbo="va-adelante" onClick={cerrar} className="ficha"><Icono nombre="listo" tamano={16} strokeWidth={3} /> Agregado. Ver mi {pais.palabras.canasta}</Enlace>;
  return (
    <button
      type="button"
      className="ficha ficha-fuerte"
      onClick={() => {
        for (const id of a.ids) if (porId.has(id) && !items[id]) sumar(id);
        volarACanasta(null);
        setHecho(true);
      }}
    >
      <Icono nombre="mas" tamano={16} strokeWidth={3} /> {a.texto}
    </button>
  );
}

function Burbuja({ m }: { m: Mensaje }) {
  const { porId } = useCatalogo();
  if (m.de === "yo") return <li className="sube ml-auto max-w-[85%] rounded-lg rounded-br-[3px] px-4 py-2.5 font-medium" style={{ background: "var(--marca-fondo)", color: "var(--marca-texto)" }}><span className="sr-only">Tú: </span>{m.texto}</li>;
  const productos = m.productos.flatMap((id) => porId.get(id) ?? []);
  return (
    <li className="sube">
      <p className="text-[1.02rem] leading-relaxed"><span className="sr-only">Justo: </span><Texto>{m.texto}</Texto></p>
      {productos.length > 0 && <ul className="mt-2">{productos.slice(0, 8).map((p) => <Fila key={p.id} p={p} />)}</ul>}
      {m.acciones.length > 0 && <div className="mt-2.5 flex flex-wrap gap-2">{m.acciones.map((a) => <Boton key={a.texto} a={a} />)}</div>}
    </li>
  );
}

export function Chat() {
  const { catalogo, pais } = useCatalogo();
  const { items } = useCanasta(pais.id);
  const { mensajes, pensando } = useCharla(pais.id);
  const [texto, setTextoVisible] = useState(leerBorrador);
  const setTexto = (x: string) => {
    guardarBorrador(x);
    setTextoVisible(x);
  };
  const final = useRef<HTMLDivElement>(null);
  const caja = useRef<HTMLTextAreaElement>(null);
  const enviar = (x: string) => void preguntar(catalogo, pais, items, x);

  const alAbrir = useRef(enviar);
  useEffect(() => {
    const pregunta = tomarPregunta();
    if (pregunta) alAbrir.current(pregunta);
    // Con mouse conviene escribir de inmediato; en el teléfono el teclado taparía las sugerencias.
    else if (matchMedia("(pointer: fine)").matches) caja.current?.focus();
  }, []);
  useEffect(() => {
    if (mensajes.length) final.current?.scrollIntoView({ block: "end", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [mensajes.length, pensando]);

  const mandar = () => {
    if (!texto.trim() || pensando) return;
    enviar(texto);
    setTexto("");
  };
  const sugerencias = [`¿Dónde sale menos mi ${pais.palabras.canasta}?`, "¿Qué conviene comprar hoy?", "Arma una compra con leche, arroz y huevos", "¿Qué súper es más barato?"];
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 pt-2">
        {mensajes.length === 0 && (
          <div className="flex flex-col items-start pt-3">
            <p className="text-[1.6rem] font-extrabold leading-tight [font-stretch:82%]">¿Qué necesitas comprar?</p>
            <p className="mt-1.5 text-texto-2">Dime un producto, una lista o cuánta plata tienes. Te digo dónde rinde más.</p>
            <ul className="mt-5 flex flex-col items-start gap-2">
              {sugerencias.map((s) => <li key={s}><button type="button" onClick={() => enviar(s)} className="ficha whitespace-normal text-left">{s}</button></li>)}
            </ul>
          </div>
        )}
        <ol role="log" aria-label="Conversación con Justo" aria-live="polite" className="flex flex-col gap-5">{mensajes.map((m) => <Burbuja key={m.id} m={m} />)}</ol>
        {pensando && <p className="mt-5 flex items-center gap-2 text-texto-2" role="status"><Justo tamano={38} estado="pensando" /> Comparando precios…</p>}
        <div ref={final} className="h-px" />
      </div>
      <form
        className="border-t border-linea bg-panel px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          mandar();
        }}
      >
        <div className="flex items-end gap-2 rounded-lg py-1 pl-4 pr-1.5 focus-within:shadow-[inset_0_0_0_2px_var(--texto)]" style={{ boxShadow: "inset 0 0 0 1.5px var(--linea)" }}>
          <textarea
            ref={caja}
            value={texto}
            rows={1}
            maxLength={LARGO_MAXIMO}
            enterKeyHint="send"
            aria-label="Tu pregunta para Justo"
            placeholder="Escribe un producto o una lista"
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
              e.preventDefault();
              mandar();
            }}
            className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base leading-snug outline-none placeholder:text-texto-2/80"
          />
          <button type="submit" disabled={!texto.trim() || pensando} aria-label="Enviar" className="grid h-11 w-11 shrink-0 place-items-center rounded-md transition-opacity disabled:opacity-35" style={{ background: "var(--marca-fondo)", color: "var(--marca-texto)" }}><Icono nombre="enviar" tamano={20} /></button>
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-[0.78rem] leading-snug text-texto-2">
          <span className="flex-1">Asistente automático. No compra, no vende ni acepta tratos. No le des datos personales.</span>
          {mensajes.length > 0 && <button type="button" onClick={() => borrarCharla(pais.id)} className="-my-2 shrink-0 px-1 py-2 font-semibold text-texto underline underline-offset-2">Borrar</button>}
        </p>
      </form>
    </>
  );
}
