/** Pantallas de la app y su dirección. */
export type Ruta =
  | { pantalla: "inicio" }
  | { pantalla: "servicios" }
  | { pantalla: "servicio"; id: string }
  | { pantalla: "proyectos" }
  | { pantalla: "cotizar" };

export type Pantalla = Ruta["pantalla"];

export const PESTANAS = ["inicio", "servicios", "proyectos", "cotizar"] as const;

/**
 * La vista previa se sirve desde una carpeta cualquiera, sin rutas propias:
 * ahí las pantallas viven en el #ancla.
 */
export const RUTAS_EN_ANCLA = process.env.NEXT_PUBLIC_RUTAS === "ancla";

export function aUrl(r: Ruta): string {
  const camino = r.pantalla === "servicio" ? `servicios/${r.id}` : r.pantalla;
  if (RUTAS_EN_ANCLA) return `#${camino.replace("/", "-")}`;
  return r.pantalla === "inicio" ? "/" : `/${camino}/`;
}

export function desdeUrl({ pathname, hash }: { pathname: string; hash: string }): Ruta {
  const [pantalla, id] = (RUTAS_EN_ANCLA ? hash.slice(1).replace("-", "/") : pathname).split("/").filter(Boolean).map(decodeURIComponent);
  if (pantalla === "servicios") return id ? { pantalla: "servicio", id } : { pantalla };
  if (pantalla === "proyectos" || pantalla === "cotizar") return { pantalla };
  return { pantalla: "inicio" };
}
