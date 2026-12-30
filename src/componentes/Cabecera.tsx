"use client";

import { useCanasta } from "@/lib/canasta";
import { useCatalogo } from "@/lib/contexto";
import { Enlace, useRuta } from "@/lib/nav";
import { abrir } from "@/lib/panel";
import { cambiarTema } from "@/lib/tema";
import { Bandera } from "./Bandera";
import { Icono, type NombreIcono } from "./Iconos";
import { Justo } from "./Justo";
import { Logo } from "./Logo";

const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function Cabecera() {
  const { pais } = useCatalogo();
  const { total } = useCanasta(pais.id);
  const ruta = useRuta();
  const enlaces: [string, string][] = [
    [`/${pais.id}/buscar`, "Pasillos"],
    [`/${pais.id}/supermercados`, "Supermercados"],
  ];
  return (
    <header className="sticky top-0 z-40 bg-campo text-sobre-campo" style={{ viewTransitionName: "cabecera" }}>
      <a href="#contenido" className="boton absolute left-3 top-2 -translate-y-24 focus:translate-y-0">Saltar al contenido</a>
      <div className="envoltura flex h-15 items-center gap-2 md:h-17">
        <Enlace a={`/${pais.id}`} rumbo="va-atras" aria-label="Precio Justo, inicio" className="mr-auto rounded-md md:mr-6"><Logo /></Enlace>
        <nav aria-label="Principal" className="mr-auto hidden items-center gap-1 lg:flex">
          {enlaces.map(([a, texto]) => (
            <Enlace key={a} a={a} aria-current={ruta === a ? "page" : undefined} className="rounded-md px-3.5 py-2.5 font-bold [font-stretch:92%] underline-offset-[6px] decoration-[3px] hover:underline aria-[current=page]:underline">{texto}</Enlace>
          ))}
        </nav>
        <button type="button" onClick={() => abrir("paises")} className="flex min-h-11 items-center gap-2 rounded-md px-2.5 font-bold [font-stretch:92%] hover:bg-black/8" aria-label={`País: ${pais.nombre}. Cambiar`}>
          <Bandera pais={pais.id} />
          <span className="hidden sm:inline">{pais.nombre}</span>
        </button>
        <button type="button" onClick={(e) => cambiarTema(e.currentTarget.getBoundingClientRect())} className="redondo hover:bg-black/8" aria-label="Cambiar entre tema claro y oscuro">
          <Icono nombre="luna" className="oscuro:hidden" />
          <Icono nombre="sol" className="hidden oscuro:block" />
        </button>
        <Enlace a={`/${pais.id}/canasta`} rumbo="va-adelante" data-canasta className="boton hidden min-h-11 lg:inline-flex" aria-label={`${mayuscula(pais.palabras.canasta)}, ${total} productos`}>
          <Icono nombre="canasta" /> {mayuscula(pais.palabras.canasta)}
          {total > 0 && <span className="-mr-1.5 grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-sm font-black tabular-nums" style={{ background: "var(--marca-texto)", color: "var(--marca-fondo)" }}>{total}</span>}
        </Enlace>
      </div>
    </header>
  );
}

/** Barra de abajo en el celular: todo queda al alcance del pulgar. */
export function BarraInferior() {
  const { pais } = useCatalogo();
  const { total } = useCanasta(pais.id);
  const ruta = useRuta();
  const base = `/${pais.id}`;
  const lugar = (a: string, icono: NombreIcono, texto: string, extra?: { cuenta?: number }) => {
    const aqui = a === base ? ruta === base : ruta.startsWith(a);
    return (
      <Enlace a={a} aria-current={aqui ? "page" : undefined} data-canasta={extra ? "" : undefined} className="relative flex flex-1 flex-col items-center justify-center gap-0.5 pt-1.5 text-[0.7rem] font-semibold text-texto-2 aria-[current=page]:text-texto">
        <span className="relative grid h-7 w-12 place-items-center rounded-full transition-colors [[aria-current=page]>&]:bg-amarillo [[aria-current=page]>&]:text-tinta">
          <Icono nombre={icono} tamano={21} />
          {!!extra?.cuenta && <b className="absolute -right-0.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-rojo px-1 text-[0.72rem] font-black text-white tabular-nums">{extra.cuenta}</b>}
        </span>
        {texto}
      </Enlace>
    );
  };
  return (
    <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-40 border-t border-linea bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden" style={{ viewTransitionName: "barra-inferior" }}>
      <div className="mx-auto flex h-16 max-w-md items-stretch px-1">
        {lugar(base, "casa", "Inicio")}
        {lugar(`${base}/buscar`, "buscar", "Buscar")}
        <button type="button" onClick={() => abrir("chat")} className="relative flex flex-1 flex-col items-center justify-end pb-[9px] text-[0.7rem] font-semibold" aria-label="Pregúntale a Justo">
          <span className="absolute -top-5 grid h-15 w-15 place-items-center rounded-full bg-tinta ring-4 ring-panel transition-transform active:scale-92"><Justo tamano={40} /></span>
          Justo
        </button>
        {lugar(`${base}/canasta`, "canasta", mayuscula(pais.palabras.canasta), { cuenta: total })}
        {lugar(`${base}/supermercados`, "tienda", "Súper")}
      </div>
    </nav>
  );
}

export function BotonJusto() {
  return (
    <button type="button" onClick={() => abrir("chat")} aria-label="Pregúntale a Justo" className="group fixed bottom-7 right-7 z-40 hidden items-center gap-3 rounded-full bg-tinta py-2 pl-2.5 pr-6 font-bold text-white shadow-[0_16px_34px_-14px_rgb(0_0_0/.8)] ring-1 ring-white/12 transition-transform hover:-translate-y-1 lg:flex" style={{ viewTransitionName: "barra-inferior" }}>
      <span className="transition-transform duration-300 group-hover:-rotate-12"><Justo tamano={48} /></span>
      Pregúntale a Justo
    </button>
  );
}
