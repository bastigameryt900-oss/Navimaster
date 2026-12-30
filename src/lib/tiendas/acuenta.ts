import { leer, limpiarEan, precioNormalCreible } from "./http.ts";
import type { Fuente, OfertaCruda } from "./tipos.ts";

type ProductoAcuenta = {
  name: string;
  price: number;
  previousPrice: number | null;
  photosUrl: string | string[] | null;
  sku: string;
  ean: string | string[] | null;
  slug: string;
  brand: string | null;
  isActive: boolean;
  isAvailable: boolean;
  seller: unknown;
};

/** El sitio envía los datos en fragmentos numerados: `e5:{...}`, donde "$e6" apunta al fragmento e6. */
function fragmentos(html: string): Map<string, string> {
  let flujo = "";
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)) flujo += JSON.parse(m[1]) as string;
  const mapa = new Map<string, string>();
  for (const linea of flujo.split("\n")) {
    const corte = linea.indexOf(":");
    if (corte > 0 && corte < 8 && /^[0-9a-f]+$/.test(linea.slice(0, corte))) mapa.set(linea.slice(0, corte), linea.slice(corte + 1));
  }
  return mapa;
}

export async function buscarAcuenta(fuente: Fuente, texto: string, cuantos = 40): Promise<OfertaCruda[]> {
  const html = await leer(fuente.tienda, `https://${fuente.host}/search?${new URLSearchParams({ name: texto })}`, 30_000);
  const mapa = fragmentos(html);
  const lista = (v: string | string[] | null): string[] => {
    if (Array.isArray(v)) return v;
    if (typeof v !== "string") return [];
    const ref = v.startsWith("$") ? mapa.get(v.slice(1)) : undefined;
    if (!ref) return v.startsWith("$") ? [] : [v];
    try {
      const x: unknown = JSON.parse(ref);
      return Array.isArray(x) ? x.map(String) : [];
    } catch {
      return [];
    }
  };
  const salida: OfertaCruda[] = [];
  for (const crudo of mapa.values()) {
    if (salida.length >= cuantos) break;
    if (!crudo.startsWith("{") || !crudo.includes('"CatalogProductModel"')) continue;
    let p: ProductoAcuenta;
    try {
      p = JSON.parse(crudo) as ProductoAcuenta;
    } catch {
      continue;
    }
    if (!(p.price > 0) || p.isActive === false) continue;
    salida.push({
      tienda: fuente.tienda,
      id: String(p.sku),
      nombre: p.name.replace(/\s+/g, " ").trim(),
      marca: (p.brand ?? "").trim(),
      ean: limpiarEan(lista(p.ean)[0]),
      ref: null,
      precio: p.price,
      precioNormal: precioNormalCreible(p.price, p.previousPrice),
      url: `https://${fuente.hostPublico}/p/${p.slug}`,
      imagen: lista(p.photosUrl)[0] ?? null,
      disponible: p.isAvailable !== false,
      categoria: null,
    });
  }
  return salida;
}
