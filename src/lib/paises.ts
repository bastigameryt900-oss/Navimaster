import type { CategoriaId, PaisId } from "./tipos.ts";

export type Tienda = {
  id: string;
  nombre: string;
  /** Nombre para espacios chicos (columnas del 3D, gráficos). */
  corto: string;
  /** Empresa dueña de la cadena. */
  grupo: string;
  web: string;
  buscar: (texto: string) => string;
  /**
   * "con-precios": su catálogo público se puede leer.
   * "no-deja": el sitio rechaza lectores automáticos, y se respeta.
   * "pendiente": todavía no está conectada.
   */
  estado: "con-precios" | "no-deja" | "pendiente";
};

export type Pais = {
  id: PaisId;
  nombre: string;
  gentilicio: string;
  idioma: string;
  zona: string;
  /** Código numérico ISO, para ubicarlo en el mapa. */
  iso: string;
  moneda: { simbolo: string; miles: string; decimal: string; decimales: 0 | 2; nombre: string; codigo: string };
  /** Cómo se les dice a las cosas en cada país. */
  palabras: { canasta: string; ejemplo: string[] };
  tiendas: Tienda[];
};

const q = (t: string) => encodeURIComponent(t);
const vtex = (web: string) => (t: string) => `${web}/${q(t)}?_q=${q(t)}&map=ft`;

const t = (id: string, nombre: string, corto: string, grupo: string, web: string, buscar?: (x: string) => string, estado: Tienda["estado"] = "con-precios"): Tienda => ({
  id, nombre, corto, grupo, web, buscar: buscar ?? vtex(web), estado,
});

export const PAISES: Record<PaisId, Pais> = {
  cl: {
    id: "cl",
    nombre: "Chile",
    gentilicio: "chilenos",
    idioma: "es-CL",
    zona: "America/Santiago",
    iso: "152",
    moneda: { simbolo: "$", miles: ".", decimal: ",", decimales: 0, nombre: "pesos chilenos", codigo: "CLP" },
    palabras: { canasta: "canasta", ejemplo: ["leche colun", "palta", "detergente ariel", "pan de molde"] },
    tiendas: [
      t("cl-jumbo", "Jumbo", "Jumbo", "Cencosud", "https://www.jumbo.cl", (x) => `https://www.jumbo.cl/busqueda?ft=${q(x)}`),
      t("cl-santaisabel", "Santa Isabel", "Sta. Isabel", "Cencosud", "https://www.santaisabel.cl", (x) => `https://www.santaisabel.cl/busqueda?ft=${q(x)}`),
      t("cl-tottus", "Tottus", "Tottus", "Falabella", "https://www.tottus.cl", (x) => `https://www.tottus.cl/tottus-cl/buscar?Ntt=${q(x)}`),
      t("cl-acuenta", "aCuenta", "aCuenta", "Walmart Chile", "https://www.acuenta.cl", (x) => `https://www.acuenta.cl/search?name=${q(x)}`),
      t("cl-lider", "Líder", "Líder", "Walmart Chile", "https://www.lider.cl/supermercado", (x) => `https://super.lider.cl/search?q=${q(x)}`, "no-deja"),
      t("cl-unimarc", "Unimarc", "Unimarc", "SMU", "https://www.unimarc.cl", (x) => `https://www.unimarc.cl/search?q=${q(x)}`, "no-deja"),
      t("cl-alvi", "Alvi", "Alvi", "SMU", "https://www.alvi.cl", (x) => `https://www.alvi.cl/search?q=${q(x)}`, "no-deja"),
    ],
  },
  ar: {
    id: "ar",
    nombre: "Argentina",
    gentilicio: "argentinos",
    idioma: "es-AR",
    zona: "America/Argentina/Buenos_Aires",
    iso: "032",
    moneda: { simbolo: "$", miles: ".", decimal: ",", decimales: 2, nombre: "pesos argentinos", codigo: "ARS" },
    palabras: { canasta: "changuito", ejemplo: ["yerba mate", "aceite girasol", "leche", "papel higiénico"] },
    tiendas: [
      t("ar-carrefour", "Carrefour", "Carrefour", "Carrefour", "https://www.carrefour.com.ar"),
      t("ar-dia", "Día", "Día", "Día", "https://diaonline.supermercadosdia.com.ar"),
      t("ar-jumbo", "Jumbo", "Jumbo", "Cencosud", "https://www.jumbo.com.ar"),
      t("ar-vea", "Vea", "Vea", "Cencosud", "https://www.vea.com.ar"),
      t("ar-masonline", "MasOnline", "MasOnline", "Changomas", "https://www.masonline.com.ar"),
    ],
  },
  pe: {
    id: "pe",
    nombre: "Perú",
    gentilicio: "peruanos",
    idioma: "es-PE",
    zona: "America/Lima",
    iso: "604",
    moneda: { simbolo: "S/ ", miles: ",", decimal: ".", decimales: 2, nombre: "soles", codigo: "PEN" },
    palabras: { canasta: "canasta", ejemplo: ["arroz costeño", "aceite primor", "atún", "leche gloria"] },
    tiendas: [
      t("pe-plazavea", "Plaza Vea", "Plaza Vea", "InRetail", "https://www.plazavea.com.pe"),
      t("pe-wong", "Wong", "Wong", "Cencosud", "https://www.wong.pe"),
      t("pe-metro", "Metro", "Metro", "Cencosud", "https://www.metro.pe"),
    ],
  },
  co: {
    id: "co",
    nombre: "Colombia",
    gentilicio: "colombianos",
    idioma: "es-CO",
    zona: "America/Bogota",
    iso: "170",
    moneda: { simbolo: "$", miles: ".", decimal: ",", decimales: 0, nombre: "pesos colombianos", codigo: "COP" },
    palabras: { canasta: "mercado", ejemplo: ["arroz diana", "café", "aceite", "papel higiénico"] },
    tiendas: [
      t("co-exito", "Éxito", "Éxito", "Grupo Éxito", "https://www.exito.com", (x) => `https://www.exito.com/s?q=${q(x)}`),
      t("co-olimpica", "Olímpica", "Olímpica", "Olímpica", "https://www.olimpica.com"),
      t("co-jumbo", "Jumbo", "Jumbo", "Cencosud", "https://www.jumbocolombia.com"),
    ],
  },
  cr: {
    id: "cr",
    nombre: "Costa Rica",
    gentilicio: "costarricenses",
    idioma: "es-CR",
    zona: "America/Costa_Rica",
    iso: "188",
    moneda: { simbolo: "₡", miles: ".", decimal: ",", decimales: 0, nombre: "colones", codigo: "CRC" },
    palabras: { canasta: "canasta", ejemplo: ["arroz tío pelón", "frijoles", "café 1820", "leche dos pinos"] },
    tiendas: [
      t("cr-walmart", "Walmart", "Walmart", "Walmart", "https://www.walmart.co.cr"),
      t("cr-masxmenos", "Más x Menos", "Más x Menos", "Walmart", "https://www.masxmenos.cr"),
    ],
  },
};

export const LISTA_PAISES = Object.values(PAISES);
export const PAIS_BASE: PaisId = "cl";
export const esPais = (x: string): x is PaisId => Object.hasOwn(PAISES, x);

const TIENDAS = new Map(LISTA_PAISES.flatMap((p) => p.tiendas.map((x) => [x.id, x] as const)));
export const tienda = (id: string): Tienda => TIENDAS.get(id)!;
export const conPrecios = (p: Pais) => p.tiendas.filter((x) => x.estado === "con-precios");
export const sinPrecios = (p: Pais) => p.tiendas.filter((x) => x.estado !== "con-precios");

/** Los pasillos, en el orden en que uno recorre el súper. */
export const CATEGORIAS: { id: CategoriaId; nombre: string; detalle: string }[] = [
  { id: "frescos", nombre: "Frutas y verduras", detalle: "También pan" },
  { id: "lacteos", nombre: "Lácteos y huevos", detalle: "Leche, queso, yogur" },
  { id: "carnes", nombre: "Carnes y congelados", detalle: "Pollo, fiambres, helados" },
  { id: "despensa", nombre: "Despensa", detalle: "Arroz, aceite, pastas" },
  { id: "desayuno", nombre: "Desayuno y dulces", detalle: "Café, cereal, galletas" },
  { id: "bebidas", nombre: "Bebidas", detalle: "Agua, jugos, gaseosas" },
  { id: "limpieza", nombre: "Limpieza", detalle: "Detergente, papel, cloro" },
  { id: "cuidado", nombre: "Cuidado personal", detalle: "Champú, pasta, pañales" },
  { id: "mascotas", nombre: "Mascotas", detalle: "Perros y gatos" },
];
export const categoria = (id: CategoriaId) => CATEGORIAS.find((c) => c.id === id)!;
