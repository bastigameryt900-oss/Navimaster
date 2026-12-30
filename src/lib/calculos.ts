import type { Catalogo, Precio, Producto } from "./tipos.ts";

export const minimo = (p: Producto) => p.precios[0];
export const maximo = (p: Producto) => p.precios[p.precios.length - 1];
/** Plata que se ahorra comprando en la tienda más barata y no en la más cara. */
export const ahorro = (p: Producto) => maximo(p).p - minimo(p).p;
export const ahorroPct = (p: Producto) => (maximo(p).p ? ahorro(p) / maximo(p).p : 0);
/** Todas las tiendas que empatan con el precio más bajo. */
export const ganadoras = (precios: Precio[]) => precios.filter((x) => x.p === precios[0]?.p).map((x) => x.t);
export const precioEn = (p: Producto, tienda: string) => p.precios.find((x) => x.t === tienda);

/** El producto que pone la foto en el letrero de su pasillo: buscado y con buena diferencia de precio. */
export const caraDe = (productos: Producto[]): Producto | undefined => [...productos].sort((a, b) => b.popular + ahorroPct(b) - a.popular - ahorroPct(a))[0];

/**
 * Productos estrella: donde más conviene comparar. Tienen que estar en casi todas las tiendas
 * y no se repite más de dos veces el mismo pasillo ni la misma marca.
 */
export function estrellas(c: Catalogo, cuantas: number): Producto[] {
  const minTiendas = Math.min(3, c.tiendas.length);
  const orden = c.productos
    .filter((p) => p.precios.length >= minTiendas)
    .map((p) => ({ p, nota: ahorroPct(p) * (0.7 + 0.3 * (p.precios.length / c.tiendas.length)) + p.popular * 0.02 }))
    .sort((a, b) => b.nota - a.nota)
    .map((x) => x.p);
  const porCat = new Map<string, number>();
  const porMarca = new Map<string, number>();
  const salida: Producto[] = [];
  for (const tope of [2, 4, 99]) {
    for (const p of orden) {
      if (salida.length >= cuantas) return salida;
      if (salida.includes(p)) continue;
      if ((porCat.get(p.cat) ?? 0) >= tope || (p.marca && (porMarca.get(p.marca) ?? 0) >= Math.ceil(tope / 2))) continue;
      porCat.set(p.cat, (porCat.get(p.cat) ?? 0) + 1);
      porMarca.set(p.marca, (porMarca.get(p.marca) ?? 0) + 1);
      salida.push(p);
    }
  }
  return salida;
}

/** Productos que están en todas las tiendas: la única forma justa de comparar tiendas entre sí. */
export const comunes = (c: Catalogo) => c.productos.filter((p) => p.precios.length === c.tiendas.length);

export type FilaTienda = { t: string; total: number; gana: number; solo: number; de: number };

/** Cuánto cuesta la misma canasta en cada tienda y cuántas veces es la más barata. */
export function ranking(c: Catalogo): { productos: number; filas: FilaTienda[] } {
  const base = comunes(c);
  const filas = c.tiendas.map((t) => {
    const suyos = c.productos.filter((p) => precioEn(p, t));
    const gana = suyos.filter((p) => precioEn(p, t)!.p === minimo(p).p);
    return {
      t,
      total: base.reduce((a, p) => a + precioEn(p, t)!.p, 0),
      gana: gana.length,
      solo: gana.filter((p) => ganadoras(p.precios).length === 1).length,
      de: suyos.length,
    };
  });
  return { productos: base.length, filas: filas.sort((a, b) => a.total - b.total) };
}

export type Linea = { p: Producto; cantidad: number };
export type PlanTienda = { t: string; total: number; tiene: Linea[]; falta: Linea[] };
export type PlanDos = { a: string; b: string; total: number; deA: Linea[]; deB: Linea[]; falta: Linea[] };

const costo = (l: Linea, t: string) => (precioEn(l.p, t)?.p ?? Infinity) * l.cantidad;

/** Toda la canasta en una sola tienda. Primero las que tienen todo, después por precio. */
export function planesPorTienda(tiendas: string[], lineas: Linea[]): PlanTienda[] {
  return tiendas
    .map((t) => {
      const tiene = lineas.filter((l) => precioEn(l.p, t));
      return { t, tiene, falta: lineas.filter((l) => !precioEn(l.p, t)), total: tiene.reduce((a, l) => a + costo(l, t), 0) };
    })
    .sort((x, y) => x.falta.length - y.falta.length || x.total - y.total);
}

/** La mejor forma de repartir la canasta entre dos tiendas. */
export function mejorPar(tiendas: string[], lineas: Linea[]): PlanDos | null {
  let mejor: PlanDos | null = null;
  for (let i = 0; i < tiendas.length; i++)
    for (let j = i + 1; j < tiendas.length; j++) {
      const plan: PlanDos = { a: tiendas[i], b: tiendas[j], total: 0, deA: [], deB: [], falta: [] };
      for (const l of lineas) {
        const [ca, cb] = [costo(l, plan.a), costo(l, plan.b)];
        if (ca === Infinity && cb === Infinity) plan.falta.push(l);
        else if (ca <= cb) {
          plan.deA.push(l);
          plan.total += ca;
        } else {
          plan.deB.push(l);
          plan.total += cb;
        }
      }
      if (!plan.deA.length || !plan.deB.length) continue;
      if (!mejor || plan.falta.length < mejor.falta.length || (plan.falta.length === mejor.falta.length && plan.total < mejor.total)) mejor = plan;
    }
  return mejor;
}

/** Productos parecidos para seguir mirando: mismo pasillo, primero los de más ahorro. */
export const parecidos = (c: Catalogo, p: Producto, cuantos: number) =>
  c.productos
    .filter((x) => x.id !== p.id && x.cat === p.cat)
    .sort((a, b) => ahorroPct(b) - ahorroPct(a))
    .slice(0, cuantos);
