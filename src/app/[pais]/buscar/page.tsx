import type { Metadata } from "next";
import { Suspense } from "react";
import { Esqueleto } from "@/componentes/Esqueleto";
import { Pagina } from "@/componentes/Pagina";
import { Buscar } from "@/vistas/Buscar";

export async function generateMetadata({ params }: PageProps<"/[pais]/buscar">): Promise<Metadata> {
  return { title: "Pasillos y productos", alternates: { canonical: `/${(await params).pais}/buscar` } };
}

export default function Page() {
  return <Pagina><Suspense fallback={<Esqueleto titulo="Todos los pasillos" />}><Buscar /></Suspense></Pagina>;
}
