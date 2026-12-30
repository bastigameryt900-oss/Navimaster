import type { MetadataRoute } from "next";
import { LISTA_PAISES } from "@/lib/paises";
import { catalogoDe } from "@/lib/servidor/catalogos";
import { SITIO } from "@/lib/sitio";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const porPais = await Promise.all(
    LISTA_PAISES.map(async ({ id }) => {
      const { leido, productos } = await catalogoDe(id);
      return ["", "/buscar", "/supermercados", ...productos.map((p) => `/producto/${p.id}`)].map((r) => ({ url: `${SITIO}/${id}${r}`, lastModified: leido }));
    }),
  );
  return porPais.flat();
}
