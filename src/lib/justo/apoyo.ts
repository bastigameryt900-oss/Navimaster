import { buscarProductos, soloParecido, tipoDe } from "../buscar.ts";
import { ahorro, ganadoras, maximo, mejorPar, minimo, planesPorTienda, precioEn, type Linea } from "../calculos.ts";
import { lista, precio } from "../formato.ts";
import { tienda, type Pais } from "../paises.ts";
import type { Catalogo, Medida, Producto } from "../tipos.ts";

const nombre = (t: string) => tienda(t).nombre;

/** Cuánto sale un kilo, un litro o una unidad pagando `valor` por ese envase. */
const porUnidad = (m: Medida, valor: number) => valor / m.valor;

/** Los que de verdad compiten con el primero: mismo tipo de producto, mismo pasillo y misma forma de medir. */
export const comparables = (productos: Producto[]): Producto[] =>
  productos.slice(0, 24).filter((p) => tipoDe(p) === tipoDe(productos[0]) && p.cat === productos[0].cat && p.medida?.tipo === productos[0].medida?.tipo);

/** El que sale mejor por kilo, litro o unidad; en una tienda o en la más barata de cada uno. */
export function masConveniente(productos: Producto[], t?: string): Producto | null {
  const suyos = comparables(productos).filter((p) => p.medida && p.medida.valor > 0 && (!t || precioEn(p, t)));
  if (suyos.length < 2) return null;
  const v = (p: Producto) => porUnidad(p.medida!, t ? precioEn(p, t)!.p : minimo(p).p);
  return suyos.sort((a, b) => v(a) - v(b))[0];
}

/**
 * De varias opciones, la que más se compra: así una lista de compras no termina llena de rarezas.
 * Quien pide "aceite" piensa en el corriente, no en el de oliva que vale el triple por litro.
 */
export const tipico = (productos: Producto[]) => {
  const suyos = comparables(productos.slice(0, 8));
  const v = (p: Producto) => (p.medida && p.medida.valor > 0 ? porUnidad(p.medida, minimo(p).p) : 0);
  const menor = Math.min(...suyos.map(v));
  const corrientes = suyos.filter((p) => v(p) <= menor * 2);
  return corrientes.sort((a, b) => b.precios.length - a.precios.length || b.popular - a.popular || v(a) - v(b))[0] ?? productos[0];
};

/** Lo más común que calza con una palabra, o nada si solo hay algo parecido. */
export function elegir(productos: Producto[], que: string): Producto | undefined {
  const hallados = buscarProductos(productos, que, true).filter((p) => !soloParecido(que, p));
  return hallados.length ? tipico(hallados) : undefined;
}

export function aLineas(c: Catalogo, pedido: { id: string; cantidad: number }[]): Linea[] {
  const porId = new Map(c.productos.map((p) => [p.id, p]));
  return pedido.slice(0, 60).flatMap(({ id, cantidad }) => {
    const p = porId.get(id);
    return p ? [{ p, cantidad: Math.max(1, Math.min(99, Math.round(cantidad) || 1)) }] : [];
  });
}

export function sobreProducto(pais: Pais, p: Producto, antes = ""): string {
  const [barato, caro] = [minimo(p), maximo(p)];
  const ganan = lista(ganadoras(p.precios).map(nombre));
  if (barato.p === caro.p) return `${antes}**${p.nombre}**${antes ? ":" : " cuesta"} **${precio(pais, barato.p)}**, lo mismo en ${ganan}.`;
  return `${antes}**${p.nombre}**${antes ? `: **${precio(pais, barato.p)}** en **${ganan}**` : ` cuesta menos en **${ganan}**: **${precio(pais, barato.p)}**`}. En ${nombre(caro.t)} pagarías ${precio(pais, ahorro(p))} más.`;
}

export function sobreCompra(pais: Pais, tiendas: string[], lineas: Linea[], inicio: string): string {
  const planes = planesPorTienda(tiendas, lineas);
  const [mejor] = planes;
  const caro = planes.filter((x) => !x.falta.length).at(-1);
  const par = mejorPar(tiendas, lineas);
  if (mejor.falta.length) return `Ninguna tienda tiene todo. La más completa es **${nombre(mejor.t)}**: **${precio(pais, mejor.total)}**, y ahí no ${mejor.falta.length > 1 ? "están" : "está"} ${lista(mejor.falta.map((l) => l.p.nombre))}.`;
  return [
    `${inicio} cuesta menos en **${nombre(mejor.t)}**: **${precio(pais, mejor.total)}**.`,
    caro && caro.total > mejor.total ? `En ${nombre(caro.t)} serían ${precio(pais, caro.total)}, ${precio(pais, caro.total - mejor.total)} más.` : "",
    par && !par.falta.length && par.total < mejor.total ? `Repartida entre ${nombre(par.a)} y ${nombre(par.b)} baja a ${precio(pais, par.total)}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
}
