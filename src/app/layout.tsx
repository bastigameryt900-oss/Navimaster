import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SITIO } from "@/lib/sitio";
import { GUION_TEMA } from "@/lib/tema";
import "./globals.css";

// Archivo variable: un solo archivo da desde el texto corriente hasta las letras angostas de cartel.
const archivo = localFont({ src: "./fonts/archivo-latin.woff2", variable: "--f-archivo", weight: "100 900", declarations: [{ prop: "font-stretch", value: "62% 125%" }] });
// Signos que no trae el archivo principal, como el colón costarricense. Se baja solo si la página los usa.
const extra = localFont({ src: "./fonts/archivo-extra.woff2", variable: "--f-extra", weight: "100 900", preload: false, adjustFontFallback: false, declarations: [{ prop: "font-stretch", value: "62% 125%" }, { prop: "unicode-range", value: "U+0100-02BA, U+20A0-20C0" }] });

const DESCRIPCION = "Compara el precio del mismo producto en los supermercados grandes y encuentra dónde sale más barato. Chile, Argentina, Perú, Colombia y Costa Rica.";
export const metadata: Metadata = {
  metadataBase: new URL(SITIO),
  title: { default: "Precio Justo: compara precios de supermercado", template: "%s | Precio Justo" },
  description: DESCRIPCION,
  applicationName: "Precio Justo",
  appleWebApp: { capable: true, title: "Precio Justo", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  openGraph: { siteName: "Precio Justo", type: "website", locale: "es_CL", title: "Precio Justo: compara precios de supermercado", description: DESCRIPCION },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffd60a" },
    { media: "(prefers-color-scheme: dark)", color: "#181b18" },
  ],
};

export default function Raiz({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${archivo.variable} ${extra.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: GUION_TEMA }} />
      </head>
      <body className="flex flex-col">{children}</body>
    </html>
  );
}
