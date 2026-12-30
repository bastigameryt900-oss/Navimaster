import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BarraInferior, BotonJusto, Cabecera } from "@/componentes/Cabecera";
import { Paneles } from "@/componentes/Paneles";
import { Pie } from "@/componentes/Pie";
import { ProveedorCatalogo } from "@/lib/contexto";
import { lista } from "@/lib/formato";
import { conPrecios, esPais, LISTA_PAISES, PAISES } from "@/lib/paises";
import { catalogoDe } from "@/lib/servidor/catalogos";

export const generateStaticParams = () => LISTA_PAISES.map(({ id }) => ({ pais: id }));

export async function generateMetadata({ params }: LayoutProps<"/[pais]">): Promise<Metadata> {
  const { pais } = await params;
  if (!esPais(pais)) return {};
  const p = PAISES[pais];
  const titulo = `Precio Justo ${p.nombre}: compara precios de supermercado`;
  const description = `Encuentra dónde está más barato cada producto en ${p.nombre}: ${lista(conPrecios(p).map((t) => t.nombre))}. Arma tu ${p.palabras.canasta} y mira en qué supermercado sale menos.`;
  return {
    title: { default: titulo, template: `%s | Precio Justo ${p.nombre}` },
    description,
    openGraph: { siteName: "Precio Justo", type: "website", locale: p.idioma.replace("-", "_"), title: titulo, description },
  };
}

export default async function PaisLayout({ children, params }: LayoutProps<"/[pais]">) {
  const { pais } = await params;
  if (!esPais(pais)) notFound();
  return (
    <ProveedorCatalogo catalogo={await catalogoDe(pais)}>
      <Cabecera />
      <main id="contenido" className="flex-1">{children}</main>
      <Pie />
      <BarraInferior />
      <BotonJusto />
      <Paneles />
    </ProveedorCatalogo>
  );
}
