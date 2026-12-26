/**
 * Construye aurorastudios.shop: páginas ya escritas en HTML, un estilo y los guiones justos.
 *
 *   npm run web             la deja en web/sitio, lista para subir
 *   npm run web -- --vista  la deja en web/vista: todo en una carpeta y con direcciones relativas
 *
 * El visor de la vista previa no entrega archivos .gz ni .vtt: ahí los juguetes van como texto
 * y los subtítulos, dentro de la página.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";

const WEB = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.dirname(WEB);
const vistaPrevia = process.argv.includes("--vista");
const SALIDA = path.join(WEB, vistaPrevia ? "vista" : "sitio");
const poner = (archivo, contenido) => mkdir(path.dirname(path.join(SALIDA, archivo)), { recursive: true }).then(() => writeFile(path.join(SALIDA, archivo), contenido));

await rm(SALIDA, { recursive: true, force: true });
await mkdir(SALIDA, { recursive: true });

// ---------- Estilo y guiones ----------
/** Lo que en la app habla con el teléfono, en la web no hace nada. */
const sinTelefono = { name: "sin-telefono", setup: (b) => b.onResolve({ filter: /\/nativo$/ }, () => ({ path: path.join(WEB, "cliente/nativo.ts") })) };
const comun = { bundle: true, minify: true, logLevel: "warning", target: ["chrome111", "safari16.4", "firefox115"], outdir: SALIDA, metafile: true, alias: { "@": RAIZ }, define: { VISTA_PREVIA: String(vistaPrevia) } };
const [guiones, estilo] = await Promise.all([
  build({ ...comun, entryPoints: ["sitio", "casa"].map((n) => path.join(WEB, `cliente/${n}.ts`)), format: "esm", splitting: true, entryNames: "[name]-[hash]", chunkNames: "parte-[hash]", plugins: [sinTelefono] }),
  build({ ...comun, entryPoints: [path.join(WEB, "estilo/sitio.css")], entryNames: "[name]-[hash]", external: ["./fuentes/*", "./img/*"] }),
]);
const piezas = {};
for (const [archivo, o] of Object.entries({ ...guiones.metafile.outputs, ...estilo.metafile.outputs })) if (o.entryPoint) piezas[path.basename(o.entryPoint).replace(/\.ts$/, ".js")] = path.basename(archivo);

// ---------- Páginas ----------
const taller = path.join(RAIZ, "node_modules/.cache/web");
await mkdir(taller, { recursive: true });
const molde = path.join(taller, `sitio-${process.pid}.mjs`);
await build({ entryPoints: [path.join(WEB, "sitio.tsx")], bundle: true, platform: "node", format: "esm", packages: "external", outfile: molde, jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "warning", alias: { "@": RAIZ } });
const { paginas, logo, COLORES, NOCHE, ESTUDIO, FECHAS, IDIOMAS, LENGUAS, RUTAS, TEXTOS, WEB: DIRECCION } = await import(pathToFileURL(molde).href);
await rm(molde);
const hechas = paginas({ vistaPrevia, piezas });
if (vistaPrevia) {
  const restaura = readFileSync(path.join(WEB, "vista-previa.html"), "utf8");
  const enTexto = (_, f) => `"data:text/vtt;base64,${readFileSync([`web/publico/${f}`, `public/${f}`].map((x) => path.join(RAIZ, x)).find(existsSync), "base64")}"`;
  for (const p of hechas) p.html = p.html.replace(/"\.\/(media\/[\w-]+\.vtt)"/g, enTexto).replace("</body>", () => `${p.html.includes("<textarea") ? restaura : ""}</body>`);
  await poner("3d/juguetes.txt", readFileSync(path.join(WEB, "publico/3d/juguetes.bin.gz"), "base64"));
}
await Promise.all(hechas.map((p) => poner(p.archivo, p.html)));

// ---------- Imágenes, letras y videos ----------
const copiar = (de, a) => cp(path.join(RAIZ, de), path.join(SALIDA, a), { recursive: true, filter: (f) => !vistaPrevia || !/\.(gz|vtt)$/.test(f) });
const MEDIOS = ["anillo-dia.webp", "anillo-noche.webp", "proceso.mp4", "proceso.webp", "proceso.vtt", "servicios.mp4", "servicios.webp", "servicios-en.vtt", "servicios-pt.vtt", ...["bots", "web", "apps", "reels", "video", "medida"].flatMap((n) => [`${n}.mp4`, `${n}.webp`])];
await copiar("web/publico", ".");
await Promise.all([copiar("web/fuentes", "fuentes"), copiar("public/proyectos", "proyectos"), ...MEDIOS.map((n) => copiar(`public/media/${n}`, `media/${n}`))]);

const svg = (dentro, fondo = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${fondo}${dentro}</svg>`;
// En la pestaña del navegador la A cambia a blanco si el sistema está en oscuro.
await poner("favicon.svg", svg(`<style>.a path:not([fill^="#"]){stroke:${NOCHE}}@media(prefers-color-scheme:dark){.a path:not([fill^="#"]){stroke:#fff}}</style><g class="a">${logo(COLORES, NOCHE)}</g>`));
const enBlanco = Buffer.from(svg(`<g transform="translate(50 50) scale(.84) translate(-50 -50)">${logo(COLORES, NOCHE)}</g>`, '<rect width="100" height="100" fill="#fff"/>'));
await Promise.all([["favicon-32.png", 32], ["icon-192.png", 192], ["icon-512.png", 512], ["apple-touch-icon.png", 180]].map(([n, lado]) => sharp(enBlanco, { density: 400 }).resize(lado, lado).png({ palette: true, compressionLevel: 9 }).toFile(path.join(SALIDA, n))));

// ---------- Lo que leen los buscadores y el servidor ----------
if (!vistaPrevia) {
  const t = TEXTOS.es;
  await poner("site.webmanifest", JSON.stringify({ name: ESTUDIO, short_name: "Aurora Studios", description: t.meta.ogDescription, lang: "es-CL", start_url: "/", display: "browser", background_color: "#ffffff", theme_color: "#ffffff", icons: [192, 512].map((n) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })) }, null, 2));
  await poner("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${DIRECCION}/sitemap.xml\n`);
  const hoy = new Date().toISOString().slice(0, 10);
  const alternas = (r) => [...LENGUAS.map((l) => [IDIOMAS[l].hreflang, r[l]]), ["x-default", r.es]].map(([h, u]) => `    <xhtml:link rel="alternate" hreflang="${h}" href="${DIRECCION}${u}" />`).join("\n");
  const entradas = Object.entries(RUTAS).flatMap(([p, r]) => LENGUAS.map((l) => `  <url>\n    <loc>${DIRECCION}${r[l]}</loc>\n    <lastmod>${FECHAS[p] ?? hoy}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${p === "inicio" ? (l === "es" ? "1.0" : "0.8") : "0.3"}</priority>\n${alternas(r)}\n  </url>`));
  await poner("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entradas.join("\n")}\n</urlset>\n`);

  await poner("_redirects", LENGUAS.filter((l) => l !== "es").map((l) => `/${l}/*  /${l}/404.html  404\n`).join(""));

  // Solo pueden correr los guiones del sitio: los de la cabecera se reconocen por su huella.
  const huellas = new Set(hechas.flatMap((p) => [...p.html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`)));
  const reglas = ["default-src 'self'", `script-src 'self' ${[...huellas].join(" ")}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' blob:", "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'"].join("; ");
  const parasiempre = "  Cache-Control: public, max-age=31536000, immutable";
  await poner(
    "_headers",
    `/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: SAMEORIGIN\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Content-Security-Policy: ${reglas}\n` +
      ["/sitio-*", "/casa-*", "/parte-*", "/fuentes/*"].map((r) => `\n${r}\n${parasiempre}\n`).join("") +
      ["/img/*", "/media/*", "/proyectos/*", "/3d/*"].map((r) => `\n${r}\n  Cache-Control: public, max-age=604800\n`).join(""),
  );
}
const kb = (o) => Object.entries(o).map(([f, x]) => `${path.basename(f)} ${(x.bytes / 1024).toFixed(1)} KB`).join(" · ");
console.log(`${hechas.length} páginas en ${path.relative(RAIZ, SALIDA)}\n${kb(guiones.metafile.outputs)}\n${kb(estilo.metafile.outputs)}`);
