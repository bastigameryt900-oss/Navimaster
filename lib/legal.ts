import datos from "@/data/legal.json";
import type { Mundo } from "./paleta";

/** Los textos legales de aurorastudios.shop, palabra por palabra. Los de la web están en web/textos: si cambia uno, cambia el otro. */
export type Bloque = { parrafo?: string; lista?: string[]; columnas?: string[]; filas?: string[][] };
export type Documento = { id: string; titulo: string; fecha: string; entrada: string[]; secciones: { titulo: string; bloques: Bloque[] }[] };

export const documentos: Documento[] = datos;
export const documentoPorId = (id: string) => documentos.find((d) => d.id === id);

/** Cómo se llama cada uno donde no cabe el título entero, y su color. */
export const FICHA: Record<string, { corto: string; mundo: Mundo }> = {
  terminos: { corto: "Términos", mundo: "celeste" },
  privacidad: { corto: "Privacidad", mundo: "azul" },
  cookies: { corto: "Cookies", mundo: "naranja" },
};

/**
 * Los textos hablan del sitio web; esto es lo que hace la app. Si cambia lo que se guarda
 * o se pide (lib/luz.ts, lib/cotizacion.ts, lib/precios.ts, public/sw.js), cambia aquí.
 */
export const EN_LA_APP: Record<string, string[]> = {
  privacidad: [
    "Lo que escribes en Cotizar no se guarda: nos llega solo si envías el mensaje de WhatsApp que arma la app.",
    "No lleva publicidad ni mide lo que haces.",
    "La app instalada consulta al abrirse los precios publicados en aurorastudios.shop.",
  ],
  cookies: [
    "Tampoco usa cookies.",
    "En tu teléfono solo queda si elegiste día o noche, los servicios de tu cotización y la última lista de precios. Desde el navegador, también una copia de las pantallas para abrirla sin conexión.",
    "Nada de eso sale de tu teléfono, y se borra al desinstalar la app o borrar sus datos.",
  ],
};
