import type { Pais } from "@/lib/paises";
import { buscarEn, FUENTES } from "@/lib/tiendas/fuentes";
import { juntar, type Hallazgo } from "@/lib/tiendas/juntar";
import type { OfertaCruda } from "@/lib/tiendas/tipos";
import { buscarVtex, releerVtex } from "@/lib/tiendas/vtex";
import { buscarProductos } from "@/lib/buscar";
import type { Precio, Producto } from "@/lib/tipos";

const PLAZO = 9_000;
const conPlazo = <T,>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error("plazo")), PLAZO))]);

/** Vuelve a leer el precio de un producto del catálogo en todas sus tiendas a la vez. */
export async function releer(pais: Pais, p: Producto): Promise<{ precios: Precio[]; sinRespuesta: string[] }> {
  const fuentes = FUENTES[pais.id];
  const leidos = await Promise.all(
    p.precios.map(async (x): Promise<{ x: Precio; nuevo: Precio | null }> => {
      const f = fuentes.find((y) => y.tienda === x.t);
      if (!f) return { x, nuevo: null };
      try {
        const ofertas = await conPlazo(f.plataforma === "vtex" ? releerVtex(f, [x.s]) : buscarEn(f, p.nombre.split(",")[0]));
        const o = ofertas.find((y) => y.id === x.s && y.disponible);
        return { x, nuevo: o ? { ...x, p: o.precio, n: o.precioNormal, u: o.url } : null };
      } catch {
        return { x, nuevo: null };
      }
    }),
  );
  return {
    precios: leidos.map(({ x, nuevo }) => nuevo ?? x).sort((a, b) => a.p - b.p),
    sinRespuesta: leidos.filter(({ nuevo }) => !nuevo).map(({ x }) => x.t),
  };
}

/** Pregunta a todas las tiendas del país por algo que no está en el catálogo. */
export async function buscarEnVivo(pais: Pais, q: string): Promise<{ hallazgos: Hallazgo[]; sinRespuesta: string[] }> {
  const sinRespuesta: string[] = [];
  const ean = /^\d{8,14}$/.test(q) ? q.replace(/^0+/, "") : null;
  const porTienda = await Promise.all(
    FUENTES[pais.id].map(async (f): Promise<OfertaCruda[]> => {
      try {
        const ofertas = await conPlazo(ean && f.plataforma === "vtex" ? buscarVtex(f, "", 5, ean) : buscarEn(f, q));
        return (ean ? ofertas.filter((o) => o.ean === ean) : ofertas).slice(0, 24);
      } catch {
        sinRespuesta.push(f.tienda);
        return [];
      }
    }),
  );
  const juntos = juntar(porTienda.flat());
  if (ean) return { hallazgos: juntos, sinRespuesta };
  // Los buscadores de las tiendas mezclan cosas que no calzan: se ordena con el buscador propio y se descarta el resto.
  const orden = buscarProductos(juntos.map((h) => ({ ...h, cat: "despensa" as const, popular: h.precios.length })), q).map((p) => p.id);
  const hallazgos = juntos.filter((h) => orden.includes(h.id)).sort((a, b) => b.precios.length - a.precios.length || orden.indexOf(a.id) - orden.indexOf(b.id));
  return { hallazgos: hallazgos.slice(0, 24), sinRespuesta };
}
