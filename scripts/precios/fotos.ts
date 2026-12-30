/**
 * Paso 3: baja la foto de cada producto y le quita el fondo, para que "se pare" en la repisa.
 *   node scripts/precios/fotos.ts [cl ar pe ...]
 *
 * Se salta las fotos que ya existen; para rehacer una, borra su .webp. `fotos-elegidas.json` guarda las
 * excepciones: productos cuya foto principal viene cortada, tapada o con cintas pegadas encima.
 *
 * Los bordes quedan más finos si además está @imgly/background-removal-node, que pesa mucho y por eso no es
 * dependencia de la app:  npm install --no-save @imgly/background-removal-node@1.4.5
 * (o apunta RECORTES_MODULOS a una carpeta node_modules que ya lo tenga).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { recortar } from "./recorte.ts";

const CACHE = process.env.PRECIOS_CACHE ?? join(import.meta.dirname, ".cache");
const DATOS = join(import.meta.dirname, "../../src/data/precios");
const PUBLICO = join(import.meta.dirname, "../../public/productos");
/** Tamaño final y tamaño al que se recorta: el doble, para que el borde quede suave. */
const [LADO, TRABAJO] = [384, 800];

type Elegida = { /** Otra foto del mismo producto en la tienda. */ url?: string; /** Parte de la foto que sirve: izquierda, arriba, derecha, abajo (0 a 1). */ corte?: [number, number, number, number]; casco?: boolean };
const elegidas = JSON.parse(readFileSync(join(import.meta.dirname, "fotos-elegidas.json"), "utf8")) as Record<string, Record<string, Elegida>>;

const requerir = createRequire(process.env.RECORTES_MODULOS ? pathToFileURL(join(process.env.RECORTES_MODULOS, "x.js")) : import.meta.url);
const sharp = createRequire(import.meta.url)("sharp") as typeof import("sharp").default;

type Quitar = (b: Blob, o?: object) => Promise<Blob>;
let quitarFondo: { quitar: Quitar; modelo: string } | null = null;
try {
  const { removeBackground } = requerir("@imgly/background-removal-node") as { removeBackground: Quitar };
  // El modelo viene dentro del paquete; hay que decirle dónde quedó instalado.
  quitarFondo = { quitar: removeBackground, modelo: pathToFileURL(join(requerir.resolve("@imgly/background-removal-node"), "..", "/")).href };
} catch {
  console.log("Sin @imgly/background-removal-node: se recorta solo con el fondo blanco.");
}

async function bajar(url: string, destino: string): Promise<Buffer> {
  if (existsSync(destino)) return readFileSync(destino);
  const grande = url.replace(/\/ids\/(\d+)(?:-\d+-\d+)?\//, "/ids/$1-800-800/");
  const r = await fetch(grande, { signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const b = Buffer.from(await r.arrayBuffer());
  writeFileSync(destino, b);
  return b;
}

/** Transparencia que propone el modelo, con el resultado guardado porque tarda varios segundos por foto. */
async function mascara(foto: Buffer, guardada: string): Promise<Uint8Array | undefined> {
  if (!existsSync(guardada)) {
    if (!quitarFondo) return undefined;
    const plana = await sharp(foto).flatten({ background: "#fff" }).jpeg({ quality: 95 }).toBuffer();
    const png = await quitarFondo.quitar(new Blob([new Uint8Array(plana)], { type: "image/jpeg" }), { publicPath: quitarFondo.modelo, model: "medium", output: { format: "image/png" } });
    writeFileSync(guardada, Buffer.from(await png.arrayBuffer()));
  }
  return sharp(guardada).ensureAlpha().extractChannel("alpha").resize(TRABAJO, TRABAJO, { fit: "contain", background: "#000" }).raw().toBuffer();
}

async function procesar(foto: Buffer, guardada: string, destino: string, { corte, casco }: Elegida) {
  const cuadro = { width: TRABAJO, height: TRABAJO, channels: 3 as const };
  const rgb = await sharp(foto).flatten({ background: "#fff" }).resize(TRABAJO, TRABAJO, { fit: "contain", background: "#fff" }).toColourspace("srgb").removeAlpha().raw().toBuffer();
  const modelo = await mascara(foto, guardada);
  if (corte) {
    const [x0, y0, x1, y1] = corte.map((v) => v * TRABAJO);
    for (let i = 0; i < TRABAJO * TRABAJO; i++)
      if (i % TRABAJO < x0 || i % TRABAJO > x1 || i / TRABAJO < y0 || i / TRABAJO > y1) {
        rgb.fill(255, i * 3, i * 3 + 3);
        if (modelo) modelo[i] = 0;
      }
  }
  const { alfa, aviso } = recortar(rgb, TRABAJO, TRABAJO, modelo, casco);
  const png = await sharp(rgb, { raw: cuadro }).joinChannel(Buffer.from(alfa.buffer), { raw: { ...cuadro, channels: 1 } }).png({ compressionLevel: 1 }).toBuffer();
  const ajustada = await sharp(png).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 12 }).toBuffer().catch(() => png);
  await sharp(ajustada).resize(LADO, LADO, { fit: "inside", withoutEnlargement: false }).webp({ quality: 74, alphaQuality: 85, effort: 6 }).toFile(destino);
  return aviso.filter((a) => !a.startsWith("quitó"));
}

const pedidos = process.argv.slice(2);
const paises = pedidos.length ? pedidos : readdirSync(DATOS).map((f) => f.replace(".json", ""));
for (const pais of paises) {
  const { productos } = JSON.parse(readFileSync(join(DATOS, `${pais}.json`), "utf8")) as { productos: { id: string }[] };
  const fotos = JSON.parse(readFileSync(join(CACHE, `fotos-${pais}.json`), "utf8")) as Record<string, string>;
  const [dir, crudas, recortes] = [join(PUBLICO, pais), join(CACHE, "originales", pais), join(CACHE, "recortes", pais)];
  for (const d of [dir, crudas, recortes]) mkdirSync(d, { recursive: true });

  const vigentes = new Set(productos.map((p) => `${p.id}.webp`));
  for (const f of readdirSync(dir)) if (!vigentes.has(f)) unlinkSync(join(dir, f));

  let [hechas, fallas] = [0, 0];
  const pendientes = productos.filter(({ id }) => !existsSync(join(dir, `${id}.webp`)));
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let p = pendientes.shift(); p; p = pendientes.shift()) {
        const x = elegidas[pais]?.[p.id] ?? {};
        const nombre = x.url ? `${p.id}--${createHash("sha1").update(x.url).digest("hex").slice(0, 8)}` : p.id;
        try {
          const foto = await bajar(x.url ?? fotos[p.id], join(crudas, `${nombre}.jpg`));
          const aviso = await procesar(foto, join(recortes, `${nombre}.png`), join(dir, `${p.id}.webp`), x);
          hechas++;
          if (aviso.length && process.env.DETALLE) console.log(`${pais}: ${p.id}: ${aviso.join(", ")}`);
          if (hechas % 50 === 0) console.log(`${pais}: ${hechas} listas`);
        } catch (e) {
          fallas++;
          console.log(`${pais}: falló ${p.id} (${(e as Error).message})`);
        }
      }
    }),
  );
  console.log(`${pais}: ${hechas} fotos nuevas, ${fallas} fallas, ${productos.length} productos`);
}
