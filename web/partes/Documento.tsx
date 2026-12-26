import type { ReactNode } from "react";
import { ACTUALIZADO, con, ESTUDIO, FECHAS, haciaWhatsapp, IDIOMAS, INSTAGRAM, LENGUAS, MUNDO_DE, pesos, RUTAS, SERVICIOS, TEXTOS, WEB, WHATSAPP, type Idioma, type Pagina } from "../datos";
import { AJUSTES, pieza, recurso, ruta } from "../sitio";
import { Cabecera, Flotantes, Menu } from "./Cabecera";
import { Pie } from "./Pie";
import { Personalizar } from "./Personalizar";

/** Antes de pintar: idioma guardado, modo de color, preferencias y, si se viene de otra página del sitio, el telón cerrado. */
const ANTES = (casa: boolean) => `(function(){var d=document.documentElement,p={},l,t,k;
${casa && !AJUSTES.vistaPrevia ? 'try{l=localStorage.getItem("aurora-lang")}catch(e){}\nif(location.pathname==="/"&&(l==="en"||l==="pt")){location.replace("/"+l+"/"+location.search+location.hash);return}\n' : ""}d.classList.add("js");
try{t=localStorage.getItem("aurora-theme")}catch(e){}
if(!/^(dark|light|daltonic)$/.test(t))t=${AJUSTES.vistaPrevia ? 'd.dataset.theme==="dark"?"dark":"light"' : '"light"'};
d.dataset.theme=t;
try{p=JSON.parse(localStorage.getItem("aurora-prefs"))||{}}catch(e){}
var v={palette:["aurora","calabaza","neon","bosque"],motion:["full","reduced"],text:["normal","large"]};
for(k in v)d.dataset[k]=v[k].indexOf(p[k])<0?v[k][0]:p[k];
if(matchMedia("(prefers-reduced-motion: reduce)").matches)d.dataset.motion="reduced";
var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=t==="dark"?"#0b1046":"#ffffff";
try{var n=performance.getEntriesByType("navigation")[0];if(d.dataset.motion==="full"&&n&&n.type==="navigate"&&document.referrer&&new URL(document.referrer).host===location.host)d.dataset.telon="1"}catch(e){}
})()`;

function datosParaBuscadores(idioma: Idioma, descripcion: string) {
  const t = TEXTOS[idioma];
  const oferta = (nombre: string, precio?: number) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: nombre }, ...(precio && { price: String(precio), priceCurrency: "CLP" }) });
  const todos = SERVICIOS.flatMap((s) => s.precios);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        "@id": `${WEB}/#organization`,
        name: ESTUDIO,
        alternateName: "Aurora Studios",
        url: `${WEB}/`,
        logo: `${WEB}/icon-512.png`,
        image: `${WEB}/og-image.jpg`,
        description: descripcion,
        telephone: `+${WHATSAPP.numero}`,
        sameAs: [INSTAGRAM.url],
        address: { "@type": "PostalAddress", addressRegion: "Región de Valparaíso", addressCountry: "CL" },
        areaServed: { "@type": "Country", name: "Chile" },
        priceRange: `${pesos("es", Math.min(...todos))} - ${pesos("es", Math.max(...todos))} CLP`,
        // De aquí lee la app instalada los precios, por el nombre de cada uno, y de `dateModified` su fecha (lib/precios.ts).
        hasOfferCatalog: { "@type": "OfferCatalog", name: t.services.title.replace(/\*/g, ""), itemListElement: SERVICIOS.flatMap((s) => { const { name, priceNotes } = t.services.items[s.id]; return s.precios.length ? s.precios.map((p, i) => oferta(`${name} (${priceNotes[i]})`, p)) : oferta(name); }) },
      },
      { "@type": "WebSite", "@id": `${WEB}/#website`, url: `${WEB}${RUTAS.inicio[idioma]}`, name: ESTUDIO, inLanguage: IDIOMAS[idioma].html, dateModified: ACTUALIZADO, publisher: { "@id": `${WEB}/#organization` } },
    ],
  };
}

type Datos = { idioma: Idioma; pagina: Pagina | "404"; titulo: string; descripcion: string; children: ReactNode };
export function Documento({ idioma, pagina, titulo, descripcion, children }: Datos) {
  const t = TEXTOS[idioma];
  const casa = pagina === "inicio";
  const existe = pagina !== "404";
  const url = existe ? `${WEB}${RUTAS[pagina][idioma]}` : undefined;
  const og = { title: casa ? t.meta.ogTitle : titulo, description: casa ? t.meta.ogDescription : descripcion };
  return (
    <html lang={IDIOMAS[idioma].html} data-pagina={pagina} data-idioma={idioma} data-base={recurso("")} data-mundo={existe ? MUNDO_DE[pagina] : "rojo"}>
      <head>
        <meta charSet="utf-8" />
        <title>{titulo}</title>
        {AJUSTES.vistaPrevia && <meta name="claude:search" content="Aurora Studios, sitio web nuevo de aurorastudios.shop: páginas web, bots de Discord, Reels y videos para YouTube en Chile." />}
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#ffffff" />
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: ANTES(casa && idioma === "es") }} />
        <link rel="preload" href={recurso("fuentes/anybody.woff2")} as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href={recurso("fuentes/rubik.woff2")} as="font" type="font/woff2" crossOrigin="" />
        <link rel="stylesheet" href={recurso(pieza("sitio.css"))} />
        <meta name="description" content={descripcion} />
        {existe && !AJUSTES.vistaPrevia && (
          <>
            <link rel="canonical" href={url} />
            {LENGUAS.map((l) => (
              <link key={l} rel="alternate" hrefLang={IDIOMAS[l].hreflang} href={`${WEB}${RUTAS[pagina][l]}`} />
            ))}
            <link rel="alternate" hrefLang="x-default" href={`${WEB}${RUTAS[pagina].es}`} />
          </>
        )}
        <meta name="robots" content={existe ? "index, follow, max-image-preview:large" : "noindex"} />
        <meta name="author" content={ESTUDIO} />
        <meta property="og:type" content={casa ? "website" : "article"} />
        <meta property="og:locale" content={IDIOMAS[idioma].og} />
        {LENGUAS.filter((l) => l !== idioma).map((l) => (
          <meta key={l} property="og:locale:alternate" content={IDIOMAS[l].og} />
        ))}
        <meta property="og:site_name" content="Aurora Studios" />
        {url && <meta property="og:url" content={url} />}
        <meta property="og:title" content={og.title} />
        <meta property="og:description" content={og.description} />
        <meta property="og:image" content={`${WEB}/og-image${idioma === "es" ? "" : `-${idioma}`}.jpg`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={t.meta.ogImageAlt} />
        <meta name="twitter:card" content="summary_large_image" />
        {pagina in FECHAS && <meta property="article:modified_time" content={FECHAS[pagina as keyof typeof FECHAS]} />}
        <link rel="icon" href={recurso("favicon.svg")} type="image/svg+xml" />
        <link rel="icon" href={recurso("favicon-32.png")} type="image/png" sizes="32x32" />
        <link rel="icon" href={recurso("icon-192.png")} type="image/png" sizes="192x192" />
        <link rel="apple-touch-icon" href={recurso("apple-touch-icon.png")} />
        {!AJUSTES.vistaPrevia && <link rel="manifest" href="/site.webmanifest" />}
        {casa && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datosParaBuscadores(idioma, t.meta.jsonLdDescription)) }} />}
        <script type="module" src={recurso(pieza("sitio.js"))} />
        {casa && <script type="module" src={recurso(pieza("casa.js"))} />}
      </head>
      <body>
        <a className="saltar boton" href="#contenido">
          {t.common.skip}
        </a>
        <Cabecera idioma={idioma} pagina={pagina} />
        <Menu idioma={idioma} pagina={pagina} />
        <main id="contenido" tabIndex={-1}>
          {children}
        </main>
        <Pie idioma={idioma} pagina={pagina} />
        <Flotantes idioma={idioma} />
        <Personalizar idioma={idioma} />
        <Avisos idioma={idioma} pagina={pagina} />
      </body>
    </html>
  );
}

/** Los dos avisos de siempre (idioma y cookies), chicos y sin tapar nada: los muestra cliente/avisos.ts si hacen falta. */
function Avisos({ idioma, pagina }: { idioma: Idioma; pagina: Pagina | "404" }) {
  const t = TEXTOS[idioma];
  return (
    <div className="avisos">
      {LENGUAS.filter((l) => l !== idioma && pagina !== "404").map((l) => (
        <div key={l} className="aviso" data-aviso="idioma" data-para={l} lang={IDIOMAS[l].html} hidden role="region" aria-label={TEXTOS[l].lang.label}>
          <p>{TEXTOS[l].lang.suggest.question}</p>
          <p className="aviso-botones">
            <a className="aviso-si ola" href={ruta(pagina as Pagina, l)} data-idioma={l}>
              {TEXTOS[l].lang.suggest.accept}
            </a>
            <button type="button" data-cerrar="">
              {TEXTOS[l].lang.suggest.dismiss}
            </button>
          </p>
        </div>
      ))}
      <div className="aviso" data-aviso="cookies" hidden role="region" aria-label={t.legal.notice.label}>
        <p>{t.legal.notice.text}</p>
        <p className="aviso-botones">
          <button type="button" className="aviso-si ola" data-cerrar="">
            {t.legal.notice.accept}
          </button>
          <a href={ruta("cookies", idioma)}>{t.legal.notice.more}</a>
        </p>
      </div>
    </div>
  );
}

export const saludo = (idioma: Idioma, servicio?: string) => haciaWhatsapp(servicio ? con(TEXTOS[idioma].services.askMessage, { n: servicio }) : TEXTOS[idioma].contact.greeting);
