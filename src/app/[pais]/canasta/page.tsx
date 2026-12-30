import type { Metadata } from "next";
import { Suspense } from "react";
import { Pagina } from "@/componentes/Pagina";
import { esPais, PAISES } from "@/lib/paises";
import { Canasta } from "@/vistas/Canasta";

export async function generateMetadata({ params }: PageProps<"/[pais]/canasta">): Promise<Metadata> {
  const { pais } = await params;
  return { title: `Mi ${esPais(pais) ? PAISES[pais].palabras.canasta : "canasta"}`, robots: { index: false } };
}

export default function Page() {
  return <Pagina><Suspense fallback={<div className="min-h-[80dvh]" />}><Canasta /></Suspense></Pagina>;
}
