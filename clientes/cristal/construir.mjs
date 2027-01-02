// Arma cristalgroupchile.cl en sitio/ a partir de textos.json, fuente/, medios/ y publico/.
//   node clientes/cristal/construir.mjs            → clientes/cristal/sitio
//   node clientes/cristal/construir.mjs --prueba D → copia para pruebas en D
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build, transform } from "esbuild";
import sharp from "sharp";
import { pagina } from "./fuente/pagina.mjs";
import { pagina404 } from "./fuente/pagina404.mjs";
import { empacar } from "./fuente/js/desempacar.js";
import { VISTAS } from "./fuente/js/vistas.js";

const AQUI = dirname(fileURLToPath(import.meta.url)), M = join(AQUI, "medios"), F = join(AQUI, "fuente");
const prueba = process.argv[2] === "--prueba", S = prueba ? resolve(process.argv[3]) : join(AQUI, "sitio");
const lee = (r) => readFileSync(r, "utf8"), huella = (t) => createHash("sha256").update(t).digest("hex").slice(0, 8);
const d = JSON.parse(lee(join(AQUI, "textos.json"))), marcas = JSON.parse(lee(join(F, "marcas.json"))), logoSvg = lee(join(M, "logo-cristal-group.svg"));
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
for (const c of ["img/z", "3d", "letra", "estampas"]) mkdirSync(join(S, c), { recursive: true });

// ---------- imágenes: cada una en los tamaños que la página usa ----------
const pendientes = [], pedidas = new Set(), alDia = (destino, origen) => existsSync(destino) && statSync(destino).mtimeMs >= statSync(origen).mtimeMs;
const saca = (origen, ruta, f) => { const x = join(S, ruta); if (!pedidas.has(ruta) && !alDia(x, origen)) pendientes.push(() => f(sharp(origen)).toFile(x)); pedidas.add(ruta); return ruta; };
const FOTOS = {};
for (const f of readdirSync(join(M, "fotos"))) { const [, id] = /^(.*?)(?:-\d{3,4})?\.webp$/.exec(f), r = join(M, "fotos", f), m = await sharp(r).metadata(); FOTOS[id] = { r, w: m.width, h: m.height }; }
const tamanos = (id) => { const { r, w, h } = FOTOS[id]; return [480, 800, 1200, 1600].filter((a) => a < w * 0.9).concat(w).map((a) => [a, Math.round((h * a) / w), saca(r, `img/${id}-${a}.webp`, (s) => s.resize({ width: a }).webp({ quality: a === w ? 82 : 78, effort: 6, smartSubsample: true }))]); };
const img = {
  foto: (id, sizes, alt, clase = "") => { const t = tamanos(id), [w, h, src] = t.at(-1); return `<img${clase ? ` class="${clase}"` : ""} src="${src}"${t.length > 1 ? ` srcset="${t.map(([a, , r]) => `${r} ${a}w`).join(", ")}" sizes="${sizes}"` : ""} width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async">`; },
  grande: (id) => tamanos(id).at(-1)[2],
  logo: (ancho, raiz = "") => `<img src="${raiz}${saca(join(M, "logo-cristal-group.webp"), "img/logo-cristal-group.webp", (s) => s.webp({ quality: 92, alphaQuality: 100, effort: 6 }))}" width="240" height="314" alt="" decoding="async">`,
  logoGrande: () => `<img src="img/logo-placa.svg" width="252" height="326" alt="" fetchpriority="high">`,
};
for (const f of readdirSync(join(M, "profundidad"))) cpSync(join(M, "profundidad", f), join(S, "img/z", f.replace(/-\d{3,4}\.jpg$/, ".jpg")));
cpSync(join(M, "logo-cristal-group.svg"), join(S, "img/logo-cristal-group.svg"));
// El mismo logo sobre su placa blanca: es lo primero que se ve, y calza justo con el patio 3D visto desde arriba.
writeFileSync(join(S, "img/logo-placa.svg"), logoSvg.replace(/<svg([^>]*)viewBox="[^"]+"([^>]*)>/, `<svg$1viewBox="-6 -6 252 326"$2><path d="${JSON.parse(lee(join(M, "silueta.json")))}" fill="#f1f2f4"/>`));
saca(join(M, "caustics.jpg"), "img/luz-agua.webp", (s) => s.greyscale().linear(0.66, -14).webp({ quality: 62, effort: 6 }));

saca(join(M, "caustics.jpg"), "img/luz-fondo.webp", (s) => s.greyscale().resize(320).blur(2.6).linear(1.5, -60).webp({ quality: 70, effort: 6 }));

// ---------- el patio ----------
const info = JSON.parse(lee(join(M, "3d/patio.json"))), crudo = readFileSync(join(M, "3d/patio.bin")), columnas = Buffer.from(empacar(crudo, info));
writeFileSync(join(S, "3d/patio.bin"), columnas); writeFileSync(join(S, "3d/patio.paq"), gzipSync(columnas, { level: 9 }));
const v3d = `?v=${huella(columnas)}`, RUTAS = { paquete: "3d/patio.paq" + v3d, modelo: "3d/patio.bin" + v3d, relieve: "3d/relieve.webp", caustica: "3d/caustica.jpg?v=" + huella(readFileSync(join(M, "caustics.jpg"))), logo: "img/logo-cristal-group.webp" };
cpSync(join(M, "caustics.jpg"), join(S, "3d/caustica.jpg"));
for (const f of readdirSync(join(M, "3d")).filter((x) => x.endsWith(".webp"))) { cpSync(join(M, "3d", f), join(S, "3d", f)); RUTAS[f.slice(0, -5)] = `3d/${f}?v=${huella(readFileSync(join(M, "3d", f)))}`; }

// ---------- datos para buscadores ----------
const url = d.sitio, foto = (id) => `${url}/${img.grande(id)}`;
const jsonld = { "@context": "https://schema.org", "@graph": [
  { "@type": "HomeAndConstructionBusiness", "@id": url + "/#negocio", name: d.nombre, url: url + "/", telephone: "+" + d.whatsapp, slogan: "Piscinas cristalinas, jardines impecables", description: "Soluciones integrales para el hogar: mantención y recuperación de piscinas, y cuidado integral de jardines.", logo: url + "/icono-512.png", image: [url + "/compartir.jpg", foto("piscina-resultado"), foto("atardecer")],
    address: { "@type": "PostalAddress", addressRegion: "Región de Valparaíso", addressCountry: "CL" }, areaServed: d.comunas.map((c) => ({ "@type": "City", name: c.nombre })), sameAs: [`https://www.instagram.com/${d.instagram}/`],
    hasOfferCatalog: { "@type": "OfferCatalog", name: "Servicios", itemListElement: [["Piscinas", d.piscinas], ["Jardines", d.jardines]].map(([name, l]) => ({ "@type": "OfferCatalog", name, itemListElement: l.map((x) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: x.nombre, description: x.texto } })) })) } },
  { "@type": "WebSite", "@id": url + "/#sitio", url: url + "/", name: d.nombre, inLanguage: "es-CL", publisher: { "@id": url + "/#negocio" } },
  { "@type": "FAQPage", "@id": url + "/#preguntas", mainEntity: d.preguntas.map(([p, r]) => ({ "@type": "Question", name: p, acceptedAnswer: { "@type": "Answer", text: r.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") } })) },
] };
const titulo = "Cristal Group | Piscinas y jardines en Villa Alemana, Quillota y Concón";
const descripcion = "Cristal Group: mantención y recuperación de piscinas, pintura, control químico, poda, riego y mantención de jardines en Villa Alemana, Quillota y Concón. Evaluación y diagnóstico gratis. Cotiza por WhatsApp al +56 9 5798 2036.";

// ---------- estilo y programa ----------
const ESTAMPAS = ["inicio", "nosotros-pool", "nosotros-group", "nosotros-areas", "nosotros-hogar", "piscinas", "trabajos-inicio", "trabajos-antes", "trabajos-preparacion", "trabajos-pintura", "trabajos-resultado", "jardines", "proceso-1", "porque", "zonas", "preguntas", "disfruta", "cotiza"];
for (const e of ESTAMPAS) if (!VISTAS[e]) throw new Error("No existe la vista " + e);
const js = (await build({ entryPoints: [join(F, "js/app.js")], bundle: true, minify: !prueba, format: "esm", target: ["es2020", "safari15"], write: false, legalComments: "none",
  define: { PRUEBA: String(prueba), RUTAS: JSON.stringify(RUTAS), ESTAMPAS: JSON.stringify(ESTAMPAS), DATOS: JSON.stringify({ wa: d.whatsapp, telefono: d.telefono }) },
  plugins: [{ name: "columnas", setup: (b) => b.onLoad({ filter: /patio\.json$/ }, () => ({ contents: JSON.stringify({ ...info, columnas: 1 }), loader: "json" })) }] })).outputFiles[0].text;
const css = (await transform(lee(join(F, "estilo.css")), { loader: "css", minify: !prueba, target: ["safari15.4", "chrome105", "firefox110"] })).code;
const archivo = { css: `estilo.css?v=${huella(css)}`, js: `app.js?v=${huella(js)}` };
writeFileSync(join(S, "estilo.css"), css); writeFileSync(join(S, "app.js"), js);
cpSync(join(F, "letra"), join(S, "letra"), { recursive: true });

const compacta = (h) => h.replace(/\n+\s*/g, "\n").replace(/>\n</g, "><");
writeFileSync(join(S, "index.html"), compacta(pagina({ d, img, marcas, logoSvg, css: archivo.css, js: archivo.js, jsonld, titulo, descripcion, compartir: url + "/compartir.jpg" })));
writeFileSync(join(S, "404.html"), compacta(pagina404({ d, css: archivo.css, logo: img.logo("64px", "/") })));
cpSync(join(AQUI, "publico"), S, { recursive: true });
if (existsSync(join(M, "generado"))) cpSync(join(M, "generado"), S, { recursive: true });

const hoy = new Date().toISOString().slice(0, 10);
writeFileSync(join(S, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n`);
writeFileSync(join(S, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n<url><loc>${url}/</loc><lastmod>${hoy}</lastmod>${Object.keys(FOTOS).map((id) => `<image:image><image:loc>${foto(id)}</image:loc></image:image>`).join("")}</url>\n</urlset>\n`);
writeFileSync(join(S, "site.webmanifest"), JSON.stringify({ name: d.nombre, short_name: d.nombre, lang: "es-CL", start_url: "/", display: "standalone", background_color: "#22c7f2", theme_color: "#22c7f2", icons: [{ src: "/icono-192.png", sizes: "192x192", type: "image/png" }, { src: "/icono-512.png", sizes: "512x512", type: "image/png" }, { src: "/icono-512-mascara.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] }, null, 1));
const ld = createHash("sha256").update(JSON.stringify(jsonld).replace(/</g, "\\u003c")).digest("base64");
writeFileSync(join(S, "_headers"), `/*
  Content-Security-Policy: default-src 'none'; script-src 'self' 'sha256-${ld}'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/3d/*
  Cache-Control: public, max-age=31536000, immutable
/img/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000
/estampas/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000
/letra/*
  Cache-Control: public, max-age=31536000, immutable
/estilo.css
  Cache-Control: public, max-age=31536000, immutable
/app.js
  Cache-Control: public, max-age=31536000, immutable
`);

for (let i = 0; i < pendientes.length; i += 4) await Promise.all(pendientes.slice(i, i + 4).map((f) => f()));

// ---------- revisión: nada roto ----------
const ind = lee(join(S, "index.html")), html = ind + lee(join(S, "404.html")), faltan = new Set();
for (const [, r] of (html + css.replace(/url\(["']?(?!data)([^"')]+)["']?\)/g, ' src="$1"')).matchAll(/ (?:src|href)="\/?([^":#?]+)(?:\?[^"]*)?"/g)) if (!/^(data|https?|tel)/.test(r) && !existsSync(join(S, r))) faltan.add(r);
for (const [, j] of html.matchAll(/srcset="([^"]+)"/g)) for (const x of j.split(",")) { const r = x.trim().split(" ")[0]; if (!existsSync(join(S, r))) faltan.add(r); }
const ids = [...ind.matchAll(/ id="([^"]+)"/g)].map((x) => x[1]), unico = new Set(ids);
for (const [, a] of ind.matchAll(/href="#([^"]+)"/g)) if (!unico.has(a)) faltan.add("#" + a);
if (unico.size !== ids.length) faltan.add("ids repetidos: " + ids.filter((x, i) => ids.indexOf(x) !== i));
for (const [, v] of ind.matchAll(/data-(?:vista|de|mira|abre)="([^"]+)"/g)) if (!VISTAS[v]) faltan.add("vista " + v);
for (const r of Object.values(RUTAS)) if (!existsSync(join(S, r.split("?")[0]))) faltan.add(r);
if (/ style="/.test(html)) faltan.add("hay estilos en línea: la política de seguridad los bloquea");
if (!prueba) for (const e of ESTAMPAS) for (const m of ["d", "m"]) if (!existsSync(join(S, `estampas/${e}-${m}.webp`))) faltan.add(`estampas/${e}-${m}.webp`);
if (faltan.size) { console.error("Faltan:", [...faltan].join(", ")); process.exitCode = 1; }
const peso = (c) => readdirSync(c, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? peso(join(c, e.name)) : statSync(join(c, e.name)).size), 0), kb = (n) => (n / 1024).toFixed(0) + " KB";
console.log(`Listo: ${pendientes.length} imágenes nuevas, HTML ${kb(ind.length)}, CSS ${kb(css.length)}, JS ${kb(js.length)} (${kb(gzipSync(js).length)} comprimido), patio ${kb(statSync(join(S, "3d/patio.paq")).size)}, sitio completo ${(peso(S) / 1048576).toFixed(1)} MB`);
