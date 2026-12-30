/**
 * Arma Precio Justo en una sola página, sin servidor: sirve para publicarla como artefacto o en cualquier hosting de archivos.
 *   node scripts/artefacto/armar.ts [carpeta]      (por defecto, dist-artefacto)
 *
 * Usa las mismas vistas que la app. Solo cambia lo que depende de un servidor: la navegación, las rutas de las
 * fotos y la consulta al modelo. No tiene búsqueda en vivo ni "Verificar ahora".
 */
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import tailwind from "@tailwindcss/postcss";
import { build, type Plugin } from "esbuild";
import postcss from "postcss";
import { caraDe, estrellas } from "../../src/lib/calculos.ts";
import { CATEGORIAS } from "../../src/lib/paises.ts";
import type { Catalogo } from "../../src/lib/tipos.ts";

const AQUI = import.meta.dirname;
const RAIZ = join(AQUI, "../..");
const SALIDA = resolve(process.argv[2] ?? join(RAIZ, "dist-artefacto"));
const PAISES = ["cl", "ar", "pe", "co", "cr"];
/** Una página publicada admite 512 archivos; con margen. */
const TOPE = 500;
/** De cada cuatro productos, el menos buscado lleva su foto en un paquete con otras (ver fotos.ts). */
const APARTE = 1 / 4;
const POR_PAQUETE = 16;

const CAMBIOS: Record<string, string> = {
  "src/lib/nav.tsx": "nav.tsx",
  "src/lib/fotos.ts": "fotos.ts",
  "src/componentes/Foto.tsx": "Foto.tsx",
  "src/lib/justo/pedir.ts": "pedir.ts",
  "src/componentes/3d/imagen.ts": "imagen.ts",
};
const reemplazos: Plugin = {
  name: "reemplazos",
  setup(b) {
    b.onResolve({ filter: /(nav|fotos|Foto|pedir|imagen)(\.tsx?)?$/ }, async (x) => {
      if (x.pluginData === "visto") return;
      const r = await b.resolve(x.path, { importer: x.importer, resolveDir: x.resolveDir, kind: x.kind, pluginData: "visto" });
      const cambio = CAMBIOS[relative(RAIZ, r.path)];
      return cambio ? { path: join(AQUI, cambio) } : r;
    });
  },
};

rmSync(SALIDA, { recursive: true, force: true });
for (const d of ["datos", "fotos", "fuentes"]) mkdirSync(join(SALIDA, d), { recursive: true });

await build({
  absWorkingDir: RAIZ,
  entryPoints: { app: "scripts/artefacto/entrada.tsx" },
  outdir: SALIDA,
  chunkNames: "partes/[name]-[hash]",
  bundle: true,
  format: "esm",
  splitting: true,
  minify: true,
  jsx: "automatic",
  target: ["es2022", "safari16.4"],
  legalComments: "eof",
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [reemplazos],
});

const css = join(RAIZ, "src/app/globals.css");
const { css: estilo } = await postcss([tailwind({ base: RAIZ, optimize: { minify: true } })]).process(readFileSync(css, "utf8"), { from: css });
const letra = readFileSync(join(RAIZ, "src/app/fonts/archivo-latin.woff2")).toString("base64");
cpSync(join(RAIZ, "src/app/fonts/archivo-extra.woff2"), join(SALIDA, "fuentes/archivo-extra.woff2"));
writeFileSync(
  join(SALIDA, "estilo.css"),
  `${estilo}
@font-face{font-family:"Archivo PJ";src:url(data:font/woff2;base64,${letra}) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap}
@font-face{font-family:"Archivo PJ Extra";src:url(fuentes/archivo-extra.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap;unicode-range:U+0100-02BA,U+20A0-20C0}
:root{--f-archivo:"Archivo PJ";--f-extra:"Archivo PJ Extra"}
`,
);

/** Un arreglo con un registro por línea: se puede leer y comparar entre versiones. */
const enLineas = (archivo: string, filas: unknown[]) => writeFileSync(join(SALIDA, archivo), `[\n${filas.map((x) => JSON.stringify(x)).join(",\n")}\n]\n`);

for (const pais of PAISES) {
  const catalogo = JSON.parse(readFileSync(join(RAIZ, `src/data/precios/${pais}.json`), "utf8")) as Catalogo;
  const { productos, ...cabeza } = catalogo;
  // Lo que se ve en el inicio va siempre en archivos sueltos.
  const enInicio = new Set([...estrellas(catalogo, 10), ...CATEGORIAS.map((c) => caraDe(productos.filter((p) => p.cat === c.id)))].map((p) => p?.id));
  const foto = (id: string) => join(RAIZ, `public/productos/${pais}/${id}.webp`);
  const menos = productos.filter((p) => !enInicio.has(p.id)).sort((a, b) => a.popular - b.popular).slice(0, Math.round(productos.length * APARTE)).map((p) => p.id);
  const aparte = Array.from({ length: Math.ceil(menos.length / POR_PAQUETE) }, (_, i) => menos.slice(i * POR_PAQUETE, (i + 1) * POR_PAQUETE));
  mkdirSync(join(SALIDA, `fotos/${pais}`));
  productos.filter((p) => !menos.includes(p.id)).forEach((p, i) => cpSync(foto(p.id), join(SALIDA, `fotos/${pais}/${i}.webp`)));
  aparte.forEach((ids, i) => enLineas(`fotos/${pais}/aparte-${i}.json`, ids.map((id) => ({ id, foto: `data:image/webp;base64,${readFileSync(foto(id)).toString("base64")}` }))));
  // El código interno de cada tienda solo sirve para volver a consultar el precio, y aquí no hay servidor que lo haga.
  const filas = productos.map((p) => ({ ...p, precios: p.precios.map((x) => Object.fromEntries(Object.entries(x).filter(([k]) => k !== "s"))) }));
  enLineas(`datos/${pais}.json`, [{ ...cabeza, aparte }, ...filas]);
}
cpSync(join(RAIZ, "public/productos/canasta.webp"), join(SALIDA, "fotos/canasta.webp"));
cpSync(join(AQUI, "pagina.html"), join(SALIDA, "index.html"));

const archivos = readdirSync(SALIDA, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => join(x.parentPath, x.name));
const kb = (f: string) => Math.round(statSync(f).size / 1024);
for (const f of archivos.filter((x) => !x.endsWith(".webp"))) console.log(`${String(kb(f)).padStart(6)} KB  ${relative(SALIDA, f)}`);
if (archivos.length > TOPE) throw new Error(`Son ${archivos.length} archivos y caben ${TOPE}: sube APARTE.`);
console.log(`${archivos.length} archivos, ${Math.round(archivos.reduce((a, f) => a + kb(f), 0) / 1024)} MB en ${SALIDA}`);
