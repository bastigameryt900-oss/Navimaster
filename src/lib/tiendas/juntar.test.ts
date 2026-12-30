import { describe, expect, it } from "vitest";
import { juntar } from "./juntar.ts";
import type { OfertaCruda } from "./tipos.ts";

const o = (x: Partial<OfertaCruda>): OfertaCruda => ({ tienda: "cl-jumbo", id: "1", nombre: "Leche Entera Colun 1 L", marca: "Colun", ean: "7802920000121", ref: null, precio: 1200, precioNormal: null, url: "https://x", imagen: "https://x/1.jpg", disponible: true, categoria: null, ...x });

describe("juntar ofertas en vivo", () => {
  it("une por código de barras y ordena del más barato al más caro", () => {
    const [p, ...resto] = juntar([o({}), o({ tienda: "cl-acuenta", precio: 990 })]);
    expect(resto).toHaveLength(0);
    expect(p.precios.map((x) => x.t)).toEqual(["cl-acuenta", "cl-jumbo"]);
  });
  it("une una tienda sin código si coinciden marca, tamaño y nombre", () => {
    expect(juntar([o({}), o({ tienda: "cl-tottus", ean: null, nombre: "Leche Entera 1 L", precio: 1100 })])).toHaveLength(1);
  });
  it("no une tamaños, marcas ni variedades distintas", () => {
    expect(juntar([o({}), o({ tienda: "cl-tottus", ean: null, nombre: "Leche Entera 200 ml" })])).toHaveLength(2);
    expect(juntar([o({}), o({ tienda: "cl-tottus", ean: null, marca: "Soprole" })])).toHaveLength(2);
    expect(juntar([o({}), o({ tienda: "cl-tottus", ean: null, nombre: "Leche Descremada 1 L" })])).toHaveLength(2);
  });
  it("descarta lo agotado y lo que no tiene foto segura", () => {
    expect(juntar([o({ disponible: false }), o({ imagen: null }), o({ imagen: "http://x/1.jpg" })])).toHaveLength(0);
  });
  it("una misma tienda no se compara consigo misma", () => {
    const [p] = juntar([o({}), o({ id: "2", precio: 1000 })]);
    expect(p.precios).toHaveLength(1);
    expect(p.precios[0].p).toBe(1000);
  });
});
