import catalogo from "../data/catalogo.json";
import explica from "../data/video-servicios.json";
import capitulos from "../data/video-proceso.json";
import { COLORES, FILA, NOCHE, BLANCO, type Mundo } from "../lib/paleta";
import en from "./textos/en.json";
import es from "./textos/es.json";
import pt from "./textos/pt.json";

/** Todo lo que comparten las páginas: idiomas, direcciones, precios y contacto. */
export type Textos = typeof es;
export type Idioma = "es" | "en" | "pt";
export const TEXTOS: Record<Idioma, Textos> = { es, en: en as Textos, pt: pt as Textos };
export const IDIOMAS: Record<Idioma, { nombre: string; html: string; hreflang: string; og: string }> = {
  es: { nombre: "Español", html: "es-CL", hreflang: "es", og: "es_CL" },
  en: { nombre: "English", html: "en-GB", hreflang: "en", og: "en_GB" },
  pt: { nombre: "Português", html: "pt-BR", hreflang: "pt-BR", og: "pt_BR" },
};
export const LENGUAS = Object.keys(IDIOMAS) as Idioma[];

export const WEB = "https://aurorastudios.shop";
export const ESTUDIO = "Aurora Studios AI Development";
export const WHATSAPP = { numero: "56920999516", visible: "+56 9 2099 9516" };
export const INSTAGRAM = { cuenta: "aurorastudioscl", url: "https://instagram.com/aurorastudioscl" };
export const haciaWhatsapp = (mensaje: string) => `https://wa.me/${WHATSAPP.numero}?text=${encodeURIComponent(mensaje)}`;

export type Pagina = "inicio" | "terminos" | "cookies" | "privacidad";
export const RUTAS: Record<Pagina, Record<Idioma, string>> = {
  inicio: { es: "/", en: "/en/", pt: "/pt/" },
  terminos: { es: "/terminos/", en: "/en/terms/", pt: "/pt/termos/" },
  cookies: { es: "/cookies/", en: "/en/cookies/", pt: "/pt/cookies/" },
  privacidad: { es: "/privacidad/", en: "/en/privacy/", pt: "/pt/privacidade/" },
};
/** El color con que se entra a cada página. */
export const MUNDO_DE: Record<Pagina, Mundo> = { inicio: "azul", terminos: "azul", cookies: "naranja", privacidad: "verde" };
export const FECHAS = { terminos: "2026-10-25", cookies: "2026-11-11", privacidad: "2026-11-23" } as const;

export type Servicio = "bots" | "web" | "apps" | "reels" | "video";
/** De cuándo son los precios: la app instalada solo toma los que no son más antiguos que los suyos. */
export const ACTUALIZADO = catalogo.actualizado;
const COLOR: Record<Servicio, Mundo> = { bots: "azul", web: "amarillo", apps: "celeste", reels: "rojo", video: "verde" };
/** Los servicios con su color y sus precios publicados. El que no tiene, va a medida. El proyecto libre es aparte. */
export const SERVICIOS = (Object.keys(COLOR) as Servicio[]).map((id) => ({ id, mundo: COLOR[id], precios: catalogo.servicios.find((s) => s.id === id)!.opciones.map((o) => o.precio) }));

const FORMATO: Record<Idioma, (n: number) => string> = {
  es: (n) => `$${n.toLocaleString("es-CL")}`,
  en: (n) => `$${n.toLocaleString("en-GB")}`,
  pt: (n) => `$\u00a0${n.toLocaleString("pt-BR")}`,
};
export const pesos = (l: Idioma, n: number) => FORMATO[l](n);
/** «desde $70.000», o cómo se cobra lo que no tiene precio fijo. */
export const precioDesde = (l: Idioma, s: (typeof SERVICIOS)[number]) => (s.precios.length ? `${TEXTOS[l].common.from} ${pesos(l, Math.min(...s.precios))}` : TEXTOS[l].services.items.apps.price);
/** Rellena los huecos {así} de una frase. */
export const con = (frase: string, valores: Record<string, string | number>) => frase.replace(/\{(\w+)\}/g, (_, k) => String(valores[k] ?? `{${k}}`));

type Captura = { src: string; ancho: number; alto: number };
export type Proyecto = { id: "kenpo" | "alpaso"; nombre: string; cliente: string; url: string; mundo: Mundo; autor: string; resena: "yahir" | "alpaso"; estrellas: number; ancha: Captura; movil: Captura; detalles: Captura[] };
export const PROYECTOS: Proyecto[] = catalogo.proyectos.map((p) => ({
  ...(p as unknown as Proyecto),
  mundo: p.id === "kenpo" ? "rojo" : "naranja",
  autor: p.resena.autor,
  estrellas: p.resena.estrellas,
  resena: p.id === "kenpo" ? "yahir" : "alpaso",
}));
export const CAPITULOS = capitulos.capitulos.map((c) => ({ desde: c.desde, mundo: c.mundo as Mundo }));
export const MINUTO = capitulos.duracion;
/** Las partes del video que explica los servicios, con su comienzo y su final. */
export const DURACION = explica.duracion;
export const EXPLICA = explica.capitulos.map((c, i, todas) => ({ desde: c.desde, hasta: todas[i + 1]?.desde ?? DURACION, mundo: c.mundo as Mundo, servicio: c.servicio as Servicio | "medida" | undefined }));
export { COLORES, FILA, NOCHE, BLANCO, type Mundo };
