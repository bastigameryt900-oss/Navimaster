import type { Precio, Producto } from "../tipos.ts";
import { claveMarca, marcaBonita, medida, mismaMedida, palabras, parecido, presentar } from "../texto.ts";
import type { OfertaCruda } from "./tipos.ts";

/** Un producto encontrado en vivo: no está en el catálogo, así que no tiene página propia. */
export type Hallazgo = Pick<Producto, "id" | "nombre" | "marca" | "medida" | "ean" | "precios"> & { foto: string };

/**
 * Junta las ofertas de varias tiendas que son el mismo producto: por código de barras y, si la tienda
 * no lo publica, por marca + tamaño + nombre. Ante la duda no junta: es mejor mostrar dos fichas
 * que comparar cosas distintas.
 */
export function juntar(ofertas: OfertaCruda[]): Hallazgo[] {
  const grupos: OfertaCruda[][] = [];
  const porClave = new Map<string, OfertaCruda[]>();
  const vivas = ofertas.filter((o) => o.disponible && o.precio > 0 && o.imagen?.startsWith("https://"));
  for (const o of vivas) {
    if (!o.ean) continue;
    const claves = [`ean:${o.ean}`, ...(o.ref ? [`ref:${o.ref}`] : [])];
    const g = claves.map((k) => porClave.get(k)).find(Boolean) ?? [];
    if (!g.length) grupos.push(g);
    claves.forEach((k) => porClave.set(k, g));
    const misma = g.findIndex((x) => x.tienda === o.tienda);
    if (misma < 0) g.push(o);
    else if (o.precio < g[misma].precio) g[misma] = o;
  }
  for (const o of vivas) {
    if (o.ean) continue;
    const m = medida(o.nombre);
    const suyas = palabras(o.nombre, o.marca);
    const g = grupos.find((x) => {
      const r = x[0];
      if (x.some((y) => y.tienda === o.tienda) || claveMarca(r.marca) !== claveMarca(o.marca)) return false;
      const mr = medida(r.nombre);
      if (!mismaMedida(mr, m) || (mr && m && mr.pack !== m.pack)) return false;
      const { nota, sobran } = parecido(palabras(r.nombre, r.marca), suyas);
      return !sobran.length && nota >= 0.45 && o.precio > r.precio * 0.45 && o.precio < r.precio * 2.2;
    });
    if (g) g.push(o);
    else grupos.push([o]);
  }
  return grupos.map((g) => {
    const r = g.find((o) => o.ean) ?? g[0];
    const precios: Precio[] = g.map((o) => ({ t: o.tienda, p: o.precio, n: o.precioNormal, u: o.url, s: o.id, m: o.ean ? ("ean" as const) : ("nombre" as const) })).sort((a, b) => a.p - b.p);
    return { id: r.ean ?? `${r.tienda}-${r.id}`, nombre: presentar(r.nombre, r.marca).trim(), marca: marcaBonita(r.marca), medida: medida(r.nombre), ean: r.ean, foto: r.imagen!, precios };
  });
}
