import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { marca } from "@/lib/marca";
import "./globals.css";

const archivo = localFont({
  src: "./fonts/archivo.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  display: "swap",
});
const geist = localFont({ src: "./fonts/geist.woff2", variable: "--font-geist", weight: "100 900", display: "swap" });

/** Dónde se publica esta web: de ahí sale la imagen que se ve al compartir el enlace. Netlify lo dice solo. */
const DIRECCION = process.env.SITIO || (process.env.NETLIFY && process.env.URL) || marca.web;

export const metadata: Metadata = {
  metadataBase: new URL(DIRECCION),
  title: { default: marca.nombre, template: `%s · ${marca.nombre}` },
  description: marca.descripcion,
  applicationName: marca.nombre,
  openGraph: { siteName: marca.nombre, locale: "es_CL", type: "website" },
  appleWebApp: { capable: true, title: marca.nombre, statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: marca.crema,
};

/**
 * Antes de pintar nada: ¿es de día o de noche? Y la primera vez de cada sesión
 * que se abre la portada, la app parte a oscuras para que salga el sol (lib/luz.ts).
 */
const PRIMERA_LUZ = `(function(r,m,l,i){try{l=localStorage.getItem("aurora:luz")}catch(e){}
l=l==="dia"||l==="noche"?l:matchMedia("(prefers-color-scheme: dark)").matches?"noche":"dia";
r.dataset.luz=l;
i=(location.pathname==="/"||/index\\.html$/.test(location.pathname))&&!/^#\\w/.test(location.hash)&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
try{if(sessionStorage.getItem("aurora:amanecio"))i=false;sessionStorage.setItem("aurora:amanecio","1")}catch(e){}
if(i)r.dataset.amanece="";
r.style.setProperty("--dia",i||l==="noche"?"0":"1");
if(l==="noche"&&(m=document.querySelector('meta[name="theme-color"]')))m.content="#141319"})(document.documentElement)`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL" className={`${archivo.variable} ${geist.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: PRIMERA_LUZ }} />
        {children}
      </body>
    </html>
  );
}
