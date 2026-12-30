import { describe, expect, it } from "vitest";
import ar from "../../data/precios/ar.json" with { type: "json" };
import cl from "../../data/precios/cl.json" with { type: "json" };
import co from "../../data/precios/co.json" with { type: "json" };
import cr from "../../data/precios/cr.json" with { type: "json" };
import pe from "../../data/precios/pe.json" with { type: "json" };
import { PAISES, type Pais } from "../paises.ts";
import type { Catalogo } from "../tipos.ts";
import { pensar } from "./local.ts";
import { montos } from "./reglas.ts";
import type { Consulta } from "./tipos.ts";

const TODOS: Record<string, Pais> = PAISES;
const CATALOGOS = { cl, ar, pe, co, cr } as unknown as Record<string, Catalogo>;
const preguntar = (pregunta: string, extra: Partial<Consulta> = {}, pais = "cl") => pensar({ catalogo: CATALOGOS[pais], pais: TODOS[pais], pregunta, antes: [], vistos: [], canasta: {}, ...extra });
const texto = (pregunta: string, extra?: Partial<Consulta>, pais?: string) => preguntar(pregunta, extra, pais).respuesta.texto;
const nombreDe = (id: string) => CATALOGOS.cl.productos.find((p) => p.id === id)!.nombre;

describe("lo que sabe responder Justo", () => {
  it("las preguntas que sugiere la portada, en los cinco países", () => {
    for (const id of Object.keys(CATALOGOS)) {
      const pais = TODOS[id];
      for (const q of [`¿Dónde sale más barato mi ${pais.palabras.canasta}?`, "¿Qué conviene comprar hoy?", "¿Qué súper es más barato?", ...pais.palabras.ejemplo.map((x) => `¿Dónde está más barato ${x}?`)]) {
        const { respuesta, seguro } = preguntar(q, {}, id);
        expect([q, respuesta.motivo, seguro]).toEqual([q, null, true]);
        expect(respuesta.texto).not.toMatch(/undefined|NaN|Infinity|\.\.|No tengo/);
      }
    }
  });
  it("leche es la de caja y carne no es comida de perro", () => {
    expect(nombreDe(preguntar("¿dónde está más barata la leche?").respuesta.productos[0])).toMatch(/^Leche .* 1 L$/);
    expect(nombreDe(preguntar("carne").respuesta.productos[0])).toMatch(/carne/i);
    expect(nombreDe(preguntar("carne").respuesta.productos[0])).not.toMatch(/perro|gato/i);
  });
  it("no hace pasar una sopa por pollo", () => {
    expect(texto("pollo", {}, "co")).toMatch(/^No tengo «pollo» tal cual\. Lo más parecido es \*\*Sopa/);
    const { respuesta } = preguntar("arroz, pollo y leche", {}, "co");
    expect(respuesta.texto).toMatch(/No tengo pollo\./);
    expect(respuesta.productos).toHaveLength(2);
    expect(texto("pollo")).not.toMatch(/No tengo/);
    expect(texto("colun")).not.toMatch(/No tengo/);
  });
  it("lo común es lo corriente: aceite no es aceite de oliva", () => {
    const { respuesta } = preguntar("ármame una compra con aceite y arroz");
    expect(respuesta.productos.map(nombreDe).join()).not.toMatch(/oliva/i);
  });
  it("entiende una lista con cantidades", () => {
    const { respuesta } = preguntar("ármame una compra con arroz, dos leches, huevos y pan");
    expect(respuesta.productos).toHaveLength(4);
    expect(respuesta.texto).toMatch(/Esa compra cuesta menos en \*\*/);
    expect(respuesta.acciones[0]).toMatchObject({ tipo: "agregar" });
  });
  it("calcula la canasta guardada", () => {
    const ids = CATALOGOS.cl.productos.filter((p) => p.precios.length === 4).slice(0, 5).map((p) => p.id);
    expect(texto("¿dónde sale más barata mi canasta?", { canasta: Object.fromEntries(ids.map((x) => [x, 2])) })).toMatch(/Tu canasta de 5 productos cuesta menos en/);
    expect(texto("¿dónde sale más barata mi canasta?")).toMatch(/todavía no tiene productos/);
  });
  it("sigue la conversación", () => {
    const vistos = preguntar("leche colun").respuesta.productos;
    expect(texto("¿y en Jumbo?", { vistos })).toMatch(/^En Jumbo, \*\*Leche/);
    expect(texto("¿cuál es la más barata?", { vistos })).toMatch(/^De esos conviene más/);
  });
  it("respeta un presupuesto", () => {
    const t = texto("¿qué compro con 10.000 pesos?");
    const total = Math.max(...montos(t.split("En total")[1], PAISES.cl));
    expect(total).toBeGreaterThan(5000);
    expect(total).toBeLessThanOrEqual(10000);
    expect(texto("tengo 20 lucas")).toMatch(/^Con \$20\.000/);
  });
  it("dice la verdad sobre las tiendas que no puede leer", () => {
    expect(texto("¿por qué no está Líder?")).toMatch(/no deja leer sus precios/);
    expect(preguntar("leche en unimarc").respuesta.acciones[0]).toMatchObject({ tipo: "abrir", texto: "Abrir Unimarc" });
  });
  it("no inventa cuando no lo tiene, y no habla de otras cosas", () => {
    expect(texto("7802920000121")).toMatch(/No tengo ese código/);
    expect(texto("jirafas de peluche")).toMatch(/^No tengo/);
    for (const q of ["¿quién es el presidente?", "cuéntame un chiste", "escribe un poema sobre el mar", "¿va a llover mañana?"]) expect([q, preguntar(q).respuesta.motivo]).toEqual([q, "tema"]);
  });
  it("todos los precios que dice existen en el catálogo", () => {
    const sueltos = new Set(CATALOGOS.cl.productos.flatMap((p) => p.precios.flatMap((x) => [x.p, ...p.precios.map((y) => x.p - y.p)])));
    for (const p of CATALOGOS.cl.productos.slice(0, 120)) {
      const t = texto(p.nombre).replaceAll(p.nombre, "").replace(/\*\*[^$]*?\*\*/g, "");
      for (const m of montos(t, PAISES.cl)) expect([p.nombre, m, sueltos.has(m)]).toEqual([p.nombre, m, true]);
    }
  });
  it("las acciones nunca compran: solo abrir una página, ir a otra pantalla o agregar a la lista", () => {
    for (const q of ["leche", "mi canasta", "un asado", "leche en líder", "¿tienen despacho?", "vino"]) for (const a of preguntar(q).respuesta.acciones) {
      expect(["ir", "agregar", "abrir"]).toContain(a.tipo);
      if (a.tipo === "abrir") expect(PAISES.cl.tiendas.some((t) => new URL(a.url).hostname.endsWith(new URL(t.web).hostname.replace(/^www\./, "")))).toBe(true);
      if (a.tipo === "ir") expect(a.a).toMatch(/^\/cl\//);
    }
  });
});
