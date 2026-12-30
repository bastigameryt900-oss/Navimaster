// Arma alpasofoodtruck.shop en sitio/ a partir de carta.json, fuente/, medios/ y publico/.
//   node clientes/al-paso/construir.mjs
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, cpSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build, transform } from "esbuild";
import sharp from "sharp";
import { ICONOS, borde, pliegues, estrella, guirnalda } from "./fuente/dibujos.mjs";
import { pagina } from "./fuente/pagina.mjs";
import { pagina404 } from "./fuente/pagina404.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url)), M = join(AQUI, "medios"), F = join(AQUI, "fuente"), S = join(AQUI, "sitio");
const lee = (r) => readFileSync(r, "utf8"), carta = JSON.parse(lee(join(AQUI, "carta.json"))), n = carta.negocio;
const cajas = JSON.parse(lee(join(M, "recortes/cajas.json")));
const marcas = JSON.parse(lee(join(F, "marcas.json")));
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
mkdirSync(join(S, "img"), { recursive: true });

// ---------- imágenes: cada una en los tamaños que la página usa ----------
const pendientes = [], usadas = new Set();
/** Deja la imagen de `origen` a cada ancho en sitio/img y devuelve [ancho, alto, ruta] por tamaño. */
function saca(origen, nombre, anchos, { corte, calidad = 80, alfa = 90, proporcion } = {}) {
  return anchos.map((w) => {
    const ruta = `img/${nombre}-${w}.webp`, destino = join(S, ruta);
    usadas.add(ruta);
    if (!existsSync(destino) || statSync(destino).mtimeMs < Math.max(statSync(origen).mtimeMs, statSync(fileURLToPath(import.meta.url)).mtimeMs - 1e12)) {
      pendientes.push(async () => {
        let s = sharp(origen);
        if (corte) s = s.extract(corte);
        await s.resize({ width: w }).webp({ quality: calidad, alphaQuality: alfa, effort: 6, smartSubsample: true }).toFile(destino);
      });
    }
    return [w, Math.round(w * proporcion), ruta];
  });
}
const medida = {};
async function mide(r) { return (medida[r] ??= await sharp(r).metadata()); }
function etiquetaImg(tam, { alt = "", sizes, clase = "", ya = false, extra = "" }) {
  const [w, h, src] = tam.at(-1);
  const juego = tam.length > 1 ? ` srcset="${tam.map(([a, , r]) => `${r} ${a}w`).join(", ")}" sizes="${sizes}"` : "";
  return `<img${clase ? ` class="${clase}"` : ""} src="${src}"${juego} width="${w}" height="${h}" alt="${esc(alt)}"${ya ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${extra}>`;
}

const foto = (id) => join(M, id.startsWith("coca") ? "coca" : "fotos", `${id}.webp`), recorte = (id) => join(M, "recortes", `${id}.webp`);
const PLATOS = {
  churrasco: [recorte("plato-churrasco")],
  brasileno: [foto("brasileno"), { left: 145, top: 560, width: 790, height: 790 }],
  "barros-luco": [foto("barros-luco"), { left: 145, top: 535, width: 790, height: 790 }],
  cafe: [foto("cafes-y-te"), { left: 90, top: 450, width: 900, height: 900 }],
  papas: [foto("papas-fritas"), { left: 90, top: 450, width: 900, height: 900 }],
  coca: [join(M, "coca/portada.webp")],
};
for (const r of [...carta.fotos.map((f) => foto(f.id)), ...["persona-cuerpo", "persona-completo", "persona-churrasco", "mano-completo", "mano-papas", "mano-cafe"].map(recorte), join(M, "coca/portada.webp"), join(M, "logo-al-paso.png"), join(M, "coca/giro-00.webp")]) await mide(r);
const prop = (r) => medida[r].height / medida[r].width, anchos = (r, lista) => [...new Set(lista.map((a) => Math.min(a, medida[r].width)))];

const TAM_PERSONA = "(min-width: 900px) min(56vw, 700px), min(118vw, 620px)";
const capas = Object.fromEntries([["persona-cuerpo", [640, 1080]], ["persona-completo", [204, 343]], ["persona-churrasco", [350, 590]]].map(([id, a]) => [id, saca(recorte(id), id, a, { proporcion: prop(recorte(id)), calidad: 82 })]));
const img = {
  logo: () => { const r = join(M, "logo-al-paso.png"); return etiquetaImg(saca(r, "logo", [128, 256], { proporcion: prop(r), calidad: 88 }), { alt: "", sizes: "64px", ya: true }); },
  logoRuta: "img/logo-256.webp",
  parche: () => { const r = join(M, "logo-al-paso.png"); return etiquetaImg(saca(r, "logo", [128, 256], { proporcion: prop(r), calidad: 88 }), { alt: "", sizes: "84px", clase: "bolsillo__parche" }); },
  precarga: (id) => `<link rel="preload" as="image" imagesrcset="${capas[id].map(([a, , r]) => `${r} ${a}w`).join(", ")}" imagesizes="${TAM_PERSONA}" type="image/webp" fetchpriority="high">`,
  capa: (id, clase, alt) => {
    const f = id === "persona-cuerpo" ? 1 : id === "persona-completo" ? cajas.completo[2] / 100 : cajas.churrasco[2] / 100;
    const sizes = f === 1 ? TAM_PERSONA : `(min-width: 900px) min(${(56 * f).toFixed(1)}vw, ${Math.round(700 * f)}px), min(${(118 * f).toFixed(1)}vw, ${Math.round(620 * f)}px)`;
    return etiquetaImg(capas[id], { alt, sizes, clase, ya: true });
  },
  plato: (id, alt) => { const [r, corte] = PLATOS[id]; const p = corte ? corte.height / corte.width : id === "coca" ? prop(r) : 1; return etiquetaImg(saca(r, `plato-${id}`, [260, 480], { corte, proporcion: p, calidad: 80 }), { alt, sizes: "(min-width: 900px) 240px, 130px", clase: "plato__foto" }); },
  bandeja: (id, alt) => { const r = foto("completo-italiano-2"), corte = { left: 0, top: 690, width: 1080, height: 660 }; return etiquetaImg(saca(r, "bandeja-completo", [480, 760, 1080], { corte, proporcion: 660 / 1080 }), { alt, sizes: "(min-width: 900px) 460px, 92vw" }); },
  lata: (clase, alt) => { const r = join(M, "coca/portada.webp"); return etiquetaImg(saca(r, "lata", [320, 560, 860], { proporcion: prop(r), calidad: 82 }), { alt, sizes: "(min-width: 900px) 300px, 40vw", clase, ya: true }); },
  chorro: (alt) => { const r = foto("completo-italiano"); return `${etiquetaImg(saca(r, "completo-italiano", [480, 720, 1080], { proporcion: prop(r), calidad: 82 }), { alt, sizes: "(min-width: 900px) 500px, 84vw" })}<span class="chorro" aria-hidden="true"><i></i></span>`; },
  giro: (alt) => { const r = join(M, "coca/giro-00.webp"); return `${etiquetaImg(saca(r, "giro/00", [270, 536], { proporcion: prop(r), calidad: 84 }), { alt, sizes: "(min-width: 900px) 420px, 52vw", clase: "lata__quieta" })}<canvas class="lata__giro" width="536" height="${Math.round(536 * prop(r))}" aria-hidden="true"></canvas>`; },
  hielo: (k) => etiquetaImg(saca(join(M, `coca/hielo-${k}.webp`), `hielo-${k}`, [240, 420], { proporcion: 1, calidad: 82 }), { alt: "", sizes: "(min-width: 900px) 170px, 26vw", clase: `cubo cubo--${k}` }),
  mano: (id, alt) => { const r = recorte("mano-" + id), W = medida[r].width; return `<div class="mano mano--${id}">${etiquetaImg(saca(r, "mano-" + id, [Math.round(W * 0.55), W], { proporcion: prop(r), calidad: 84 }), { alt, sizes: { completo: "(min-width: 900px) 40vw, 70vw", papas: "(min-width: 900px) 28vw, 54vw", cafe: "(min-width: 900px) 22vw, 44vw" }[id] })}</div>`; },
  foto: (id, sizes, alt) => { const r = foto(id), f = carta.fotos.find((x) => x.id === id); return etiquetaImg(saca(r, id, anchos(r, [360, 640, 1080]), { proporcion: prop(r), calidad: 80 }), { alt: alt ?? f.alt, sizes }); },
};
mkdirSync(join(S, "img/giro"), { recursive: true });
for (let i = 1; i < 30; i++) { const k = String(i).padStart(2, "0"); saca(join(M, `coca/giro-${k}.webp`), `giro/${k}`, [270, 536], { proporcion: 1, calidad: 78 }); }

// ---------- datos para buscadores ----------
const grandes = (id) => `${n.url}/img/${id}-1080.webp`;
const jsonld = {
  "@context": "https://schema.org", "@type": "FoodEstablishment", "@id": n.url + "/#negocio", name: n.nombre, url: n.url + "/", telephone: n.telefono.replace(/\s/g, ""),
  slogan: "Sabor que te deja sin palabras", description: "Food truck de sándwiches recién hechos: churrasco italiano, brasileño, barros luco y completo italiano.", logo: n.url + "/icono-512.png",
  image: [n.url + "/compartir.jpg", ...["general-4", "completo-italiano", "barros-luco"].map(grandes)], currenciesAccepted: "CLP",
  priceRange: "$" + Math.min(...carta.grupos.flatMap((g) => g.productos.map((p) => p.precio))) + " a $" + Math.max(...carta.grupos.flatMap((g) => g.productos.map((p) => p.precio))),
  address: { "@type": "PostalAddress", streetAddress: n.direccion, addressCountry: "CL" }, hasMap: n.mapa, sameAs: [`https://www.instagram.com/${n.instagram}`],
  hasMenu: { "@type": "Menu", "@id": n.url + "/#carta", name: "Carta", inLanguage: "es-CL", hasMenuSection: carta.grupos.map((g) => ({ "@type": "MenuSection", name: g.nombre, hasMenuItem: g.productos.map((p) => ({ "@type": "MenuItem", name: p.nombre, description: p.detalle + (p.nota ? ` ${p.nota}.` : ""), offers: { "@type": "Offer", price: p.precio, priceCurrency: "CLP" } })) })) },
};
const titulo = "Al Paso Food Truck: churrascos y completos al momento";
const descripcion = "Churrasco italiano, brasileño, barros luco y completos recién hechos en Avenida Montemar. Mira la carta con precios y pide por WhatsApp.";

// ---------- estilo y programa ----------
const huella = (t) => createHash("sha256").update(t).digest("hex").slice(0, 8);
const datosJs = { productos: Object.fromEntries(carta.grupos.flatMap((g) => g.productos.map((p) => [p.id, { n: p.enPedido || p.nombre, p: p.precio, ...(p.nota ? { nota: p.nota } : {}) }]))), wa: n.whatsapp, fotos: carta.fotos.map((f) => ({ id: f.id, alt: f.alt, t: f.titulo })) };
const js = (await build({ entryPoints: [join(F, "js/app.js")], bundle: true, minify: true, format: "esm", target: ["es2020", "safari14.1"], write: false, define: { DATOS: JSON.stringify(datosJs) } })).outputFiles[0].text;
const bolitas = Array.from({ length: 22 }, (_, i) => { const r = (k) => { const x = Math.sin((i + 1) * k) * 43758.5; return x - Math.floor(x); }; return `.burbujas i:nth-child(${i + 1}){left:${(r(12.9) * 100).toFixed(1)}%;--t:${(5 + r(78.2) * 8).toFixed(1)}s;--d:${(-r(37.7) * 12).toFixed(1)}s;--l:${(5 + r(3.1) ** 3 * 22).toFixed(0)}px}`; }).join("");
const cssFuente = lee(join(F, "estilo.css")).replace("/*burbujas*/", bolitas);
const css = (await transform(cssFuente, { loader: "css", minify: true, target: ["safari15", "chrome100", "firefox100"] })).code;
// El nombre no cambia (así no se juntan versiones viejas); la marca ?v= hace que el navegador pida la nueva.
const archivo = { css: `estilo.css?v=${huella(css)}`, js: `app.js?v=${huella(js)}` };
writeFileSync(join(S, "estilo.css"), css); writeFileSync(join(S, "app.js"), js);

const compacta = (h) => h.replace(/\n+/g, "\n").replace(/>\n</g, "><");
writeFileSync(join(S, "index.html"), compacta(pagina({ carta, img, iconos: ICONOS(marcas), marcas, css: archivo.css, js: archivo.js, jsonld, titulo, descripcion })));
writeFileSync(join(S, "404.html"), compacta(pagina404({ n, css: archivo.css, dibujos: { borde, pliegues, estrella } })));
cpSync(join(AQUI, "publico"), S, { recursive: true });
if (existsSync(join(M, "generado"))) cpSync(join(M, "generado"), S, { recursive: true });

writeFileSync(join(S, "img/guirnalda.svg"), guirnalda(false)); writeFileSync(join(S, "img/guirnalda-luz.svg"), guirnalda(true));

const hoy = new Date().toISOString().slice(0, 10);
writeFileSync(join(S, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${n.url}/sitemap.xml\n`);
writeFileSync(join(S, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n<url><loc>${n.url}/</loc><lastmod>${hoy}</lastmod>${carta.fotos.map((f) => `<image:image><image:loc>${n.url}/img/${f.id}-${anchos(foto(f.id), [1080])[0]}.webp</image:loc></image:image>`).join("")}</url>\n</urlset>\n`);
writeFileSync(join(S, "site.webmanifest"), JSON.stringify({ name: n.nombre, short_name: n.corto, lang: "es-CL", start_url: "/", display: "standalone", background_color: "#FFC01F", theme_color: "#FFC01F", icons: [{ src: "/icono-192.png", sizes: "192x192", type: "image/png" }, { src: "/icono-512.png", sizes: "512x512", type: "image/png" }, { src: "/icono-512-mascara.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] }, null, 1));
const caraVcf = existsSync(join(M, "generado/icono-192.png")) ? (await sharp(join(M, "generado/icono-192.png")).flatten({ background: "#FFC01F" }).jpeg({ quality: 82 }).toBuffer()).toString("base64") : "";
const dobla = (l) => l.match(/.{1,74}/g).join("\r\n ");
writeFileSync(join(S, "al-paso.vcf"), ["BEGIN:VCARD", "VERSION:3.0", `N:;${n.nombre};;;`, `FN:${n.nombre}`, `ORG:${n.nombre}`, `TEL;TYPE=CELL,VOICE:${n.telefono.replace(/\s/g, "")}`, `URL:${n.url}`, `X-SOCIALPROFILE;TYPE=instagram:https://www.instagram.com/${n.instagram}`, ...(caraVcf ? [dobla(`PHOTO;ENCODING=b;TYPE=JPEG:${caraVcf}`)] : []), "END:VCARD", ""].join("\r\n"));
const ld = createHash("sha256").update(JSON.stringify(jsonld).replace(/</g, "\\u003c")).digest("base64");
writeFileSync(join(S, "_headers"), `/*
  Content-Security-Policy: default-src 'none'; script-src 'self' 'sha256-${ld}'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/img/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000
/letras/*
  Cache-Control: public, max-age=31536000, immutable
/estilo.css
  Cache-Control: public, max-age=31536000, immutable
/app.js
  Cache-Control: public, max-age=31536000, immutable
/al-paso.vcf
  Content-Type: text/vcard; charset=utf-8
`);

// las imágenes se convierten de a cuatro
for (let i = 0; i < pendientes.length; i += 4) await Promise.all(pendientes.slice(i, i + 4).map((f) => f()));

// ---------- revisión: nada roto ----------
const html = lee(join(S, "index.html")) + lee(join(S, "404.html")), faltan = new Set();
for (const [, r] of (html + css.replace(/url\(/g, ' src="').replace(/\)/g, '"')).matchAll(/(?:src|href)="\/?([^":#?]+)(?:\?[^"]*)?"/g)) if (!/^(data|https?|tel)/.test(r) && !existsSync(join(S, r))) faltan.add(r);
for (const [, j] of html.matchAll(/(?:image)?srcset="([^"]+)"/g)) for (const x of j.split(",")) { const r = x.trim().split(" ")[0]; if (!existsSync(join(S, r))) faltan.add(r); }
const ids = new Set([...lee(join(S, "index.html")).matchAll(/ id="([^"]+)"/g)].map((x) => x[1]));
for (const [, a] of lee(join(S, "index.html")).matchAll(/href="#([^"]+)"/g)) if (!ids.has(a)) faltan.add("#" + a);
if (faltan.size) { console.error("Faltan archivos o anclas:", [...faltan].join(", ")); process.exitCode = 1; }
const peso = (d) => readdirSync(d, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? peso(join(d, e.name)) : statSync(join(d, e.name)).size), 0);
console.log(`Listo: ${pendientes.length} imágenes nuevas, HTML ${(statSync(join(S, "index.html")).size / 1024).toFixed(0)} KB, CSS ${(css.length / 1024).toFixed(1)} KB, JS ${(js.length / 1024).toFixed(1)} KB, sitio completo ${(peso(S) / 1048576).toFixed(1)} MB`);
