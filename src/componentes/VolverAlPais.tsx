"use client";

import { useCatalogo } from "@/lib/contexto";
import { Enlace } from "@/lib/nav";

export function VolverAlPais() {
  const { pais } = useCatalogo();
  return (
    <>
      <Enlace a={`/${pais.id}/buscar`} className="boton">Ver los pasillos</Enlace>
      <Enlace a={`/${pais.id}`} rumbo="va-atras" className="boton boton-claro">Ir al inicio</Enlace>
    </>
  );
}
