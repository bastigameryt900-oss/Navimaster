import type { Pais } from "./paises.ts";
import type { Medida } from "./tipos.ts";

/**
 * Los números se escriben a mano en vez de usar Intl porque el servidor y el navegador
 * pueden traer versiones distintas y escribir "$ 1.990" en uno y "$1.990" en el otro.
 */
export function numero(pais: Pais, valor: number, decimales?: number): string {
  const m = pais.moneda;
  const d = decimales ?? (m.decimales && !(m.miles === "." && Number.isInteger(valor)) ? m.decimales : 0);
  const [entero, resto] = Math.abs(valor).toFixed(d).split(".");
  const conMiles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, m.miles);
  return `${valor < 0 ? "−" : ""}${conMiles}${resto ? m.decimal + resto : ""}`;
}

export const precio = (pais: Pais, valor: number) => `${valor < 0 ? "−" : ""}${pais.moneda.simbolo}${numero(pais, Math.abs(valor))}`;

/** Para sumas grandes: sobre los diez mil, los centavos solo estorban. */
export const monto = (pais: Pais, valor: number) => precio(pais, Math.abs(valor) >= 10_000 ? Math.round(valor) : valor);

/** El precio en partes, para dibujarlo como en un fleje: símbolo chico, entero grande, centavos arriba. */
export function partes(pais: Pais, valor: number): { simbolo: string; entero: string; centavos: string } {
  const [entero, centavos = ""] = numero(pais, valor).split(pais.moneda.decimal);
  return { simbolo: pais.moneda.simbolo.trim(), entero, centavos };
}

/** Símbolo y número para las columnas: con centavos solo si el número es chico y de verdad los tiene. */
export function enColumna(pais: Pais, valor: number): { simbolo: string; texto: string } {
  const { simbolo, entero, centavos } = partes(pais, valor);
  return valor < 1000 && centavos ? { simbolo, texto: entero + pais.moneda.decimal + centavos } : { simbolo, texto: numero(pais, Math.round(valor), 0) };
}

const MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ");

function enZona(pais: Pais, iso: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: pais.zona, year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return { dia: Number(p.day), mes: MESES[Number(p.month) - 1], anio: p.year, hora: `${p.hour}:${p.minute}` };
}

export const fecha = (pais: Pais, iso: string) => {
  const f = enZona(pais, iso);
  return `${f.dia} de ${f.mes}`;
};
export const fechaLarga = (pais: Pais, iso: string) => {
  const f = enZona(pais, iso);
  return `${f.dia} de ${f.mes} de ${f.anio}, ${f.hora}`;
};

export const porciento = (x: number) => (x > 0 && x < 0.005 ? "menos de 1%" : `${Math.round(x * 100)}%`);

/** "$1.990 el kilo": sirve para comparar envases distintos. */
export function porMedida(pais: Pais, valor: number, m: Medida | null): string | null {
  if (!m || m.valor <= 0) return null;
  const [cantidad, unidad] =
    m.tipo === "g" ? [m.valor / 1000, "kg"] : m.tipo === "ml" ? [m.valor / 1000, "L"] : m.tipo === "m" ? [m.valor / 10, "10 m"] : [m.valor, "unidad"];
  if (m.tipo === "un" && m.valor < 2) return null;
  const x = valor / cantidad;
  const redondo = pais.moneda.decimales && x < 100 ? Math.round(x * 100) / 100 : Math.round(x);
  return `${pais.moneda.simbolo}${numero(pais, redondo, pais.moneda.decimales && x < 100 ? 2 : 0)} x ${unidad}`;
}

/** Pega el número a su unidad y las palabras con guion, para que "g" o "Cola" no queden solas en la otra línea. */
export const sinCortar = (nombre: string) => nombre.replace(/(\d) (?=(?:kg|g|ml|L|un|m|cc|lb|gal)\b)/g, "$1\u00a0").replace(/(\p{L})-(?=\p{L})/gu, "$1-\u2060");

export const lista = (xs: string[], ultima = "y") => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} ${ultima} ${xs.at(-1)}`);
