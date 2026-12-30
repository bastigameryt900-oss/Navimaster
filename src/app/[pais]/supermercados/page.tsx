import type { Metadata } from "next";
import { Pagina } from "@/componentes/Pagina";
import { Supermercados } from "@/vistas/Supermercados";

export async function generateMetadata({ params }: PageProps<"/[pais]/supermercados">): Promise<Metadata> {
  return { title: "Qué supermercado sale más barato", alternates: { canonical: `/${(await params).pais}/supermercados` } };
}

export default function Page() {
  return <Pagina><Supermercados /></Pagina>;
}
