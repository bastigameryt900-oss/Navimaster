import type { MetadataRoute } from "next";
import { marca } from "@/lib/marca";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: marca.nombre,
    short_name: "Aurora",
    description: marca.descripcion,
    lang: "es-CL",
    start_url: "/",
    display: "standalone",
    background_color: marca.tinta,
    theme_color: marca.tinta,
    icons: [
      { src: "/iconos/icono-192.png", sizes: "192x192", type: "image/png" },
      { src: "/iconos/icono-512.png", sizes: "512x512", type: "image/png" },
      { src: "/iconos/icono-recortable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Cotizar un proyecto", url: "/cotizar/" },
      { name: "Servicios y precios", url: "/servicios/" },
    ],
  };
}
