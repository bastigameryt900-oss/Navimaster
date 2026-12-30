import type { Producto } from "./tipos.ts";

const plano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Cómo le dice la gente a las cosas y cómo aparecen en el catálogo. */
const SINONIMOS: Record<string, string[]> = {
  comida: ["alimento"], detergente: ["jabon para ropa", "jabon liquido para ropa"], jugo: ["nectar", "zumo"], nectar: ["jugo"], bebida: ["gaseosa", "refresco", "bebida"], gaseosa: ["bebida", "refresco"], refresco: ["bebida", "gaseosa"],
  poroto: ["frijol", "frejol"], porotos: ["frijol", "frejol", "poroto"], frijoles: ["poroto", "frejol", "frijol"], frejoles: ["frijol", "poroto"],
  mantequilla: ["manteca"], manteca: ["mantequilla"], palta: ["aguacate"], aguacate: ["palta"], shampoo: ["champu"], champu: ["shampoo"],
  yogur: ["yogurt", "yoghurt"], yogurt: ["yogur"], yoghurt: ["yogurt", "yogur"], fideos: ["pasta", "spaghetti", "tallarin", "espiral", "tornillo", "tirabuzon"], pasta: ["fideo", "spaghetti", "tornillo"], tallarines: ["spaghetti", "tallarin", "fideo"],
  lavaloza: ["lavavajilla", "lavaplato"], lavaplatos: ["lavaloza", "lavavajilla"], cloro: ["lavandina", "lejia", "blanqueador"], lavandina: ["cloro", "lejia"], lejia: ["cloro", "lavandina"],
  papas: ["papa"], salchicha: ["vienesa", "hot dog"], vienesa: ["salchicha"], manjar: ["dulce de leche", "arequipe"], arequipe: ["manjar", "dulce de leche"], carne: ["carne", "vacuno", "pollo", "hamburguesa"],
  te: ["te "], pan: ["marraqueta", "hallulla", "molde"], platano: ["banana"], banana: ["platano"], jamon: ["jamon"], panal: ["panales"], pollo: ["pechuga de pollo", "pollo"], ketchup: ["catsup", "salsa de tomate"],
};

/** Nombres de más de una palabra que el catálogo escribe de otra forma. */
const FRASES: [RegExp, string][] = [
  [/\b(papel (de )?(bano|higienico|sanitario|toilette?)|papel confort|confort)\b/g, "higienico"],
  [/\b(pasta|crema) (de dientes|dental)\b|\bdentifrico\b/g, "dental"],
  [/\b(toalla nova|papel (de )?cocina|rollo (de )?cocina)\b/g, "toalla papel"],
  [/\b(coca|cocacola)\b(?!.*\bcola\b)/g, "coca cola"],
  [/\b(7 ?up|seven up)\b/g, "seven up"],
];

const raiz = (p: string) => (p.length > 4 && p.endsWith("es") ? p.slice(0, -2) : p.length > 3 && p.endsWith("s") ? p.slice(0, -1) : p);

/** Distancia de edición con corte: perdona un error de tipeo en palabras largas. */
function casiIgual(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a.length < 5) return false;
  let i = 0;
  let j = 0;
  let faltas = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++faltas > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return faltas + (a.length - i) + (b.length - j) <= 1;
}

const VACIAS = new Set("de del la el los las un una unos en y con a al para por que mas barato barata baratos baratas precio precios donde esta estan cuanto cuesta cuestan vale valen quiero busco necesito comprar compro hay me dame ver".split(" "));

/** Primera palabra de un nombre, sin plural: dice qué tipo de producto es. */
export const tipoDe = (p: Producto) => raiz(plano(p.nombre).split(/[^a-z0-9ñ]+/)[0]);

type Modo = "exacto" | "empieza" | "parecido";

/** Cuánto calza una palabra buscada con el nombre de un producto. 0 es que no calza. */
function calce(termino: string, nombre: string, palabras: string[], modo: Modo): number {
  const r = raiz(termino);
  if (palabras.includes(termino) || palabras.includes(r)) return 3;
  // "pan" no debería traer pañales: las palabras cortas solo valen completas, salvo que no haya otra cosa.
  if ((r.length > 3 || modo !== "exacto") && palabras.some((w) => w.startsWith(r) && !(r === "pan" && w.startsWith("panal")))) return 2;
  if ((SINONIMOS[termino] ?? SINONIMOS[r] ?? []).some((v) => nombre.includes(` ${v}`))) return 1.6;
  if (modo === "parecido" && palabras.some((w) => casiIgual(termino, w))) return 1;
  return 0;
}

/** Quien pide "leche" piensa en la de caja, no en la condensada; y quien pide "pollo", no en comida de gato. */
const OTRA_COSA = /\b(en polvo|condensada|evaporada|saborizada|sabor|instantanea?|para uno)\b/;
const desvio = (p: Producto, nombre: string, t: string) =>
  (p.cat === "mascotas" && !/\b(perr|gat|cachorr|mascota|alimento|comida)/.test(t) ? 4 : 0) +
  (OTRA_COSA.test(nombre) && !OTRA_COSA.test(t) ? 1.2 : 0) +
  // "Pasta" son fideos, a menos que se hable de dientes.
  (nombre.includes(" dental ") && !/dent|dient/.test(t) ? 4 : 0);

/** Quien pide "sal" a secas no busca mantequilla con sal, ni atún en agua quien pide "agua". */
const DE_ADORNO = /^(sal|azucar|agua|aceite|leche|miel)$/;
const deAdorno = (t: string, nombre: string) => DE_ADORNO.test(t) && new RegExp(` (con|sin|en) ${t} `).test(nombre) && !nombre.startsWith(` ${t} `);

/** El producto en sí va primero en su nombre: "Arroz Tucapel" es arroz, "Sopa de pollo con arroz" no. */
const encabeza = (t: string, nombre: string) => [raiz(t), ...(SINONIMOS[t] ?? SINONIMOS[raiz(t)] ?? [])].some((v) => nombre.startsWith(` ${v}`));

const terminosDe = (t: string) => FRASES.reduce((x, [de, a]) => x.replace(de, a), t).split(/[^a-z0-9]+/).filter((x) => x && !VACIAS.has(x));

/** Quien pide "pollo" no quiere sopa de pollo: sirve para sugerirla, no para darla por respuesta. */
const DERIVADO = /^ (sopa|caldo|salsa|crema|helado|galletas?|refresco|bebida|jugo|nectar|yogurt?|mermelada|alimento|te) /;
export function soloParecido(texto: string, p: Producto): boolean {
  const terminos = terminosDe(plano(texto).trim());
  const nombre = ` ${plano(p.nombre).split(/[^a-z0-9]+/).filter(Boolean).join(" ")} `;
  return terminos.length === 1 && !encabeza(terminos[0], nombre) && !plano(p.marca).includes(raiz(terminos[0])) && DERIVADO.test(nombre);
}

/**
 * Busca por palabras en cualquier orden, con sinónimos. Si no encuentra nada prueba con el comienzo
 * de las palabras y después perdonando un error de tipeo.
 * `enteras`: la frase está terminada, así que "sal" no es el comienzo de "salsa".
 */
export function buscarProductos(productos: Producto[], texto: string, enteras = false): Producto[] {
  const t = plano(texto).trim();
  if (!t) return productos;
  if (/^\d{8,14}$/.test(t)) return productos.filter((p) => p.ean && p.ean.replace(/^0+/, "") === t.replace(/^0+/, ""));
  const terminos = terminosDe(t);
  if (!terminos.length) return [];
  const fichas = productos.map((p) => {
    const palabras = plano(`${p.nombre} ${p.marca}`).split(/[^a-z0-9]+/).filter(Boolean);
    return { p, palabras, nombre: ` ${palabras.join(" ")} ` };
  });
  const corta = enteras && terminos.every((x) => x.length < 4);
  for (const modo of corta ? (["exacto"] as const) : (["exacto", "empieza", "parecido"] as const)) {
    const notas: { p: Producto; nota: number }[] = [];
    for (const { p, palabras, nombre } of fichas) {
      const calces = terminos.map((x) => calce(x, nombre, palabras, modo));
      if (calces.includes(0)) continue;
      const solo = terminos.length === 1;
      if (solo && deAdorno(terminos[0], nombre)) continue;
      const primera = encabeza(terminos[0], nombre) ? (solo && p.cat === "frescos" ? 2.5 : 1.5) : 0;
      const nota = calces.reduce((a, n) => a + n, primera + p.popular * 0.2 - desvio(p, nombre, t));
      if (nota > 0.6) notas.push({ p, nota });
    }
    if (notas.length) return notas.sort((a, b) => b.nota - a.nota).map((x) => x.p);
  }
  return [];
}
