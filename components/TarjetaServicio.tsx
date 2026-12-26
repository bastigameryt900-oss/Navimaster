"use client";

import { useRef } from "react";
import { desde, mundo, pesos, type Servicio } from "@/lib/catalogo";
import { Enlace } from "./Navegacion";
import { Escena } from "./ui/Escena";
import { Adelante } from "./ui/Iconos";

export const PrecioDesde = ({ servicio: s, className = "" }: { servicio: Servicio; className?: string }) =>
  s.opciones.length ? (
    <span className={`desde ${className}`}>
      desde <b>{pesos(desde(s))}</b> <small>CLP</small>
    </span>
  ) : (
    <span className={`desde ${className}`}>
      <b>{s.precioTexto}</b>
    </span>
  );

/** Un servicio en su gajo. El fondo de la tarjeta es el mismo color que el de su video. */
export function TarjetaServicio({ servicio, amplia = false, prioridad = false }: { servicio: Servicio; amplia?: boolean; prioridad?: boolean }) {
  const cuerpo = useRef<HTMLElement>(null);
  const largo = Math.max(...servicio.nombre.split(" ").map((p) => p.length));
  return (
    <article ref={cuerpo} className="servicio gajo" data-mundo={mundo(servicio)} data-amplia={amplia}>
      <Enlace a={{ pantalla: "servicio", id: servicio.id }} className="servicio-enlace" data-mueve=".servicio" alIr={() => ({ origen: cuerpo.current })}>
        <span className="servicio-texto">
          <span className="servicio-nombre" data-largo={largo > 10 ? "" : undefined}>
            {servicio.nombre}
          </span>
          {amplia && <span className="servicio-detalle">{servicio.beneficio ?? servicio.gancho}</span>}
          <PrecioDesde servicio={servicio} className="gajo" />
        </span>
        <Escena servicio={servicio} prioridad={prioridad} />
        <span className="servicio-flecha gajo" aria-hidden="true">
          <Adelante />
        </span>
      </Enlace>
    </article>
  );
}
