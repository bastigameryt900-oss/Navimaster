import type { PaisId } from "./tipos.ts";

/** Fotos recortadas por scripts/precios/fotos.ts. */
export const FOTO_CANASTA = "/productos/canasta.webp";
export const rutaFoto = (pais: PaisId, id: string) => `/productos/${pais}/${id}.webp`;
