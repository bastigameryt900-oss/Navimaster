import { describe, expect, it } from "vitest";
import { ipDe, permitir, recordar } from "./limite.ts";

describe("límites del servidor", () => {
  it("frena después del máximo y suelta al pasar el plazo", () => {
    const van = Array.from({ length: 5 }, () => permitir("a", 3, 1000, 50));
    expect(van).toEqual([true, true, true, false, false]);
    expect(permitir("b", 3, 1000, 50)).toBe(true);
    expect(permitir("a", 3, 1000, 1051)).toBe(true);
  });
  it("recuerda respuestas y olvida los errores", async () => {
    let n = 0;
    const traer = async () => ++n;
    expect(await recordar("x", 1000, traer, 0)).toBe(1);
    expect(await recordar("x", 1000, traer, 999)).toBe(1);
    expect(await recordar("x", 1000, traer, 1000)).toBe(2);
    await expect(recordar("y", 1000, () => Promise.reject(new Error("no")), 0)).rejects.toThrow();
    expect(await recordar("y", 1000, async () => "sí", 1)).toBe("sí");
  });
  it("usa la primera dirección de la cadena de proxies", () => {
    expect(ipDe(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
    expect(ipDe(new Headers())).toBe("local");
  });
});
