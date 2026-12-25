import { estudio, pesos, type Servicio } from "./catalogo";
import type { Linea } from "./cotizacion";

/** Los mismos saludos que usa aurorastudios.shop, para que en el chat todo llegue igual. */
export const SALUDO = "Hola Aurora Studios, quiero hablar sobre un proyecto.";
export const preguntaPor = (s: Servicio) => `Hola Aurora Studios, quiero saber más sobre ${s.nombre}.`;

export const enlaceWhatsApp = (texto = SALUDO) => `https://wa.me/${estudio.whatsapp}?text=${encodeURIComponent(texto)}`;

export type Solicitud = { nombre: string; correo: string; presupuesto?: string; descripcion: string };

export function mensajeCotizacion(s: Solicitud, lineas: Linea[], total: number) {
  return [
    "Hola Aurora Studios, quiero cotizar un proyecto.",
    "",
    `Nombre: ${s.nombre.trim()}`,
    `Correo: ${s.correo.trim()}`,
    "",
    "Servicios:",
    ...lineas.map(({ servicio, opcion, cantidad }) =>
      opcion
        ? `• ${cantidad > 1 ? `${cantidad} × ` : ""}${servicio.nombre} (${opcion.nombre}): ${pesos(opcion.precio * cantidad)}`
        : `• ${servicio.nombre}: ${servicio.precioTexto?.toLowerCase()}`,
    ),
    ...(total ? [`Total con precios publicados: ${pesos(total)} CLP`] : []),
    ...(s.presupuesto ? [`Presupuesto aproximado: ${s.presupuesto}`] : []),
    "",
    "Descripción:",
    s.descripcion.trim(),
    "",
    "Enviado desde la app de Aurora Studios",
  ].join("\n");
}
