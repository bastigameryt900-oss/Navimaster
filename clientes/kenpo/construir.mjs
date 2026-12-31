// Construye el sitio completo en sitio/: página, medios, y área cifrada.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { construirPagina } from "./fuente/plantilla.mjs";
import { cifrarArea } from "./fuente/cifrar.mjs";

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const SITIO = path.join(RAIZ, "sitio");
const MAT = process.argv[2] || "/tmp/claude-0/s/257857697998/scratchpad/kenpo/material";
const DOMINIO = "kenpopowerevolution.life";

function copiarDir(src, dst){
  fs.mkdirSync(dst, {recursive:true});
  for(const e of fs.readdirSync(src, {withFileTypes:true})){
    const s=path.join(src,e.name), d=path.join(dst,e.name);
    if(e.isDirectory()) copiarDir(s,d); else fs.copyFileSync(s,d);
  }
}

// limpiar
fs.rmSync(SITIO, {recursive:true, force:true});
fs.mkdirSync(SITIO, {recursive:true});

// 1) página
const datos = JSON.parse(fs.readFileSync(path.join(RAIZ,"fuente","datos.json"),"utf8"));
fs.writeFileSync(path.join(SITIO,"index.html"), construirPagina(datos));

// 2) fuente (solo css + js que el sitio usa)
fs.mkdirSync(path.join(SITIO,"fuente","js"), {recursive:true});
for(const f of ["estilo.css","area.css"]) fs.copyFileSync(path.join(RAIZ,"fuente",f), path.join(SITIO,"fuente",f));
for(const f of ["sitio.js","alumnos.js"]) fs.copyFileSync(path.join(RAIZ,"fuente","js",f), path.join(SITIO,"fuente","js",f));

// 3) medios
copiarDir(path.join(RAIZ,"medios"), path.join(SITIO,"medios"));

// 4) archivos de hosting
fs.writeFileSync(path.join(SITIO,"_headers"),
`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
/medios/*
  Cache-Control: public, max-age=31536000, immutable
/fuente/*
  Cache-Control: public, max-age=86400
/area/d/*
  Cache-Control: public, max-age=31536000, immutable
/area/m/*
  Cache-Control: public, max-age=3600
/area/acceso.json
  Cache-Control: no-store
`);
fs.writeFileSync(path.join(SITIO,"robots.txt"), `User-agent: *\nAllow: /\nSitemap: https://${DOMINIO}/sitemap.xml\n`);
fs.writeFileSync(path.join(SITIO,"sitemap.xml"),
`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://${DOMINIO}/</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>\n</urlset>\n`);
fs.writeFileSync(path.join(SITIO,"404.html"),
`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>No encontrado</title><meta http-equiv="refresh" content="3;url=/"><style>body{background:#09090b;color:#f4ede1;font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0;text-align:center}a{color:#d9a441}</style></head><body><div><h1>404</h1><p>Esta página no existe. Volviendo al inicio…</p><a href="/">Ir al inicio</a></div></body></html>`);

// 5) área cifrada
const r = cifrarArea(MAT, SITIO, {regenerar: process.argv.includes("--regen-claves")});

console.log("✔ Sitio construido en sitio/");
console.log(`  área: ${r.blobs} archivos cifrados · ${r.manifiestos} manifiestos · ${r.grants} grants`);
if(r.faltan.length) console.log("  ⚠ faltaron archivos:", r.faltan.join(", "));
console.log("  claves privadas:", r.hojaPath);
