/**
 * Dibuja una página que sabe `pintar(n)`: la abre en varios navegadores a la vez y guarda los cuadros que se le pidan.
 * Necesita ffmpeg y Playwright con Chromium.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { cpus } from "node:os";
import { join } from "node:path";
import { RAIZ, servir } from "./servidor.mjs";

export function ffmpeg(...a) {
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...a], { stdio: "inherit" });
  if (r.status) throw new Error("ffmpeg falló");
}

/** En qué cuadro del bucle empieza cada video (ver scripts/3d/servicios.sh). */
export const INICIO = { bots: 58, web: 20, apps: 17, reels: 30, video: 73, medida: 58 };
/** De dónde sale cada cuadro de los bucles 3D: los originales, si se indican en CUADROS, o sacados de sus videos. */
export function bucles(trabajo) {
  let cuadros = process.env.CUADROS;
  if (!cuadros) {
    cuadros = join(trabajo, "bucles");
    for (const s of Object.keys(INICIO)) {
      mkdirSync(join(cuadros, s), { recursive: true });
      ffmpeg("-i", join(RAIZ, `public/media/${s}.mp4`), "-start_number", "0", join(cuadros, s, "%04d.png"));
    }
  }
  return (ruta) => {
    const [, bucle, n] = ruta.match(/^\/cuadros\/(\w+)\/(\d+)\.png$/) ?? [];
    if (!bucle) return;
    const i = process.env.CUADROS ? Number(n) : (Number(n) - INICIO[bucle] + 96) % 96;
    return join(cuadros, bucle, `${String(i).padStart(4, "0")}.png`);
  };
}

/** `talla` es cuántos píxeles lleva cada punto de la página: 2 para una lámina que se mira de cerca. */
export async function dibujante(pagina, desviar, { ancho = 1080, alto = 1920, talla = 1 } = {}) {
  const servidor = await servir(desviar);
  const { chromium } = createRequire(import.meta.url)("playwright");
  const navegador = await chromium.launch();
  const abrir = async () => {
    const p = await navegador.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: talla });
    // Si la página falla al abrir, se corta de inmediato.
    const falla = new Promise((_, corta) => p.on("pageerror", (e) => (console.error(e.stack), corta(e))));
    falla.catch(() => {});
    p.on("console", (m) => m.type() === "error" && console.error(m.text(), m.location().url));
    await p.goto(`${servidor.url}${pagina}`);
    await Promise.race([p.waitForFunction("window.listo", null, { timeout: 60000 }), falla]);
    return p;
  };
  const obreros = Number(process.env.OBREROS) || Math.max(1, Math.min(3, cpus().length - 1));
  const paginas = await Promise.all(Array.from({ length: obreros }, abrir));
  const [primera] = paginas;
  const guardar = (p, archivo) => p.screenshot({ path: archivo, ...(archivo.endsWith("png") ? { type: "png", omitBackground: true } : { type: "jpeg", quality: 100 }) });
  return {
    total: await primera.evaluate(() => window.TOTAL),
    datos: await primera.evaluate(() => window.datos),
    /** Guarda los cuadros de la lista como 0000.jpg, 0001.jpg… Cada página toma un tramo corto, y al terminar, otro. En png salen sin fondo, si la página no lo pinta. */
    async cuadros(lista, carpeta, tipo = "jpg") {
      const t0 = Date.now();
      const TRAMO = 20;
      let sigue = 0;
      await Promise.all(paginas.map(async (p) => {
        while (sigue < lista.length) {
          const desde = sigue;
          sigue += TRAMO;
          for (let i = desde; i < Math.min(lista.length, desde + TRAMO); i++) {
            await p.evaluate((x) => window.pintar(x), lista[i]);
            await guardar(p, join(carpeta, `${String(i).padStart(4, "0")}.${tipo}`));
          }
        }
      }));
      console.log(`${lista.length} cuadros en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    },
    /** Una imagen suelta después de llamar a una función de la página. */
    async imagen(funcion, archivo) {
      await primera.evaluate(funcion);
      await guardar(primera, archivo);
    },
    async cerrar() {
      await navegador.close();
      servidor.cerrar();
    },
  };
}

/** Una hoja con varios cuadros, para revisar. */
export function hoja(carpeta, cuantos, salida) {
  const columnas = Math.min(Number(process.env.COLUMNAS) || 8, cuantos);
  ffmpeg("-framerate", "1", "-i", join(carpeta, "%04d.jpg"), "-vf", `scale=${process.env.ANCHO ?? 270}:-1,tile=${columnas}x${Math.ceil(cuantos / columnas)}:padding=6:color=gray`, "-frames:v", "1", salida);
}

/**
 * De una carpeta de cuadros y un sonido, el video final. `claves` son los segundos a los que se salta: ahí parte un cuadro completo.
 * El nivel 4.0 (con 4 cuadros de referencia) es el que reproducen también los teléfonos con años encima.
 */
export function montar(carpeta, sonido, salida, { calidad = 20, claves = [], ancho, audio = "160k", mas = [] } = {}) {
  ffmpeg("-framerate", "30", "-i", join(carpeta, "%04d.jpg"), ...(sonido ? ["-i", sonido] : []),
    "-vf", `scale=${ancho ? `${ancho}:-2:flags=lanczos:` : ""}in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p`, "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-tune", "animation", "-crf", String(calidad), "-g", "90",
    "-level:v", "4.0", "-refs", "4", "-maxrate", "16M", "-bufsize", "20M",
    ...(claves.length ? ["-force_key_frames", claves.join(",")] : []), ...mas,
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", ...(sonido ? ["-c:a", "aac", "-b:a", audio, "-shortest"] : []), "-movflags", "+faststart", salida);
}
