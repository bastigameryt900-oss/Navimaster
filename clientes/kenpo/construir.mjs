// Construye las dos versiones del sitio:
//   sitio/  la que se sube al hosting: cada zona tiene su dirección (/horarios/, /clases/…)
//   vista/  la misma en una sola página, para revisarla antes de subir
// Uso: node construir.mjs <carpeta privada del material> [carpeta del área ya cifrada]
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { crear } from "./fuente/plantilla.mjs";
import { cifrarArea } from "./fuente/cifrar.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url)), en = (...p) => path.join(AQUI, ...p);
const [MATERIAL, CIFRADA] = process.argv.slice(2).filter(a => !a.startsWith("--"));
if (!MATERIAL) { console.error("Falta la carpeta privada del material."); process.exit(1); }
const datos = JSON.parse(fs.readFileSync(en("fuente/datos.json"), "utf8")), lee = f => fs.readFileSync(en("fuente", f), "utf8");
const estilo = lee("estilo.css"), sitioJs = lee("js/sitio.js"), alumnosJs = lee("js/alumnos.js");
const v = crypto.createHash("sha256").update(estilo + sitioJs + alumnosJs).digest("hex").slice(0, 8);

// Solo viaja lo que la página nombra: nada suelto de las carpetas de trabajo.
const MEDIOS = new Set([
  "logo-kenpo.webp", "equipo.webp", "emblema-tatum.webp", "fekachi.webp", "portada/recorte.webp", "portada/portada.mp4", "portada/portada-m.mp4", "portada/clases.mp4", "portada/clases.webp",
  "fotos/equipo.webp", "fotos/azul-1.webp", "fotos/azul-2.webp", "fotos/azul-3.webp", ...datos.galeria.map(f => `fotos/${f.f}.webp`), ...datos.disciplina.docs.map(f => `${f.f}.webp`),
  ...datos.clases.videos.flatMap(x => [`clases/${x.f}.mp4`, `posters/${x.f}.webp`]),
]);
const DOMINIO = datos.marca.dominio;

function armar(dir, modo, raiz) {
  fs.rmSync(en(dir), { recursive: true, force: true }); fs.mkdirSync(en(dir), { recursive: true });
  const pon = (f, x) => { fs.mkdirSync(path.dirname(en(dir, f)), { recursive: true }); fs.writeFileSync(en(dir, f), x); };
  const copia = (a, f) => { fs.mkdirSync(path.dirname(en(dir, f)), { recursive: true }); fs.copyFileSync(a, en(dir, f)); };
  const { pagina, url, zonas } = crear(datos, { modo, raiz });
  pon("estilo.css", estilo); pon("sitio.js", sitioJs); pon("alumnos.js", alumnosJs);
  for (const f of MEDIOS) copia(en("medios", f), `medios/${f}`);
  for (const c of ["cinturon", "letras"]) for (const f of fs.readdirSync(en("publico", c))) copia(en("publico", c, f), `${c}/${f}`);
  copia(en("publico/gi.webp"), "gi.webp");
  if (CIFRADA) fs.cpSync(CIFRADA, en(dir, "area"), { recursive: true });
  pon("index.html", pagina("portada", v));
  if (modo !== "rutas") return;
  for (const z of zonas) pon(`${z}/index.html`, pagina(z, v));
  for (const f of ["favicon.ico", "icono.png", "apple-touch-icon.png"]) copia(en("publico", f), f);
  copia(en("medios/og.jpg"), "og.jpg"); // tiene personas: vive con los medios, fuera del repositorio
  pon("404.html", pagina("portada", v).replace(/<title>.*?<\/title>/, "<title>Esta página no existe · Kenpo Karate Power Evolution</title>").replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"'));
  pon("robots.txt", `User-agent: *\nDisallow: /area/\n\nSitemap: https://${DOMINIO}/sitemap.xml\n`);
  pon("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["portada", ...zonas.filter(z => z !== "alumnos")].map(z => `  <url><loc>${url(z)}</loc></url>`).join("\n")}\n</urlset>\n`);
  pon("_headers", `/*
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Strict-Transport-Security: max-age=31536000
/medios/*
  Cache-Control: public, max-age=604800
/cinturon/*
  Cache-Control: public, max-age=604800
/letras/*
  Cache-Control: public, max-age=31536000, immutable
/area/*
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store
/area/d/*
  Cache-Control: private, max-age=86400
`);
}

armar("sitio", "rutas", "/"); armar("vista", "anclas", "");
if (!CIFRADA) {
  const r = cifrarArea(MATERIAL, en("sitio"), { regenerar: process.argv.includes("--regen-claves") });
  fs.cpSync(en("sitio/area"), en("vista/area"), { recursive: true });
  console.log(`área cifrada de nuevo: ${r.blobs} archivos, ${r.manifiestos} índices, ${r.grants} permisos${r.faltan.length ? `. Faltaron ${r.faltan.length}` : ""}`);
}
for (const d of ["sitio", "vista"]) {
  const fs_ = fs.readdirSync(en(d), { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => fs.statSync(path.join(e.parentPath, e.name)).size);
  console.log(`${d}/  ${fs_.length} archivos, ${(fs_.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB, el mayor de ${(Math.max(...fs_) / 1e6).toFixed(1)} MB`);
}
