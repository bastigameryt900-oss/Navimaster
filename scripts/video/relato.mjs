/**
 * Un video con voz, entero, a partir de su guion: «proceso» es «Cómo trabajamos» y «servicios», la explicación
 * de cada servicio con sus precios.
 *
 *   MODELOS=carpeta PYTHON=…/bin/python node scripts/video/relato.mjs servicios
 *
 * Lee data/guion-servicios.json, graba la voz (voz.py), compone la música (musica-relato.py), dibuja los cuadros
 * (relato.html) y deja public/media/servicios.mp4, .webp y .vtt, y data/video-servicios.json con los capítulos que
 * usan los reproductores. Si el guion trae «en» y «pt», una línea por frase, escribe también esos subtítulos.
 *
 *   --mira 0,120,300   solo una hoja con esos cuadros, para revisar (usa la última voz)
 *   COPIA=archivo.mp4  además, el video entero de 1080 × 1920, para publicarlo
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bucles, dibujante, ffmpeg, hoja, montar } from "./cuadros.mjs";
import { RAIZ } from "./servidor.mjs";

const cual = process.argv[2];
if (!["proceso", "servicios"].includes(cual)) throw new Error("¿Cuál video? proceso o servicios");
const TALLER = process.env.TALLER ?? join(tmpdir(), `video-${cual}`);
const GUION = join(RAIZ, `data/guion-${cual}.json`);
const { escenas } = JSON.parse(readFileSync(GUION, "utf8"));
const DIBUJOS = ["hola", "charla", "piezas", "productos", "entrega", "compromisos", "servicio", "cierre"];
for (const { capitulo, escena } of escenas)
  if (!DIBUJOS.includes(escena)) throw new Error(`«${capitulo}»: la escena tiene que ser una de estas: ${DIBUJOS.join(", ")}.`);

const python = (...a) => {
  const r = spawnSync(process.env.PYTHON ?? "python3", a, { stdio: "inherit" });
  if (r.status) throw new Error(`falló ${a[0]}`);
};
const i = process.argv.indexOf("--mira");
const mira = i > 0 && process.argv[i + 1].split(",").map(Number);

/** Corta una frase en líneas parejas de hasta 52 letras, de preferencia donde se respira y sin dejar palabras sueltas. */
function enLineas(texto) {
  const palabras = texto.split(" ");
  const mejor = { [palabras.length]: { costo: 0, lineas: [] } };
  for (let i = palabras.length - 1; i >= 0; i--) {
    mejor[i] = { costo: Infinity, lineas: [] };
    for (let j = i + 1; j <= palabras.length; j++) {
      const linea = palabras.slice(i, j).join(" ");
      if (linea.length > 52 && j > i + 1) break;
      const costo = mejor[j].costo + ((linea.length - 32) / 9) ** 2 + (j === palabras.length || /[,;:.]$/.test(linea) ? 0 : 3);
      if (costo < mejor[i].costo) mejor[i] = { costo, lineas: [linea, ...mejor[j].lineas] };
    }
  }
  return mejor[0].lineas;
}

/** Los subtítulos en otro idioma: cada frase dura lo mismo que en español, y si es larga va por partes. */
function traducidos(idioma, frases) {
  const precio = Object.fromEntries(JSON.parse(readFileSync(join(RAIZ, "data/catalogo.json"), "utf8")).servicios.flatMap((s) => s.opciones.map((o) => [o.id, o.precio])));
  const enCifras = { en: (n) => `$${n.toLocaleString("en-GB")}`, pt: (n) => `$\u00a0${n.toLocaleString("pt-BR")}` }[idioma];
  return escenas.flatMap((e, i) => {
    if (e[idioma].length !== frases[i].length) throw new Error(`«${e.capitulo}»: en «${idioma}» tiene que haber una línea por frase (${frases[i].length}).`);
    return e[idioma].flatMap((frase, j) => {
      const lineas = enLineas(frase.replace(/\{([\w-]+)\}/g, (_, id) => enCifras(precio[id])));
      const { desde, hasta } = frases[i][j];
      const letras = lineas.join("").length;
      let van = 0;
      return lineas.map((texto) => {
        const a = desde + ((hasta - desde) * van) / letras;
        van += texto.length;
        return { desde: a, hasta: desde + ((hasta - desde) * van) / letras, texto };
      });
    });
  });
}

mkdirSync(TALLER, { recursive: true });
if (!mira || !existsSync(join(TALLER, "tiempos.json"))) python(join(RAIZ, "scripts/video/voz.py"), GUION, TALLER);
const carpeta = mkdtempSync(join(tmpdir(), `${cual}-`));
const deBucles = bucles(carpeta);
const d = await dibujante("/scripts/video/relato.html", (ruta) => (ruta === "/tiempos.json" ? join(TALLER, "tiempos.json") : deBucles(ruta)));

const media = join(RAIZ, "public/media");
if (mira) {
  if (process.argv.includes("--cartel")) await d.imagen(() => window.pintarCartel(), join(TALLER, "cartel.png"));
  await d.cuadros(mira, carpeta);
  hoja(carpeta, mira.length, process.env.SALIDA ?? join(TALLER, "hoja.png"));
} else {
  await d.cuadros(Array.from({ length: d.total }, (_, n) => n), carpeta);
  const cartel = join(carpeta, "cartel.png");
  await d.imagen(() => window.pintarCartel(), cartel);
  ffmpeg("-i", cartel, "-vf", "scale=720:-1:flags=lanczos", "-c:v", "libwebp", "-quality", "88", join(media, `${cual}.webp`));
  const sonido = join(TALLER, "sonido.wav");
  const { textos, frases, golpes, ...capitulos } = d.datos;
  writeFileSync(join(TALLER, "golpes.json"), JSON.stringify(golpes));
  python(join(RAIZ, "scripts/video/musica-relato.py"), TALLER, sonido);
  // En un teléfono, 720 de ancho se ve igual y pesa la mitad.
  const claves = capitulos.capitulos.map((c) => c.desde);
  montar(carpeta, sonido, join(media, `${cual}.mp4`), { calidad: 26, claves, ancho: 720 });
  if (process.env.COPIA) montar(carpeta, sonido, process.env.COPIA, { calidad: 20, claves });
  const hora = (s) => new Date(Math.max(0, s) * 1000).toISOString().slice(11, 23);
  const subtitulos = (archivo, lineas) => writeFileSync(join(media, archivo), `WEBVTT\n\n${lineas.map((t) => `${hora(t.desde)} --> ${hora(t.hasta)}\n${t.texto}`).join("\n\n")}\n`);
  subtitulos(`${cual}.vtt`, textos);
  for (const l of ["en", "pt"]) if (escenas[0][l]) subtitulos(`${cual}-${l}.vtt`, traducidos(l, frases));
  writeFileSync(join(RAIZ, `data/video-${cual}.json`), `${JSON.stringify(capitulos, null, 2)}\n`);
}
await d.cerrar();
rmSync(carpeta, { recursive: true });
