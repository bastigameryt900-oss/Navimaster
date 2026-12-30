import { describe, expect, it } from "vitest";
import cl from "../data/precios/cl.json" with { type: "json" };
import { buscarProductos } from "./buscar.ts";
import type { Catalogo } from "./tipos.ts";

const { productos } = cl as Catalogo;
const nombres = (q: string) => buscarProductos(productos, q).map((p) => p.nombre.toLowerCase());

describe("buscador", () => {
  it("palta no trae pasta", () => {
    expect(nombres("palta").length).toBeGreaterThan(0);
    for (const n of nombres("palta")) expect(n).toMatch(/palta/);
  });
  it("té no trae chocolate", () => {
    for (const n of nombres("te")) expect(n).toMatch(/(^|\s)t[ée](\s|$)/);
  });
  it("pan no trae pañales", () => {
    expect(nombres("pan")[0]).toMatch(/pan|marraqueta|hallulla/);
    for (const n of nombres("pan")) expect(n).not.toMatch(/pañal/);
  });
  it("perdona errores de tipeo y tildes", () => {
    expect(nombres("azucar")[0]).toMatch(/az[uú]car/);
    expect(nombres("arros")[0]).toMatch(/arroz/);
    expect(nombres("detergnte")[0]).toMatch(/detergente/);
  });
  it("lo que se pide va antes que lo que solo lo contiene", () => {
    expect(nombres("arroz")[0]).toMatch(/^arroz/);
    expect(nombres("fideos")[0]).toMatch(/^(pasta|spaghetti|fideo)/);
    for (const q of ["fideos", "pasta de tomate"]) for (const n of nombres(q)) expect(n).not.toMatch(/dental/);
    for (const n of nombres("sal")) expect(n).not.toMatch(/con sal|sin sal/);
    for (const n of nombres("agua")) expect(n).not.toMatch(/atún/);
    expect(nombres("mantequilla con sal")[0]).toMatch(/mantequilla/);
  });
  it("entiende cómo habla la gente", () => {
    expect(nombres("confort")[0]).toMatch(/higi[eé]nico/);
    expect(nombres("¿dónde está más barata la leche?")[0]).toMatch(/leche/);
  });
  it("una palabra corta y terminada no se completa sola", () => {
    const sinSal = productos.filter((p) => !/^sal /i.test(p.nombre));
    expect(buscarProductos(sinSal, "sal", true).filter((p) => /^sal[^ ]/i.test(p.nombre))).toEqual([]);
    expect(buscarProductos(productos, "man").length).toBeGreaterThan(0);
  });
  it("encuentra por código de barras", () => {
    const p = productos.find((x) => x.ean)!;
    expect(buscarProductos(productos, p.ean!)).toEqual([p]);
  });
  it("vacío devuelve todo y sin sentido no devuelve nada", () => {
    expect(buscarProductos(productos, "  ")).toHaveLength(productos.length);
    expect(buscarProductos(productos, "xqzw kkj")).toEqual([]);
    expect(buscarProductos(productos, "de la que")).toEqual([]);
  });
});
