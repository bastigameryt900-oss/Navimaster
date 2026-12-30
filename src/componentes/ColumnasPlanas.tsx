import type { Cuadro } from "./3d/EscenaPrecios";

/**
 * La misma idea que la escena 3D, en HTML: se ve al instante mientras carga el 3D
 * y se queda si el teléfono no puede con él.
 */
export function ColumnasPlanas({ cuadro }: { cuadro: Cuadro }) {
  const maximo = Math.max(...cuadro.columnas.map((c) => c.valor ?? 0));
  const largo = Math.max(...cuadro.columnas.map((c) => c.texto.length));
  return (
    <div className="flex h-full items-end justify-center px-[7%] pb-[9%]" aria-hidden="true">
      <div className="relative w-full max-w-[520px]">
        <div className="flex items-end justify-center gap-[3.500%] px-[4%]" style={{ height: "clamp(230px, 56vw, 330px)" }}>
          {cuadro.columnas.map((c) => (
            <div key={c.t} className="flex h-full min-w-0 flex-1 flex-col justify-end">
              {c.gana && c === cuadro.columnas.find((x) => x.gana) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cuadro.foto} alt="" width={384} height={384} fetchPriority="high" className="mx-auto min-h-0 w-[118%] max-w-none flex-1 self-center object-contain object-bottom drop-shadow-[0_8px_8px_rgb(0_0_0/.25)]" />
              )}
              <div className={`shrink-0 rounded-t-md pt-2 text-center transition-[height] duration-500 ${c.gana ? "bg-tinta dark:bg-amarillo" : "bg-white"}`} style={{ height: c.valor === null ? 10 : `${(c.valor / maximo) * 62}%`, boxShadow: "14px 18px 26px -14px rgb(0 0 0 / .35)" }}>
                {c.valor !== null && (
                  <span className={`precio mx-1 inline-flex justify-center rounded-[3px] px-1.5 pb-1.5 pt-2 ${largo > 6 ? "text-[clamp(.9rem,4vw,1.4rem)]" : "text-[clamp(1.15rem,6vw,1.95rem)]"} ${c.gana ? "bg-amarillo text-tinta" : "text-tinta"}`}>
                    <span className="simbolo">{c.simbolo}</span>{c.texto}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-[3.500%] rounded-[4px] bg-tinta px-[4%] py-2 text-center text-[clamp(.68rem,3vw,.95rem)] font-extrabold text-white shadow-[0_18px_26px_-14px_rgb(0_0_0/.5)] [font-stretch:80%] dark:bg-[#0c0e0c]">
          {cuadro.columnas.map((c) => <span key={c.t} className="min-w-0 flex-1 truncate">{c.nombre}</span>)}
        </div>
      </div>
    </div>
  );
}
