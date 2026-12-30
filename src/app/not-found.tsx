import type { Metadata } from "next";
import Link from "next/link";
import { Aviso } from "@/componentes/Aviso";
import { Bandera } from "@/componentes/Bandera";
import { LISTA_PAISES } from "@/lib/paises";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NoEncontrada() {
  return (
    <main className="flex-1">
      <Aviso titulo="Este pasillo no existe" acciones={LISTA_PAISES.map((p) => <Link key={p.id} href={`/${p.id}`} className="ficha"><Bandera pais={p.id} /> {p.nombre}</Link>)}>
        La dirección cambió o quedó mal escrita. Elige tu país y seguimos comparando.
      </Aviso>
    </main>
  );
}
