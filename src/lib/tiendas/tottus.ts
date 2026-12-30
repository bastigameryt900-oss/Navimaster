import { leer, precioNormalCreible } from "./http.ts";
import type { Fuente, OfertaCruda } from "./tipos.ts";

type ProductoTottus = {
  productId: string;
  skuId: string;
  displayName: string;
  brand?: string;
  url: string;
  mediaUrls?: string[];
  measurements?: { format?: string };
  sellerName?: string;
  prices?: { type: string; crossed: boolean; price: string[] }[];
};

const aNumero = (s: string | undefined) => Number(String(s ?? "").replace(/\./g, "").replace(",", ".")) || 0;

export async function buscarTottus(fuente: Fuente, texto: string, cuantos = 48): Promise<OfertaCruda[]> {
  const html = await leer(fuente.tienda, `https://${fuente.host}/tottus-cl/buscar?${new URLSearchParams({ Ntt: texto })}`, 30_000);
  const datos = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html)?.[1];
  if (!datos) return [];
  const resultados: ProductoTottus[] = JSON.parse(datos)?.props?.pageProps?.results ?? [];
  const salida: OfertaCruda[] = [];
  for (const p of resultados.slice(0, cuantos)) {
    // Solo lo que vende Tottus: el resto son vendedores externos del marketplace.
    if (p.sellerName && !/tottus/i.test(p.sellerName)) continue;
    // El precio con tarjeta del banco no es comparable: se usa el precio para todo público.
    const publico = p.prices?.find((x) => !x.crossed && !/cmr|card/i.test(x.type));
    const precio = aNumero(publico?.price?.[0]);
    if (!precio) continue;
    const formato = p.measurements?.format ?? "";
    const nombre = p.displayName.replace(/\s+/g, " ").trim();
    salida.push({
      tienda: fuente.tienda,
      id: p.skuId ?? p.productId,
      nombre: /\d/.test(nombre) || !formato ? nombre : `${nombre} ${formato}`,
      marca: (p.brand ?? "").trim(),
      ean: null,
      ref: null,
      precio,
      precioNormal: precioNormalCreible(precio, aNumero(p.prices?.find((x) => x.crossed)?.price?.[0])),
      url: p.url.split("?")[0],
      imagen: p.mediaUrls?.[0] ?? null,
      disponible: true,
      categoria: null,
    });
  }
  return salida;
}
