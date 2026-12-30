import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Pagina } from "@/componentes/Pagina";
import { estrellas } from "@/lib/calculos";
import { precio } from "@/lib/formato";
import { esPais, PAISES, tienda } from "@/lib/paises";
import { catalogoDe } from "@/lib/servidor/catalogos";
import { SITIO } from "@/lib/sitio";
import { Producto } from "@/vistas/Producto";

type Props = PageProps<"/[pais]/producto/[slug]">;

/** Los productos estrella quedan listos de antemano; el resto se arma en la primera visita y queda guardado. */
export async function generateStaticParams({ params }: { params: { pais: string } }) {
  return esPais(params.pais) ? estrellas(await catalogoDe(params.pais), 10).map((p) => ({ slug: p.id })) : [];
}

async function buscar(params: Props["params"]) {
  const { pais, slug } = await params;
  const p = esPais(pais) ? (await catalogoDe(pais)).productos.find((x) => x.id === slug) : undefined;
  return p && esPais(pais) ? { p, pais: PAISES[pais] } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const x = await buscar(params);
  if (!x) return { title: "Producto no encontrado" };
  const { p, pais } = x;
  const description = `${precio(pais, p.precios[0].p)} en ${tienda(p.precios[0].t).nombre}. Compara su precio en ${p.precios.length} supermercados de ${pais.nombre}.`;
  return { title: p.nombre, description, alternates: { canonical: `/${pais.id}/producto/${p.id}` }, openGraph: { title: p.nombre, description } };
}

export default async function Page({ params }: Props) {
  const x = await buscar(params);
  if (!x) notFound();
  const { p, pais } = x;
  const datos = {
    "@context": "https://schema.org", "@type": "Product", name: p.nombre, image: `${SITIO}/productos/${pais.id}/${p.id}.webp`,
    ...(p.marca && { brand: { "@type": "Brand", name: p.marca } }), ...(p.ean && { gtin: p.ean }),
    offers: { "@type": "AggregateOffer", priceCurrency: pais.moneda.codigo, lowPrice: p.precios[0].p, highPrice: p.precios.at(-1)!.p, offerCount: p.precios.length },
  };
  return (
    <Pagina>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datos).replace(/</g, "\\u003c") }} />
      <Producto key={p.id} id={p.id} />
    </Pagina>
  );
}
