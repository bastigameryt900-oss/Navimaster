import type { Metadata } from "next";
import { Pagina } from "@/componentes/Pagina";
import { LISTA_PAISES } from "@/lib/paises";
import { Inicio } from "@/vistas/Inicio";

export async function generateMetadata({ params }: PageProps<"/[pais]">): Promise<Metadata> {
  const { pais } = await params;
  return { alternates: { canonical: `/${pais}`, languages: Object.fromEntries(LISTA_PAISES.map((p) => [p.idioma, `/${p.id}`])) } };
}

export default function Page() {
  return <Pagina><Inicio /></Pagina>;
}
