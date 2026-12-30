import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Precio Justo",
    short_name: "Precio Justo",
    description: "Compara precios de supermercado y encuentra el más barato.",
    lang: "es",
    start_url: "/",
    display: "standalone",
    background_color: "#ffd60a",
    theme_color: "#ffd60a",
    icons: [
      { src: "/icono-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icono-lleno-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
