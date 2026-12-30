/** Utilidades para entender nombres de productos: tamaño, palabras que importan y presentación. */

export type Medida = { tipo: "g" | "ml" | "un" | "m"; valor: number; pack: number };

export const plano = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/®|™/g, "").replace(/\s+/g, " ").trim();

const num = (s: string) => Number(s.replace(",", "."));

const MASA = "kgs?|kilos?|k|grs?|gramos|g";
const VOLUMEN = "ml|cc|cm3|lts?|litros?|l";
const LIBRA = 453.6;
const CUENTA =
  "unidades|unidad|unids?|unds?|uns?|uds?|u|rollos?|bolsitas|bolsas|sobres|saquitos|sachets?|panales|toallas|toallitas|piezas|pzas?|pz|capsulas|servilletas|paños|panos|hojas";

function base(valor: number, unidad: string): { tipo: "g" | "ml"; valor: number } {
  if (/^(k|kg|kilo)/.test(unidad)) return { tipo: "g", valor: valor * 1000 };
  if (/^g/.test(unidad)) return { tipo: "g", valor };
  if (/^(ml|cc|cm3)$/.test(unidad)) return { tipo: "ml", valor };
  return { tipo: "ml", valor: valor * 1000 };
}

/** Tamaño total del producto según su nombre. `null` si el nombre no lo dice. */
export function medida(nombre: string): Medida | null {
  const t = plano(nombre)
    .replace(/(\d)\.(\d{3})(?!\d)/g, "$1$2")
    // "Pague 800 g lleve 1 kg" es 1 kg; "pague 10 lleve 12 sobres" son 12.
    .replace(/\b(?:pague|paga|pagas)\b.*?\b(?:lleve|lleva|llevas)\b/g, " ");
  const cantidad = `(\\d+(?:[.,]\\d+)?)\\s*(${MASA}|${VOLUMEN})(?![a-z])`;

  // "1,8 L + 1,8 L" se suma.
  const suma = new RegExp(`${cantidad}\\s*\\+\\s*${cantidad}`).exec(t);
  if (suma) {
    const [x, y] = [base(num(suma[1]), suma[2]), base(num(suma[3]), suma[4])];
    if (x.tipo === y.tipo) return { tipo: x.tipo, valor: x.valor + y.valor, pack: 2 };
  }

  const una = new RegExp(cantidad).exec(t);
  if (una) {
    const b = base(num(una[1]), una[2]);
    // "6 x 200 ml" o "3 un de 80 g"
    const antes = new RegExp(`(\\d+)\\s*(?:${CUENTA})?\\.?\\s*(?:x|de|c\\/u|cada uno)\\s*${cantidad}`).exec(t);
    // "200 ml x 6", "80 g 3 un", "480 g x12 un"
    const despues = new RegExp(`${cantidad}(?:\\s*c\\/u)?\\.?\\s*(?:,|-|x|por)?\\s*(\\d+)\\s*(?:${CUENTA})(?![a-z])`).exec(t);
    // "150 g x 5"
    const alFinal = new RegExp(`${cantidad}\\s*x\\s*(\\d+)\\s*$`).exec(t);
    // "pack de 6 un ... 200 ml"
    const suelto = new RegExp(`(?:pack|paquete|tripack|x)\\s*(?:de\\s*)?(\\d+)\\s*(?:${CUENTA})(?![a-z])`).exec(t);
    const palabra = /\b(twopack|duopack|bipack|dupla)\b/.test(t) ? 2 : /\b(tripack|threepack)\b/.test(t) ? 3 : /\bfourpack\b/.test(t) ? 4 : /\bsixpack\b/.test(t) ? 6 : 0;
    const cadaUno = /c\/u|cada un/.test(t);
    const n = Number(antes?.[1] ?? despues?.[3] ?? alFinal?.[3] ?? suelto?.[1] ?? 0) || palabra;
    // "1 kg 20 un." o "480 g x12 un." ya dicen el total: son las piezas que vienen adentro.
    const yaEsTotal = !cadaUno && !antes && !palabra && ((b.tipo === "g" && ((b.valor >= 200 && n >= 5) || n > 24)) || (b.tipo === "ml" && b.valor >= 800 && n > 12));
    if (n > 1 && n <= 48 && !yaEsTotal) return { tipo: b.tipo, valor: b.valor * n, pack: n };
    return { tipo: b.tipo, valor: b.valor, pack: 1 };
  }
  const libras = /(\d+(?:[.,]\d+)?)\s*(?:libras?|lbs?)(?![a-z])/.exec(t);
  if (libras) return { tipo: "g", valor: Math.round(num(libras[1]) * LIBRA), pack: 1 };
  const galon = /(\d+(?:[.,]\d+)?)\s*(?:galon(?:es)?|gal)(?![a-z])/.exec(t);
  if (galon) return { tipo: "ml", valor: num(galon[1]) * 3785, pack: 1 };
  const metros = /(\d+(?:[.,]\d+)?)\s*(?:metros|mts?|m)(?![a-z0-9])/.exec(t);
  const cuenta = new RegExp(`(\\d+)\\s*(?:${CUENTA})(?![a-z])`).exec(t);
  if (metros && cuenta && num(metros[1]) <= 110) return { tipo: "m", valor: num(metros[1]) * Number(cuenta[1]), pack: Number(cuenta[1]) };
  if (cuenta) return { tipo: "un", valor: Number(cuenta[1]), pack: 1 };
  if (/\bdocena\b/.test(t)) return { tipo: "un", valor: 12, pack: 1 };
  return null;
}

export function mismaMedida(a: Medida | null, b: Medida | null): boolean {
  if (!a || !b || a.tipo !== b.tipo) return false;
  return Math.abs(a.valor - b.valor) <= Math.max(a.valor, b.valor) * 0.02;
}

const VACIAS = new Set(
  ("de del la el los las en y con a al para por o e un una uno x c/u cu caja tetra tetrapak tetrapack botella bolsa lata frasco pote doypack doy pack paquete display envase " +
    "unidad unidades un und uds pet familiar formato tamano bandeja sachet no neto drenado aprox aproximado cada producto nuevo").split(" "),
);

const SINONIMOS: Record<string, string> = {
  yoghurt: "yogurt", yogur: "yogurt", bolognesa: "bolonesa", catsup: "ketchup", lata: "tarro", femenina: "higienica", femeninas: "higienica",
  salchicha: "vienesa", salchichas: "vienesa", gasificada: "gas", proteina: "protein", liofilizado: "instantaneo", instantanea: "instantaneo",
};
/** Lleva plurales y singulares a la misma raíz: "desechables" y "desechable" → "desechabl". */
function raiz(p: string): string {
  let s = SINONIMOS[p] ?? p;
  if (s.length > 3 && s.endsWith("s")) s = s.slice(0, -1);
  if (s.length > 4 && s.endsWith("e")) s = s.slice(0, -1);
  return s;
}

/** Palabras significativas de un nombre, sin marca, medidas ni relleno. */
export function palabras(nombre: string, marca = ""): Set<string> {
  const deMarca = new Set(plano(marca).split(/[^a-z0-9]+/).filter(Boolean));
  const t = plano(nombre)
    .replace(/\bsin azucar\b/g, "zero")
    .replace(/\b\d+\s*(?:tabletas|cubitos|cubos|bolsitas|rollos|sobres)\b/g, " ")
    .replace(/\d+(?:[.,]\d+)?\s*(?:kgs?|kilos?|k|grs?|gramos|g|ml|cc|lts?|litros?|l|mts?|m|metros|unidades|unidad|unids?|unds?|uns?|uds?|u|%)(?![a-z])/g, " ")
    .replace(/[^a-z0-9ñ]+/g, " ");
  // Hay tiendas que escriben la marca pegada ("CocaCola") y el nombre separado ("Coca-Cola").
  const junta = claveMarca(marca);
  const ps = t.split(" ").filter(Boolean);
  if (junta) for (let i = 0; i < ps.length - 1; i++) if (ps[i] + ps[i + 1] === junta) ps.splice(i, 2);
  const s = new Set<string>();
  for (const p of ps) {
    if (p.length < 2 || VACIAS.has(p) || deMarca.has(p)) continue;
    s.add(raiz(p));
  }
  return s;
}

/**
 * Palabras que una tienda agrega y otra no, sin que cambie el producto.
 * Cualquier otra palabra que no esté en los dos nombres impide unirlos: es preferible perder un cruce
 * que comparar dos productos distintos.
 */
const NEUTRAS = new Set(
  ("pasta fideo galleta bebida alimento producto salsa trigo pan molde congelado congelada natural regular original tradicional larga vida gran rinde concentrado concentrada " +
    "desinfectante desechable granulada pieles tarro sobre squeeze resellable envasado recarga antitranspirante barra stick crema dental higienica pack rollo sabor " +
    "tableta cubito cubo 100 azucarada mas perfume talla cat dog perro gato humedo seco mineral con gas energetica isotonica cool lavaloza detergente liquido shampoo jabon " +
    "limpiador piso aroma ambiente gigante de grano hornear receta papel granel aprox botella cocina marca multi feria").split(" ").map(raiz),
);

/** Compara las palabras de dos nombres. `sobran` son las que impiden decir que es el mismo producto. */
export function parecido(a: Set<string>, b: Set<string>): { nota: number; sobran: string[] } {
  const comunes = [...a].filter((p) => b.has(p));
  const distintas = [...a].filter((p) => !b.has(p)).concat([...b].filter((p) => !a.has(p)));
  // "Instantáneo" es obvio en café, leche en polvo o puré, pero en avena sí cambia el producto.
  const obvio = comunes.some((p) => p === "cafe" || p === "polvo" || p === "pure");
  return {
    nota: comunes.length / (a.size + b.size - comunes.length || 1),
    sobran: distintas.filter((p) => !NEUTRAS.has(p) && !(obvio && p === raiz("instantaneo"))),
  };
}

/** Marca comparable: sin tildes, signos ni espacios. */
export const claveMarca = (m: string) => plano(m).replace(/[^a-z0-9]/g, "");

const SIEMPRE_MINUSCULA = new Set("de del la el los las en y con a al para por o e sin c/u un ml g kg l".split(" "));

/** Marcas que no siguen la regla de "Primera Mayúscula" o que alguna tienda escribe sin tildes ni signos. */
const MARCAS: Record<string, string> = {
  mckay: "McKay", jb: "JB", pf: "PF", omo: "OMO", h2oh: "H2OH!", "7up": "7UP", cocacola: "Coca-Cola", mm: "M&M's", watts: "Watt's", hellmanns: "Hellmann's",
  kelloggs: "Kellogg's", lays: "Lay's", surena: "Sureña", nestle: "Nestlé", nescafe: "Nescafé", yogurisimo: "Yogurísimo", vienissima: "Vieníssima", ayudin: "Ayudín",
  headshoulders: "Head & Shoulders", aguilaroja: "Águila Roja", zenu: "Zenú", cerave: "CeraVe", winters: "Winter's", tiopelon: "Tío Pelón", cafe1820: "Café 1820",
  postobon: "Postobón", bufalo: "Búfalo", jacks: "Jack's", vancamps: "Van Camp's", ponds: "Pond's", faraon: "Faraón", laserenisima: "La Serenísima", alqueria: "Alquería",
  chocolisto: "Chocolisto", losandes: "Los Andes", nestlesublime: "Sublime", plazavea: "Plaza Vea", quaker: "Quaker", pan: "P.A.N.",
};

/** "FRUTOS DEL MAIPO" → "Frutos del Maipo"; respeta las marcas que ya vienen bien escritas. */
export function marcaBonita(marca: string): string {
  const fija = MARCAS[claveMarca(marca)] ?? MARCAS[plano(marca)];
  if (fija) return fija;
  const gritada = marca === marca.toUpperCase() || marca === marca.toLowerCase();
  return marca
    .split(" ")
    .map((p, i) => {
      if (i > 0 && SIEMPRE_MINUSCULA.has(plano(p))) return p.toLowerCase();
      return gritada || /^[a-z]/.test(p) ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase().replace(/([-&'’.])([a-z])(?=[a-z]{2})/g, (_, x: string, y: string) => x + y.toUpperCase()) : p;
    })
    .join(" ")
    .trim();
}

const FRACCION: [RegExp, string][] = [
  [/\b(\d{1,2})(\d)00 ml\b/g, "$1,$2 L"],
  [/\b(\d{1,2})(\d)00 g\b/g, "$1,$2 kg"],
];

/** Deja un nombre de catálogo legible: "ACEITE GIRASOL NATURA X 900ML." → "Aceite girasol Natura 900 ml". */
export function presentar(nombre: string, marca: string): string {
  let t = nombre
    .replace(/[®™]/g, "")
    .replace(/\((\s*\d[^)]*)\)/g, "$1")
    .replace(/\bsin tacc\b/gi, " ")
    .replace(/\b(?:pet|doypack|doy pack|dp|tacc|cja|bs|uht|uat)\b/gi, " ")
    .replace(/\s+[xX](?=\d+\s*(?:un|und|unid|unidades|rollos|tacos|sobres)\b)/g, " x ")
    .replace(/([a-záéíóú])(\d+(?:[.,]\d+)?\s*(?:kg|g|gr|ml|lt?|un)\b)/gi, "$1 $2")
    .replace(/\s*[-–]\s*(?=\d)/g, " ")
    .replace(/(^|\s)[xX]\s*(?=\d+([.,]\d+)?\s*(?:g|gr|grs|kg|k|ml|cc|l|lt|lts|un|uni|und|unid|unids|unidades|uds|rollos)\b)/gi, "$1")
    .replace(/(\d)[.](\d{1,2})\s*(kg|lts?|litros?|l|g|ml)\b/gi, "$1,$2 $3")
    .replace(/(\d)\s*(?:kgs|kg|kilos?|kls?)\b\.?/gi, "$1 kg")
    .replace(/(\d)\s*(?:gramos|grs|gr|g)\b\.?/gi, "$1 g")
    .replace(/(\d)\s*(?:ml|cc|cm3)\b\.?/gi, "$1 ml")
    .replace(/(\d)\s*(?:litros|litro|lts|lt|l)\b\.?/gi, "$1 L")
    .replace(/(\d)\s*(?:unidades|unidad|unids|unid|unds|und|uds|ud|uni|un|u)\b\.?/gi, "$1 un.")
    .replace(/(\d)\s*(?:mts|mt|metros)\b\.?/gi, "$1 m")
    .replace(/\b(\d{1,2})000 g\b/g, "$1 kg").replace(/\b(\d{1,2})000 ml\b/g, "$1 L")
    .replace(/(\d) L 1 L$/, "$1 L");
  for (const [de, a] of FRACCION) t = t.replace(de, a);
  // "x 6 un." se lee mejor que "X6 un."; "6 un." a secas ya se entiende.
  t = t.replace(/\bx (\d+ un\.)/gi, "$1");
  t = t
    .replace(/\b(\d{1,2})(\d)50 (ml|g)\b/g, (_, e: string, d: string, u: string) => `${e},${d}5 ${u === "ml" ? "L" : "kg"}`)
    .replace(/\s+([,.])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  if (!/un\.$/.test(t)) t = t.replace(/[\s.,-]+$/, "");
  t = t
    .split(" ")
    .map((p, i) => {
      if (/^\d/.test(p) || /^(L|kg|g|ml|un\.)$/.test(p)) return p;
      if (i > 0 && SIEMPRE_MINUSCULA.has(plano(p))) return p.toLowerCase();
      const gritado = p.length > 3 && p === p.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(p);
      return gritado ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : p;
    })
    .join(" ");
  // La marca se escribe siempre igual, esté como esté en el catálogo.
  const bonita = marcaBonita(marca);
  const trozos = plano(marca).split(/[^a-z0-9ñ]+/).filter(Boolean);
  if (trozos.length) {
    const flexible = trozos.map((x) => x.replace(/[aeioun]/g, (v) => ({ a: "[aá]", e: "[eé]", i: "[ií]", o: "[oó]", u: "[uúü]", n: "[nñ]" })[v] ?? v)).join("[\\s\\-'’&.]*");
    t = t.replace(new RegExp(`(^|\\s)${flexible}(?=\\s|$|,)`, "i"), (_, antes: string) => antes + bonita);
  }
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Qué tan bien escrito está un nombre de catálogo: sirve para elegir el mejor entre las tiendas. */
export function calidad(nombre: string, marca: string): number {
  let n = 0;
  if (medida(nombre)) n += 3;
  if (marca && plano(nombre).includes(plano(marca).split(" ")[0])) n += 2;
  if (nombre.length >= 18 && nombre.length <= 62) n += 1.5;
  if (nombre === nombre.toUpperCase()) n -= 1;
  if (/[áéíóúñ]/i.test(nombre)) n += 0.6;
  for (const p of nombre.split(/\s+/)) {
    if (/\d/.test(p) || SIEMPRE_MINUSCULA.has(plano(p)) || plano(marca).includes(plano(p))) continue;
    if (p.length <= 4 && p.length > 1 && p === p.toUpperCase() && !/^(UHT|UV|XL|XXL|XG|XXG|FPS|LED)$/.test(p)) n -= 1.2;
    if (p.length > 2 && !/[aeiouáéíóú]/i.test(p) && !/^(kg|grs?|mls?|lts?|unds?|mts?|uht)\.?$/i.test(p)) n -= 1.2;
  }
  return n;
}

export const aSlug = (s: string) => plano(s).replace(/ñ/g, "n").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
