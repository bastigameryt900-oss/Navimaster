"use client";

import { useCatalogo } from "@/lib/contexto";
import { cerrar, usePanel } from "@/lib/panel";
import { Chat } from "./Chat";
import { Escaner } from "./Escaner";
import { Hoja } from "./Hoja";
import { Justo } from "./Justo";
import { SelectorPais } from "./SelectorPais";

/** Los paneles que se abren desde cualquier página. */
export function Paneles() {
  const { pais } = useCatalogo();
  const { cual } = usePanel();
  return (
    <>
      <Hoja abierta={cual === "chat"} alCerrar={cerrar} titulo="Justo" lado="derecha" icono={<Justo tamano={42} />}><Chat key={pais.id} /></Hoja>
      <Hoja abierta={cual === "paises"} alCerrar={cerrar} titulo="¿Dónde compras?"><SelectorPais /></Hoja>
      <Hoja abierta={cual === "escaner"} alCerrar={cerrar} titulo="Código de barras"><Escaner /></Hoja>
    </>
  );
}
