/** Un producto tal como lo publica una tienda, ya normalizado. */
export type OfertaCruda = {
  tienda: string;
  /** Identificador del producto dentro de la tienda. */
  id: string;
  nombre: string;
  marca: string;
  /** Código de barras. `null` cuando la tienda no lo publica. */
  ean: string | null;
  /** Código interno compartido entre cadenas del mismo grupo (Jumbo y Santa Isabel, por ejemplo). */
  ref: string | null;
  precio: number;
  /** Precio sin oferta, solo si es mayor que `precio` y creíble. */
  precioNormal: number | null;
  url: string;
  imagen: string | null;
  disponible: boolean;
  categoria: string | null;
};

export type Plataforma = "vtex" | "acuenta" | "tottus";

/** Datos que el adaptador necesita para leer el catálogo público de una tienda. */
export type Fuente = {
  tienda: string;
  plataforma: Plataforma;
  /** Host desde donde se lee el catálogo. */
  host: string;
  /** Host que ve la persona al abrir el producto. */
  hostPublico: string;
  /** Cadenas del mismo grupo comparten códigos internos. */
  grupoRef?: string;
};

export class TiendaNoDisponible extends Error {
  estado: number;
  constructor(tienda: string, estado: number, detalle = "") {
    super(`${tienda}: el sitio respondió ${estado}${detalle ? ` (${detalle})` : ""}`);
    this.name = "TiendaNoDisponible";
    this.estado = estado;
  }
}
