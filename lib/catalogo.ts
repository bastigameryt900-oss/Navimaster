import datos from "@/data/catalogo.json";
import type { Mundo } from "./paleta";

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

/** Los servicios, precios, proyectos y textos del estudio. De aquí salen también los precios de la web (web/datos.ts). */
export const servicios: Servicio[] = datos.servicios;
export const proyectos: Proyecto[] = datos.proyectos;
export const { estudio, portada, actualizado } = datos;

/** El color de cada servicio: el de su tarjeta, su ficha y su video 3D. */
const COLOR: Record<string, Mundo> = { bots: "azul", web: "amarillo", apps: "celeste", reels: "rojo", video: "verde", medida: "naranja" };
export const mundo = (s: Servicio) => COLOR[s.id] ?? "celeste";

/** Se encargan de a varios; un bot o una página, de a uno. */
export const porUnidad = (s: Servicio) => s.id === "reels" || s.id === "video";

export const servicioPorId = (id: string) => servicios.find((s) => s.id === id);
export const desde = (s: Servicio) => Math.min(...s.opciones.map((o) => o.precio));

const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
export const pesos = (n: number) => clp.format(n);

/** Pone los precios de ahora en una frase: «parten en {bots}». */
export const conPrecios = (frase: string) =>
  frase.replace(/\{(\w+)\}/g, (hueco, id) => {
    const s = servicioPorId(id);
    return s?.opciones.length ? pesos(desde(s)) : hueco;
  });
