"use client";

import { useCatalogo } from "@/lib/contexto";
import { fechaLarga, lista } from "@/lib/formato";
import { Enlace } from "@/lib/nav";
import { sinPrecios } from "@/lib/paises";
import { Logo } from "./Logo";

export function Pie() {
  const { catalogo, pais } = useCatalogo();
  const cerradas = sinPrecios(pais).filter((t) => t.estado === "no-deja").map((t) => t.nombre);
  return (
    <footer className="mt-auto border-t border-linea bg-pared pb-28 pt-10 text-[0.92rem] text-texto-2 lg:pb-14">
      <div className="envoltura grid gap-x-12 gap-y-6 md:grid-cols-[auto_1fr_1fr]">
        <div className="text-texto"><Logo /></div>
        <div className="space-y-3">
          <p>Precios de las tiendas en línea leídos el <b className="text-texto">{fechaLarga(pais, catalogo.leido)}</b>. En el local pueden cambiar: confirma en la caja o en el sitio antes de comprar.</p>
          {cerradas.length > 0 && <p>{lista(cerradas)} no dejan leer sus precios de forma automática. Los respetamos: puedes abrir su buscador desde cada producto y anotar el precio que viste.</p>}
        </div>
        <div className="space-y-3">
          <p>Precio Justo no vende ni despacha nada: compara y te lleva a la tienda. No tiene relación con los supermercados. Las marcas y las fotos son de sus dueños.</p>
          <p>Tu {pais.palabras.canasta} y los precios que anotas se guardan solo en este dispositivo.</p>
          <p className="flex flex-wrap gap-x-5"><Enlace a={`/${pais.id}/supermercados`} className="inline-flex min-h-11 items-center font-semibold text-texto underline underline-offset-4">Cómo comparamos</Enlace></p>
        </div>
      </div>
    </footer>
  );
}
