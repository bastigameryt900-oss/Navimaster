/** Dirección pública de la app: hace falta para las tarjetas al compartir y el mapa del sitio. */
const host = process.env.NEXT_PUBLIC_SITIO ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITIO = host ? (host.startsWith("http") ? host : `https://${host}`) : "http://localhost:3000";
