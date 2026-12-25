import type { Metadata } from "next";
import { App } from "@/components/App";
import { documentoPorId, documentos } from "@/lib/legal";

export const dynamicParams = false;
export const generateStaticParams = () => documentos.map(({ id }) => ({ documento: id }));

export async function generateMetadata({ params }: PageProps<"/[documento]">): Promise<Metadata> {
  return { title: documentoPorId((await params).documento)?.titulo };
}

export default async function Page({ params }: PageProps<"/[documento]">) {
  const { documento } = await params;
  return <App inicial={{ pantalla: "legal", id: documento }} />;
}
