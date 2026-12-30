export type Categoria =
  | "despensa" | "lacteos" | "desayuno" | "bebidas" | "frescos"
  | "carnes" | "limpieza" | "cuidado" | "mascotas";

export type Busqueda = {
  q: string;
  cat: Categoria;
  debe: RegExp;
  no?: RegExp;
  /** Cuántos productos distintos conservar de esta búsqueda. */
  top: number;
};
