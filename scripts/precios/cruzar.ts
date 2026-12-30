/**
 * Paso 2: reconoce el mismo producto en distintas tiendas y elige la canasta de cada país.
 *   node scripts/precios/cruzar.ts [cl ar pe ...] [--detalle]
 *
 * Mismo producto = mismo código de barras, o mismo código interno dentro de un grupo de cadenas,
 * o (solo para tiendas que no publican el código) misma marca, mismo tamaño y mismas palabras clave.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CON_COMPARACION, FUENTES } from "../../src/lib/tiendas/fuentes.ts";
import type { OfertaCruda } from "../../src/lib/tiendas/tipos.ts";
import { BUSQUEDAS } from "./busquedas/index.ts";
import { AJUSTES } from "./ajustes.ts";
import { FRESCOS } from "./frescos.ts";
import { aSlug, calidad, claveMarca, marcaBonita, medida, mismaMedida, palabras, parecido, plano, presentar, type Medida } from "../../src/lib/texto.ts";

const CACHE = process.env.PRECIOS_CACHE ?? join(import.meta.dirname, ".cache");
const SALIDA = process.env.PRECIOS_SALIDA ?? join(import.meta.dirname, "../../src/data/precios");
const detalle = process.argv.includes("--detalle");
const pedidos = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const paises = pedidos.length ? pedidos : CON_COMPARACION;

/** Nada de alcohol, tabaco, medicamentos ni fórmulas infantiles. */
const VETADO =
  /cerveza|\bvinos?\b|pisco|\bron\b|whisk|vodka|licor|tequila|fernet|aperitivo|champa[nñ]|espumante|cigarr|tabaco|vape|\bsidra\b|f[oó]rmula (?:infantil|l[aá]ctea)|\bnan\b|nidal|similac|enfamil|medicament|ibuprofeno|paracetamol/i;

type Leida = OfertaCruda & { q: string; puesto: number; leido: string };
type Grupo = { ofertas: Map<string, Leida>; como: Map<string, "ean" | "ref" | "nombre">; puestos: Map<string, number[]> };

const ORDEN_NOMBRE: Record<string, string[]> = {
  cl: ["cl-jumbo", "cl-santaisabel", "cl-acuenta", "cl-tottus"],
  ar: ["ar-carrefour", "ar-masonline", "ar-dia", "ar-jumbo", "ar-vea"],
  pe: ["pe-wong", "pe-metro", "pe-plazavea"],
  co: ["co-olimpica", "co-jumbo", "co-exito"],
  mx: ["mx-chedraui"],
  cr: ["cr-walmart", "cr-masxmenos"],
};
/** Tiendas cuyas fotos se pueden descargar, en orden de preferencia. */
const ORDEN_FOTO: Record<string, string[]> = {
  cl: ["cl-jumbo", "cl-santaisabel"],
  ar: ["ar-jumbo", "ar-vea"],
  pe: ["pe-plazavea"],
  co: ["co-exito"],
  mx: ["mx-chedraui"],
  cr: ["cr-walmart", "cr-masxmenos"],
};

const archivo = (tienda: string, q: string) => join(CACHE, tienda, `${q.normalize("NFD").replace(/[^\w]+/g, "-").toLowerCase()}.json`);

/** Los EAN que empiezan con 2 los inventa cada tienda: no sirven para comparar entre cadenas. */
const eanUniversal = (e: string | null) => (e && !(e.length === 13 && e.startsWith("2")) && e.length >= 8 ? e : null);

function leerCache(pais: string): Map<string, Leida[]> {
  const porTienda = new Map<string, Leida[]>();
  for (const f of FUENTES[pais]) {
    const lista: Leida[] = [];
    if (existsSync(join(CACHE, f.tienda))) {
      for (const b of BUSQUEDAS[pais]) {
        const ruta = archivo(f.tienda, b.q);
        if (!existsSync(ruta)) continue;
        const d = JSON.parse(readFileSync(ruta, "utf8")) as { leido: string; ofertas: OfertaCruda[] };
        d.ofertas.forEach((o, i) => {
          if (o.disponible && o.precio > 0 && !VETADO.test(o.nombre)) lista.push({ ...o, q: b.q, puesto: i, leido: d.leido });
        });
      }
    }
    porTienda.set(f.tienda, lista);
  }
  return porTienda;
}

const mediana = (n: number[]) => {
  const s = [...n].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

function agrupar(porTienda: Map<string, Leida[]>): Grupo[] {
  const padre = new Map<string, string>();
  const raiz = (k: string): string => {
    const p = padre.get(k) ?? k;
    if (p === k) return k;
    const r = raiz(p);
    padre.set(k, r);
    return r;
  };
  const claves = (o: Leida) => [eanUniversal(o.ean) && `ean:${o.ean!.padStart(14, "0")}`, o.ref && `ref:${o.ref}`].filter(Boolean) as string[];
  for (const lista of porTienda.values())
    for (const o of lista) {
      const ks = claves(o);
      ks.forEach((k) => padre.has(k) || padre.set(k, k));
      for (const k of ks.slice(1)) padre.set(raiz(k), raiz(ks[0]));
    }
  const grupos = new Map<string, Grupo>();
  for (const [tienda, lista] of porTienda)
    for (const o of lista) {
      const ks = claves(o);
      if (!ks.length) continue;
      const r = raiz(ks[0]);
      if (!grupos.has(r)) grupos.set(r, { ofertas: new Map(), como: new Map(), puestos: new Map() });
      const g = grupos.get(r)!;
      const previa = g.ofertas.get(tienda);
      if (!previa || o.precio < previa.precio) {
        g.ofertas.set(tienda, o);
        g.como.set(tienda, "ean");
      }
      g.puestos.set(tienda, [...(g.puestos.get(tienda) ?? []), o.puesto]);
    }
  return [...grupos.values()];
}

/** Saca del grupo las ofertas que no calzan: otro tamaño, o un precio imposible frente al resto. */
function depurar(g: Grupo, avisos: string[]) {
  const medidas = new Map([...g.ofertas].map(([t, o]) => [t, medida(o.nombre)] as const));
  const conMedida = [...medidas].filter(([, m]) => m) as [string, Medida][];
  if (conMedida.length >= 2) {
    const votos = conMedida.map(([t, m]) => ({ t, m, v: conMedida.filter(([, x]) => mismaMedida(m, x)).length }));
    const max = Math.max(...votos.map((v) => v.v));
    const buena = votos.find((v) => v.v === max)!.m;
    for (const { t, m } of votos)
      if (m.tipo === buena.tipo && !mismaMedida(m, buena)) {
        avisos.push(`tamaño distinto, se quita ${t}: ${g.ofertas.get(t)!.nombre} (${m.valor}${m.tipo} vs ${buena.valor}${buena.tipo})`);
        g.ofertas.delete(t);
      }
  }
  if (g.ofertas.size >= 2) {
    const med = mediana([...g.ofertas.values()].map((o) => o.precio));
    for (const [t, o] of [...g.ofertas])
      if (o.precio < med * 0.45 || o.precio > med * 2.2) {
        avisos.push(`precio imposible, se quita ${t}: ${o.nombre} ${o.precio} (mediana ${med})`);
        g.ofertas.delete(t);
      }
  }
}

/** El nombre mejor escrito entre las tiendas; a igualdad manda el orden de preferencia del país. */
const nombreDe = (pais: string, g: Grupo) =>
  [...g.ofertas.values()]
    .map((o) => ({ o, nota: calidad(o.nombre, o.marca) - ORDEN_NOMBRE[pais].indexOf(o.tienda) * 0.35 }))
    .sort((a, b) => b.nota - a.nota)[0].o;
/** La marca que dice la mayoría; si hay empate, la que aparece en el nombre elegido. */
const marcaDe = (g: Grupo, nombre: string) => {
  const votos = new Map<string, { m: string; v: number }>();
  for (const o of g.ofertas.values()) {
    if (!o.marca) continue;
    const k = claveMarca(o.marca);
    const x = votos.get(k) ?? { m: o.marca, v: plano(nombre).includes(plano(o.marca)) ? 1.5 : 0 };
    x.v++;
    if (o.marca !== o.marca.toUpperCase()) x.m = o.marca;
    votos.set(k, x);
  }
  return [...votos.values()].sort((a, b) => b.v - a.v)[0]?.m ?? "";
};
const medidaDe = (g: Grupo) => {
  const ms = [...g.ofertas.values()].map((o) => medida(o.nombre)).filter(Boolean) as Medida[];
  return ms.sort((a, b) => ms.filter((x) => mismaMedida(x, b)).length - ms.filter((x) => mismaMedida(x, a)).length)[0] ?? null;
};
const fotoDe = (pais: string, g: Grupo) => {
  for (const t of ORDEN_FOTO[pais]) if (g.ofertas.get(t)?.imagen) return g.ofertas.get(t)!.imagen!;
  return null;
};

export type ProductoElegido = {
  id: string;
  nombre: string;
  marca: string;
  cat: string;
  medida: Medida | null;
  ean: string | null;
  popular: number;
  precios: { t: string; p: number; n: number | null; u: string; s: string; m: "ean" | "nombre" }[];
};

for (const pais of paises) {
  const ajustes = AJUSTES[pais] ?? {};
  const porTienda = leerCache(pais);
  const tiendas = FUENTES[pais].map((f) => f.tienda);
  const minimo = tiendas.length > 1 ? 2 : 1;
  const avisos: string[] = [];
  const grupos = agrupar(porTienda);
  grupos.forEach((g) => depurar(g, avisos));

  // Tiendas sin código de barras: se unen por marca + tamaño + palabras.
  const sinEan = tiendas.filter((t) => porTienda.get(t)!.length && porTienda.get(t)!.every((o) => !o.ean));
  const porMarca = new Map<string, Leida[]>();
  for (const t of sinEan)
    for (const o of porTienda.get(t)!) {
      const k = `${t}|${claveMarca(o.marca)}`;
      porMarca.set(k, [...(porMarca.get(k) ?? []), o]);
    }
  const usados = new Set<string>();
  const casi: string[] = [];
  const unirPorNombre = (g: Grupo) => {
    for (const t of sinEan) {
      if (g.ofertas.has(t)) continue;
      const refs = [...g.ofertas.values()];
      const m = medidaDe(g);
      let mejor: { o: Leida; nota: number } | null = null;
      for (const r of refs) {
        for (const o of porMarca.get(`${t}|${claveMarca(r.marca)}`) ?? []) {
          if (usados.has(`${t}|${o.id}`)) continue;
          const mo = medida(o.nombre);
          if (!mismaMedida(m, mo) || (m && mo && m.pack !== mo.pack)) continue;
          const { nota, sobran } = parecido(palabras(r.nombre, r.marca), palabras(o.nombre, o.marca));
          if (sobran.length === 1 && nota > 0.4) casi.push(`${r.nombre} ≠ ${o.nombre} (${sobran})`);
          if (sobran.length || nota < 0.3) continue;
          // Tampoco puede contradecir el nombre que usan las demás tiendas del grupo.
          const choca = refs.some((x) => x !== r && parecido(palabras(x.nombre, x.marca), palabras(o.nombre, o.marca)).sobran.length > 1);
          if (choca) continue;
          if (!mejor || nota > mejor.nota) mejor = { o, nota };
        }
      }
      if (!mejor) continue;
      const med = mediana(refs.map((o) => o.precio));
      if (mejor.o.precio < med * 0.45 || mejor.o.precio > med * 2.2) continue;
      if (ajustes.noUnir?.some((r) => r.test(`${nombreDe(pais, g).nombre} => ${mejor.o.nombre}`))) continue;
      usados.add(`${t}|${mejor.o.id}`);
      g.ofertas.set(t, mejor.o);
      g.como.set(t, "nombre");
      g.puestos.set(t, [mejor.o.puesto]);
      if (detalle) console.log(`   unido ${mejor.nota.toFixed(2)}  ${nombreDe(pais, g).nombre}  ⇐ ${t}  ${mejor.o.nombre}  [${nombreDe(pais, g).precio} / ${mejor.o.precio}]`);
    }
  };

  const elegidos: ProductoElegido[] = [];
  /** Foto original de cada producto: la usa fotos.ts para bajarla y recortarla. */
  const fotos: Record<string, string> = {};
  const vistos = new Set<Grupo>();
  const huellas = new Set<string>();
  const slugs = new Set<string>();
  let vacias = 0;
  for (const b of BUSQUEDAS[pais]) {
    const candidatos = grupos
      .filter((g) => !vistos.has(g) && [...g.ofertas.values()].some((o) => o.q === b.q || porTienda.get(o.tienda)!.some((x) => x.id === o.id && x.q === b.q)))
      .filter((g) => {
        const n = [...g.ofertas.values()].map((o) => o.nombre);
        return n.every((x) => b.debe.test(plano(x)) || b.debe.test(x)) && !(b.no && n.some((x) => b.no!.test(plano(x)) || b.no!.test(x))) && fotoDe(pais, g);
      })
      .filter((g) => !ajustes.fuera?.some((r) => [...g.ofertas.values()].some((o) => r.test(o.nombre))));
    if (sinEan.length) candidatos.forEach(unirPorNombre);
    const nota = (g: Grupo) => {
      const pop = [...g.puestos.values()].map((p) => 1 - Math.min(...p) / 30);
      return g.ofertas.size * 0.55 + (pop.reduce((a, x) => a + x, 0) / pop.length) * 1.4;
    };
    const orden = candidatos.filter((g) => g.ofertas.size >= minimo).sort((a, z) => nota(z) - nota(a));
    let tomados = 0;
    for (const g of orden) {
      if (tomados >= b.top) break;
      const o = nombreDe(pais, g);
      const m = medidaDe(g);
      const huella = `${claveMarca(o.marca)}|${m?.tipo}${m?.valor}|${[...palabras(o.nombre, o.marca)].sort().join(" ")}`;
      if (huellas.has(huella)) continue;
      huellas.add(huella);
      vistos.add(g);
      tomados++;
      const marca = marcaDe(g, o.nombre);
      const nombre = (ajustes.textos ?? []).reduce((n, [de, a]) => n.replace(de, a), presentar(o.nombre, marca)).trim();
      let id = aSlug(nombre);
      for (let i = 2; slugs.has(id); i++) id = `${aSlug(nombre)}-${i}`;
      slugs.add(id);
      fotos[id] = fotoDe(pais, g)!;
      elegidos.push({
        id,
        nombre,
        marca: marcaBonita(marca),
        cat: b.cat,
        medida: m,
        ean: [...g.ofertas.values()].map((x) => eanUniversal(x.ean)).find(Boolean) ?? null,
        popular: Math.round(nota(g) * 100) / 100,
        precios: [...g.ofertas]
          .map(([t, x]) => ({ t, p: x.precio, n: x.precioNormal, u: x.url, s: x.id, m: (g.como.get(t) === "nombre" ? "nombre" : "ean") as "ean" | "nombre" }))
          .sort((a, z) => a.p - z.p),
      });
    }
    if (!tomados) {
      vacias++;
      if (detalle) console.log(`   sin resultado: ${b.q}`);
    }
  }
  // Frutas, verduras y pan: mismo producto y mismo formato, sin código de barras.
  const frescos = FRESCOS[pais];
  for (const f of frescos?.lista ?? []) {
    const precios: ProductoElegido["precios"] = [];
    let foto: string | null = null;
    for (const t of tiendas) {
      const ruta = archivo(t, f.q);
      if (!existsSync(ruta)) continue;
      const d = JSON.parse(readFileSync(ruta, "utf8")) as { ofertas: OfertaCruda[] };
      const o = d.ofertas
        .filter((x) => x.disponible && f.debe.test(x.nombre) && !f.no?.test(x.nombre) && !frescos.no.test(x.nombre) && f.formato.test(x.nombre))
        .sort((a, z) => a.precio - z.precio)[0];
      if (!o) continue;
      if (detalle) console.log(`   fresco ${f.nombre} ⇐ ${t} ${o.nombre} ${o.precio}`);
      precios.push({ t, p: o.precio, n: o.precioNormal, u: o.url, s: o.id, m: "nombre" });
      if (!foto && ORDEN_FOTO[pais].includes(t) && o.imagen) foto = o.imagen;
    }
    if (precios.length < 2 || !foto) {
      if (detalle) console.log(`   fresco sin suficientes tiendas: ${f.nombre} (${precios.length})`);
      continue;
    }
    fotos[aSlug(f.nombre)] = foto;
    elegidos.push({
      id: aSlug(f.nombre), nombre: f.nombre, marca: "", cat: "frescos", ean: null, popular: 1.5 + precios.length * 0.3,
      medida: { tipo: f.porUnidad ? "un" : "g", valor: f.cantidad, pack: 1 },
      precios: precios.sort((a, z) => a.p - z.p),
    });
  }
  const leidos = [...porTienda.values()].flat().map((o) => o.leido).sort();
  mkdirSync(SALIDA, { recursive: true });
  writeFileSync(
    join(SALIDA, `${pais}.json`),
    JSON.stringify({ pais, leido: leidos.at(-1), tiendas, productos: elegidos }, null, 1),
  );
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(join(CACHE, `fotos-${pais}.json`), JSON.stringify(fotos, null, 1));
  const cuantas = (n: number) => elegidos.filter((p) => p.precios.length === n).length;
  console.log(
    `${pais}: ${elegidos.length} productos (${tiendas.map((_, i) => `${i + 1} tiendas: ${cuantas(i + 1)}`).join(", ")}), ${vacias} búsquedas sin resultado, ${avisos.length} ofertas descartadas`,
  );
  if (detalle) [...new Set(casi)].slice(0, 400).forEach((a) => console.log("   casi " + a));
  if (detalle) avisos.slice(0, 60).forEach((a) => console.log("   " + a));
  for (const t of tiendas) if (!existsSync(join(CACHE, t)) || !readdirSync(join(CACHE, t)).length) console.log(`   ojo: ${t} no tiene lecturas`);
}
