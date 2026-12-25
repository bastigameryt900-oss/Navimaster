import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La web y las apps de Android e iPhone comparten esta exportación estática (carpeta out/).
  output: "export",
  trailingSlash: true,
  // La vista previa se sirve desde una carpeta cualquiera: todo relativo a index.html (ver lib/rutas.ts).
  assetPrefix: process.env.NEXT_PUBLIC_RUTAS === "ancla" ? "." : undefined,
};

export default nextConfig;
