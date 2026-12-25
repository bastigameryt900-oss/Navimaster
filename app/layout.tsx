import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { marca } from "@/lib/marca";
import "./globals.css";

const anybody = localFont({
  src: "./fonts/anybody.woff2",
  variable: "--font-anybody",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "50% 150%" }],
  display: "swap",
});
const rubik = localFont({ src: "./fonts/rubik.woff2", variable: "--font-rubik", weight: "300 900", display: "swap" });

/** Dónde se publica esta web: de ahí sale la imagen que se ve al compartir el enlace. Netlify lo dice solo. */
const DIRECCION = process.env.SITIO || (process.env.NETLIFY && process.env.URL) || marca.web;

export const metadata: Metadata = {
  metadataBase: new URL(DIRECCION),
  title: { default: marca.nombre, template: `%s · ${marca.nombre}` },
  description: marca.descripcion,
  applicationName: marca.nombre,
  openGraph: { siteName: marca.nombre, locale: "es_CL", type: "website" },
  appleWebApp: { capable: true, title: marca.nombre, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: marca.dia,
};

/**
 * Antes de pintar nada: ¿es de día o de noche? ¿Cuánto agranda la letra el
 * teléfono? Y si se abre por la portada, el titular espera a que la app
 * despierte para entrar (components/App.tsx).
 */
const PRIMERA_LUZ = `(function(r,b,m,l){try{l=localStorage.getItem("aurora:luz")}catch(e){}
l=l==="dia"||l==="noche"?l:matchMedia("(prefers-color-scheme: dark)").matches?"noche":"dia";
r.dataset.luz=l;r.dataset.abre="";
r.style.setProperty("--dia",l==="noche"?"0":"1");
if(l==="noche"&&(m=document.querySelector('meta[name="theme-color"]')))m.content="${marca.noche}";
m=b.appendChild(document.createElement("i"));m.style.cssText="position:absolute;visibility:hidden;font:100px/1 monospace";
m.textContent="0";l=m.offsetHeight/100;m.remove();if(l>1.02)r.style.setProperty("--letra",l)})(document.documentElement,document.body)`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL" className={`${anybody.variable} ${rubik.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: PRIMERA_LUZ }} />
        {children}
      </body>
    </html>
  );
}
