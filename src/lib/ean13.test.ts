import { describe, expect, it } from "vitest";
import cl from "../data/precios/cl.json" with { type: "json" };
import { barras, digitoOk, leerImagen, leerLinea } from "./ean13.ts";
import type { Catalogo } from "./tipos.ts";

/** Azar repetible, para que la prueba no dependa de la suerte. */
function azar(semilla: number) {
  let s = semilla;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** Imita lo que ve la cámara: barras del ancho pedido, desenfoque, sombra a un lado y ruido. */
function camara(ean: string, modulo: number, { desenfoque = 0.8, ruido = 14, sombra = 70, semilla = 7 } = {}) {
  const codigo = barras(ean)!;
  const rnd = azar(semilla);
  const margen = 40;
  const n = Math.round(codigo.length * modulo + margen * 2);
  const fino = 6;
  const limpia = Array.from({ length: n * fino }, (_, i) => (codigo[Math.floor((i / fino - margen) / modulo)] === "1" ? 35 : 225));
  const radio = Math.max(1, Math.round(desenfoque * modulo * 0.5 * fino));
  return Float32Array.from({ length: n }, (_, i) => {
    let [v, c] = [0, 0];
    for (let k = i * fino - radio; k <= i * fino + radio; k++) if (limpia[k] !== undefined) [v, c] = [v + limpia[k], c + 1];
    return Math.max(0, Math.min(255, v / c - (sombra * i) / n + (rnd() - 0.5) * ruido));
  });
}

const eans = [...new Set((cl as Catalogo).productos.map((p) => p.ean).filter((e): e is string => !!e).map((e) => e.padStart(13, "0")))].filter((e) => e.length === 13 && digitoOk(e));

describe("lector de código de barras", () => {
  it("valida el dígito de control", () => {
    expect(digitoOk("4006381333931")).toBe(true);
    expect(digitoOk("4006381333932")).toBe(false);
    expect(digitoOk("96385074")).toBe(true);
    expect(digitoOk("123")).toBe(false);
  });
  it("lee todos los códigos del catálogo en condiciones normales", () => {
    expect(eans.length).toBeGreaterThan(100);
    const malos = eans.filter((e, i) => leerLinea(camara(e, 3 + (i % 5) * 0.37, { semilla: i + 1 })) !== e);
    expect(malos.length / eans.length).toBeLessThan(0.02);
  });
  it("aguanta barras finas, sombra y desenfoque", () => {
    const leidos = eans.map((e, i) => leerLinea(camara(e, 2.1, { sombra: 110, ruido: 18, semilla: i + 3 })));
    expect(leidos.filter((r, i) => r === eans[i]).length / eans.length).toBeGreaterThan(0.85);
    // Lo importante: cuando no puede, dice que no puede. Nunca inventa otro producto.
    expect(leidos.filter((r, i) => r && r !== eans[i])).toEqual([]);
  });
  it("lee la imagen aunque el teléfono esté al revés", () => {
    const linea = camara(eans[0], 3.3).reverse();
    const [ancho, alto] = [linea.length, 60];
    const rgba = new Uint8ClampedArray(ancho * alto * 4);
    for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) rgba.fill(linea[x], (y * ancho + x) * 4, (y * ancho + x) * 4 + 3);
    expect(leerImagen(rgba, ancho, alto)).toBe(eans[0]);
  });
  it("no ve códigos donde no hay", () => {
    const rnd = azar(99);
    for (let i = 0; i < 300; i++) expect(leerLinea(Float32Array.from({ length: 640 }, () => rnd() * 255))).toBeNull();
  });
});
