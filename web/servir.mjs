/** Sirve web/sitio (o la carpeta que se diga) como lo hará el servidor de verdad. node web/servir.mjs [carpeta] [puerto] */
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const solo = process.argv[1] === fileURLToPath(import.meta.url);
const carpeta = path.resolve((solo && process.argv[2]) || path.join(path.dirname(fileURLToPath(import.meta.url)), "sitio"));
const TIPOS = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", svg: "image/svg+xml", webp: "image/webp", png: "image/png", jpg: "image/jpeg", mp4: "video/mp4", vtt: "text/vtt", woff2: "font/woff2", webmanifest: "application/manifest+json", xml: "application/xml", txt: "text/plain; charset=utf-8", gz: "application/gzip" };
/** Las cabeceras de _headers, para probar con las mismas reglas de seguridad. */
const reglas = existsSync(path.join(carpeta, "_headers"))
  ? readFileSync(path.join(carpeta, "_headers"), "utf8")
      .split(/\n(?=\/)/)
      .map((b) => b.trim().split("\n"))
      .map(([ruta, ...l]) => ({ ruta: new RegExp(`^${ruta.replace(/\*/g, ".*")}$`), l: l.map((x) => /^\s*([\w-]+): (.*)$/.exec(x)).filter(Boolean).map((m) => [m[1], m[2]]) }))
  : [];

export const servidor = createServer((q, r) => {
  const ruta = decodeURIComponent(new URL(q.url, "http://x").pathname);
  let archivo = path.join(carpeta, ruta);
  if (!archivo.startsWith(carpeta)) return void r.writeHead(403).end();
  if (existsSync(archivo) && statSync(archivo).isDirectory()) {
    if (!ruta.endsWith("/")) return void r.writeHead(301, { location: `${ruta}/` }).end();
    archivo = path.join(archivo, "index.html");
  }
  const falta = !existsSync(archivo);
  // Cada idioma tiene su 404, como dice _redirects.
  if (falta) archivo = path.join(carpeta, /^\/(en|pt)\//.exec(ruta)?.[1] ?? "", "404.html");
  if (!existsSync(archivo)) return void r.writeHead(404).end();
  const { size } = statSync(archivo);
  for (const x of reglas) if (x.ruta.test(ruta)) for (const [k, v] of x.l) r.setHeader(k, v);
  r.setHeader("content-type", TIPOS[path.extname(archivo).slice(1)] ?? "application/octet-stream");
  r.setHeader("accept-ranges", "bytes");
  const tramo = /bytes=(\d*)-(\d*)/.exec(q.headers.range ?? "");
  if (tramo && !falta) {
    const [de, a] = [tramo[1] ? Number(tramo[1]) : size - Number(tramo[2]), tramo[1] && tramo[2] ? Number(tramo[2]) : size - 1];
    r.writeHead(206, { "content-range": `bytes ${de}-${a}/${size}`, "content-length": a - de + 1 });
    return void createReadStream(archivo, { start: de, end: a }).pipe(r);
  }
  // El texto viaja comprimido, como en el servidor de verdad.
  if (/gzip/.test(q.headers["accept-encoding"] ?? "") && /\.(html|js|css|svg|vtt|xml|txt|webmanifest)$/.test(archivo)) {
    const zip = gzipSync(readFileSync(archivo));
    return void r.writeHead(falta ? 404 : 200, { "content-encoding": "gzip", "content-length": zip.length, vary: "accept-encoding" }).end(zip);
  }
  r.writeHead(falta ? 404 : 200, { "content-length": size });
  createReadStream(archivo).pipe(r);
});
if (solo) servidor.listen(Number(process.argv[3] ?? 4300), () => console.log(`http://localhost:${servidor.address().port}`));
