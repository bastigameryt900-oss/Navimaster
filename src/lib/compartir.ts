import type { Linea, PlanTienda } from "./calculos.ts";
import { precio } from "./formato.ts";
import { EN_VIVO } from "./nav";
import { tienda, type Pais } from "./paises.ts";

/** La lista viaja en la dirección como "producto_2.otro-producto_1". */
export const aTexto = (lineas: Linea[]) => lineas.map((l) => `${l.p.id}_${l.cantidad}`).join(".");

export function deTexto(texto: string): { id: string; cantidad: number }[] {
  return texto
    .split(".")
    .slice(0, 100)
    .flatMap((x) => {
      const m = /^([a-z0-9-]{1,90})_(\d{1,2})$/.exec(x);
      return m && Number(m[2]) > 0 ? [{ id: m[1], cantidad: Number(m[2]) }] : [];
    });
}

export function textoParaCompartir(pais: Pais, lineas: Linea[], mejor: PlanTienda): string {
  return [
    `Mi ${pais.palabras.canasta} en Precio Justo:`,
    ...lineas.map((l) => `• ${l.p.nombre}${l.cantidad > 1 ? ` x${l.cantidad}` : ""}`),
    "",
    `Más barato en ${tienda(mejor.t).nombre}: ${precio(pais, mejor.total)}${mejor.falta.length ? ` (sin ${mejor.falta.length})` : ""}`,
    ...(EN_VIVO ? [`${location.origin}/${pais.id}/canasta?lista=${aTexto(lineas)}`] : []),
  ].join("\n");
}
