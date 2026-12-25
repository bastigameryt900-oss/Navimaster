import datos from "@/data/catalogo.json";

export type Opcion = { id: string; nombre: string; precio: number };
export type Servicio = {
  id: string;
  nombre: string;
  descripcion: string;
  incluye: string[];
  opciones: Opcion[];
  beneficio?: string;
  gancho?: string;
  /** Solo en lo que no tiene precio publicado: "Según alcance". */
  precioTexto?: string;
};
export type Imagen = { src: string; ancho: number; alto: number; alt: string };
export type Proyecto = {
  id: string;
  nombre: string;
  categoria: string;
  cliente: string;
  descripcion: string;
  resena: { texto: string; autor: string; estrellas: number };
  url: string;
  ancha: Imagen;
  movil: Imagen;
  detalles: (Imagen & { nombre: string; url: string })[];
};

/** Todo lo que hay en aurorastudios.shop, tal como lo deja `npm run importar`. */
export const servicios: Servicio[] = datos.servicios;
export const proyectos: Proyecto[] = datos.proyectos;
export const { estudio, portada } = datos;

/** El color del escenario de cada servicio: tinta, sol o crema, como sus videos 3D. */
const MUNDOS: Record<string, "tinta" | "sol" | "crema"> = { bots: "tinta", web: "sol", reels: "crema", video: "tinta", medida: "sol" };
export const mundo = (s: Servicio) => MUNDOS[s.id] ?? "crema";

/** Se encargan de a varios; un bot o una página, de a uno. */
export const porUnidad = (s: Servicio) => s.id === "reels" || s.id === "video";

export const servicioPorId = (id: string) => servicios.find((s) => s.id === id);
export const desde = (s: Servicio) => Math.min(...s.opciones.map((o) => o.precio));

const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
export const pesos = (n: number) => clp.format(n);
