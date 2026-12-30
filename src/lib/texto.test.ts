import { describe, expect, it } from "vitest";
import { marcaBonita, medida, mismaMedida, palabras, parecido, presentar } from "./texto.ts";

describe("medida", () => {
  const casos: [string, string, number, number][] = [
    ["Leche Colun Entera 1 L", "ml", 1000, 1],
    ["Arroz Diana x10kg", "g", 10000, 1],
    ["Aceite Premier de Girasol 1800 ml", "ml", 1800, 1],
    ["Pack 6 un. Leche 200 ml", "ml", 1200, 6],
    ["Néctar 6 x 200 ml", "ml", 1200, 6],
    ["Salchichas San Jorge 1 kg 20 un.", "g", 1000, 1],
    ["Salchicha Zenú Perro Caliente 480 g X12 un.", "g", 480, 1],
    ["Yogurt 125 g 4 un.", "g", 500, 4],
    ["Detergente Ariel 1,8 L + 1,8 L", "ml", 3600, 2],
    ["Salsa de Tomate Fruco Pague 800 g Lleve 1 kg", "g", 1000, 1],
    ["Té Negro La Virginia 100 g 50 un", "g", 100, 1],
    ["Papel Higiénico Confort Doble Hoja 50 m 4 un.", "m", 200, 4],
    ["Huevos Blancos 12 unidades", "un", 12, 1],
    ["Leche Dos Pinos 1 gal", "ml", 3785, 1],
    ["Agua Cristal 300 ml X24 un.", "ml", 7200, 24],
  ];
  it.each(casos)("%s", (nombre, tipo, valor, pack) => expect(medida(nombre)).toEqual({ tipo, valor, pack }));
  it("no inventa tamaños", () => expect(medida("Escoba Virutex")).toBeNull());
  it("compara con tolerancia", () => {
    expect(mismaMedida(medida("Leche 1 L"), medida("Leche 1000 ml"))).toBe(true);
    expect(mismaMedida(medida("Leche 1 L"), medida("Leche 900 ml"))).toBe(false);
  });
});

describe("parecido", () => {
  const sobran = (a: string, b: string, marca: string) => parecido(palabras(a, marca), palabras(b, marca)).sobran;
  it("une el mismo producto escrito distinto", () => {
    expect(sobran("Leche Colun Entera 1 L", "Leche Entera Natural Colun 1 LT", "Colun")).toEqual([]);
    expect(sobran("Bebida Pepsi 3 L", "Bebida Pepsi Desechable 3 L", "Pepsi")).toEqual([]);
  });
  it("no une variantes", () => {
    expect(sobran("Bebida Energética Red Bull Sandía 250 ml", "Bebida Energética Red Bull Regular 250 ml", "Red Bull")).toContain("sandia");
    expect(sobran("Leche Soprole Descremada 1 L", "Leche Descremada Zerolacto Soprole 1 L", "Soprole")).toContain("zerolacto");
    expect(sobran("Hamburguesa de Vacuno La Crianza 100 g", "Hamburguesa de Vacuno y Cerdo La Crianza 100 gr", "La Crianza")).toContain("cerdo");
    expect(sobran("Avena Tradicional Quaker 700 g", "Avena Instantánea Quaker 700 g", "Quaker").length).toBeGreaterThan(0);
  });
});

describe("presentar", () => {
  it("ordena mayúsculas, unidades y marca", () => {
    expect(presentar("ACEITE DE GIRASOL NATURA X 900ML.", "NATURA")).toBe("Aceite de Girasol Natura 900 ml");
    expect(presentar("Azúcar Blanca Dulfina Bolsa1kg", "DULFINA")).toBe("Azúcar Blanca Dulfina Bolsa 1 kg");
    expect(presentar("Gaseosa Colombiana Pet 1500 ml", "POSTOBON")).toBe("Gaseosa Colombiana 1,5 L");
    expect(presentar("Galletas Mckay Niza 150 g", "Mckay")).toBe("Galletas McKay Niza 150 g");
  });
  it("escribe bien las marcas", () => {
    expect(marcaBonita("FRUTOS DEL MAIPO")).toBe("Frutos del Maipo");
    expect(marcaBonita("COCA-COLA")).toBe("Coca-Cola");
    expect(marcaBonita("La Serenísima")).toBe("La Serenísima");
  });
});
