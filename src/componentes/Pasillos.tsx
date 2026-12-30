"use client";

import { useEffect, useMemo, useRef } from "react";
import { ahorroPct } from "@/lib/calculos";
import { useCatalogo } from "@/lib/contexto";
import { rutaFoto } from "@/lib/fotos";
import { Enlace } from "@/lib/nav";
import { CATEGORIAS } from "@/lib/paises";

/** Los letreros colgantes de los pasillos: se mecen cuando se desliza la página o la fila. */
export function Pasillos() {
  const { catalogo, pais } = useCatalogo();
  const fila = useRef<HTMLUListElement>(null);
  const letreros = useMemo(
    () =>
      CATEGORIAS.map((c) => {
        const suyos = catalogo.productos.filter((p) => p.cat === c.id);
        const foto = [...suyos].sort((a, b) => b.popular + ahorroPct(b) - a.popular - ahorroPct(a))[0];
        return { ...c, cuantos: suyos.length, foto };
      }).filter((c) => c.cuantos),
    [catalogo],
  );

  useEffect(() => {
    const ul = fila.current;
    if (!ul || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let [angulo, velocidad, y, x, cuadro] = [0, 0, scrollY, ul.scrollLeft, 0];
    const paso = () => {
      const [ny, nx] = [scrollY, ul.scrollLeft];
      velocidad += Math.max(-26, Math.min(26, (nx - x) * 0.5 + (ny - y) * 0.16)) * 0.09;
      [y, x] = [ny, nx];
      velocidad += -angulo * 0.045;
      velocidad *= 0.955;
      angulo += velocidad;
      ul.style.setProperty("--vaiven", angulo.toFixed(2));
      cuadro = Math.abs(angulo) + Math.abs(velocidad) > 0.02 ? requestAnimationFrame(paso) : 0;
    };
    const empujar = () => {
      if (!cuadro) cuadro = requestAnimationFrame(paso);
    };
    addEventListener("scroll", empujar, { passive: true });
    ul.addEventListener("scroll", empujar, { passive: true });
    return () => {
      removeEventListener("scroll", empujar);
      ul.removeEventListener("scroll", empujar);
      cancelAnimationFrame(cuadro);
    };
  }, []);

  return (
    <nav aria-label="Pasillos">
      <ul ref={fila} className="sin-barra flex snap-x gap-3 overflow-x-auto overscroll-x-contain px-4 pb-6 md:px-7 xl:justify-center">
        {letreros.map((c, i) => (
          <li key={c.id} className="snap-start scroll-ml-4" style={{ "--fase": i % 2 ? 1 : 0.8 } as React.CSSProperties}>
            <Enlace a={`/${pais.id}/buscar?pasillo=${c.id}`} rumbo="va-adelante" className="letrero group" draggable={false}>
              <span className="relative flex h-[128px] flex-col justify-between overflow-hidden rounded-[5px] bg-tinta p-3.5 text-white ring-1 ring-white/10 transition-colors group-hover:bg-amarillo group-hover:text-tinta">
                <span className="cartel relative z-1 max-w-[8ch] text-[1.65rem] leading-[0.92]">{c.nombre}</span>
                <span className="relative z-1 text-[0.8rem] font-semibold opacity-80">{c.cuantos} productos</span>
                {c.foto && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={rutaFoto(pais.id, c.foto.id)} alt="" width={96} height={96} loading="lazy" draggable={false} className="absolute -bottom-3 -right-3 h-[92px] w-[92px] object-contain drop-shadow-[0_4px_6px_rgb(0_0_0/.45)] transition-transform duration-300 group-hover:-translate-y-2 group-hover:-rotate-6 group-hover:scale-110" />
                )}
              </span>
            </Enlace>
          </li>
        ))}
      </ul>
    </nav>
  );
}
