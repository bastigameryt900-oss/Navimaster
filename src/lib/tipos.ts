import type { Medida } from "./texto.ts";

export type { Medida };

export type PaisId = "cl" | "ar" | "pe" | "co" | "cr";

export type CategoriaId = "despensa" | "lacteos" | "desayuno" | "bebidas" | "frescos" | "carnes" | "limpieza" | "cuidado" | "mascotas";

export type Precio = {
  /** Tienda, por ejemplo "cl-jumbo". */
  t: string;
  p: number;
  /** Precio sin oferta, si la tienda lo publica. */
  n: number | null;
  /** Página del producto en la tienda. */
  u: string;
  /** Código del producto dentro de la tienda. */
  s: string;
  /** Cómo se reconoció: por código de barras o por marca, tamaño y nombre. */
  m: "ean" | "nombre";
};

export type Producto = {
  id: string;
  nombre: string;
  marca: string;
  cat: CategoriaId;
  medida: Medida | null;
  ean: string | null;
  popular: number;
  /** Solo en los productos traídos con la búsqueda en vivo: la foto queda en el sitio de la tienda. */
  foto?: string;
  /** Ordenados del más barato al más caro. */
  precios: Precio[];
};

export type Catalogo = {
  pais: PaisId;
  /** Fecha y hora de la última lectura, en ISO. */
  leido: string;
  tiendas: string[];
  productos: Producto[];
};
