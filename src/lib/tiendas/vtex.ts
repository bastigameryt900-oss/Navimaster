import { leer, limpiarEan, precioNormalCreible } from "./http.ts";
import type { Fuente, OfertaCruda } from "./tipos.ts";

type OfertaVtex = { Price: number; ListPrice: number; IsAvailable: boolean };
type ItemVtex = {
  itemId: string;
  name: string;
  nameComplete?: string;
  ean?: string;
  images?: { imageUrl: string }[];
  sellers?: { sellerDefault?: boolean; commertialOffer: OfertaVtex }[];
};
type ProductoVtex = {
  productId: string;
  productName: string;
  brand?: string;
  productReference?: string;
  linkText: string;
  categories?: string[];
  items: ItemVtex[];
};

function aOfertas(fuente: Fuente, productos: ProductoVtex[]): OfertaCruda[] {
  const salida: OfertaCruda[] = [];
  for (const p of productos) {
    for (const it of p.items ?? []) {
      const venta = (it.sellers?.find((s) => s.sellerDefault) ?? it.sellers?.[0])?.commertialOffer;
      if (!venta || !(venta.Price > 0)) continue;
      const nombre = p.items.length > 1 ? (it.nameComplete ?? `${p.productName} ${it.name}`) : p.productName;
      salida.push({
        tienda: fuente.tienda,
        id: it.itemId,
        nombre: nombre.replace(/\s+/g, " ").trim(),
        marca: (p.brand ?? "").trim(),
        ean: limpiarEan(it.ean),
        ref: fuente.grupoRef && p.productReference ? `${fuente.grupoRef}:${p.productReference}` : null,
        precio: venta.Price,
        precioNormal: precioNormalCreible(venta.Price, venta.ListPrice),
        url: `https://${fuente.hostPublico}/${p.linkText}/p`,
        imagen: it.images?.[0]?.imageUrl?.split("?")[0] ?? null,
        disponible: venta.IsAvailable !== false,
        categoria: p.categories?.[0] ?? null,
      });
    }
  }
  return salida;
}

export async function buscarVtex(fuente: Fuente, texto: string, cuantos = 30, ean?: string): Promise<OfertaCruda[]> {
  // VTEX rechaza los espacios como "+": hay que mandarlos como %20.
  const q = `${ean ? `fq=alternateIds_Ean:${ean}` : `ft=${encodeURIComponent(texto)}`}&_from=0&_to=${cuantos - 1}&O=OrderByTopSaleDESC`;
  const cuerpo = await leer(fuente.tienda, `https://${fuente.host}/api/catalog_system/pub/products/search?${q}`);
  return aOfertas(fuente, JSON.parse(cuerpo) as ProductoVtex[]);
}

/** Relee productos puntuales por su identificador: es lo que usa el botón "Verificar precios ahora". */
export async function releerVtex(fuente: Fuente, ids: string[]): Promise<OfertaCruda[]> {
  const q = ids.map((id) => `fq=skuId:${encodeURIComponent(id)}`).join("&");
  const cuerpo = await leer(fuente.tienda, `https://${fuente.host}/api/catalog_system/pub/products/search?${q}`, 8_000);
  return aOfertas(fuente, JSON.parse(cuerpo) as ProductoVtex[]).filter((o) => ids.includes(o.id));
}
