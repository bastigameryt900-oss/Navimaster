import type { Metadata } from "next";
import { App } from "@/components/App";
import { servicioPorId, servicios } from "@/lib/catalogo";

export const dynamicParams = false;
export const generateStaticParams = () => servicios.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: PageProps<"/servicios/[id]">): Promise<Metadata> {
  const s = servicioPorId((await params).id);
  return { title: s?.nombre, description: s?.descripcion };
}

export default async function Page({ params }: PageProps<"/servicios/[id]">) {
  const { id } = await params;
  return <App inicial={{ pantalla: "servicio", id }} />;
}
