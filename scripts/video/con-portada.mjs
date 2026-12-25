/**
 * Pone la portada al comienzo de un video: un segundo, hasta que el anillo de gajos la tapa y el video parte.
 * Así sale de miniatura también donde no se puede subir una imagen aparte. El video no se vuelve a comprimir.
 *
 *   PYTHON=…/bin/python node scripts/video/con-portada.mjs portada.png anuncio.mp4 anuncio-con-portada.mp4
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { dibujante, ffmpeg, montar } from "./cuadros.mjs";
import { RAIZ } from "./servidor.mjs";

const [imagen, video, salida] = process.argv.slice(2).map((ruta) => resolve(ruta));
if (!salida) throw new Error("Faltan rutas: portada.png anuncio.mp4 salida.mp4");
const trabajo = mkdtempSync(join(tmpdir(), "con-portada-"));
const en = (nombre) => join(trabajo, nombre);
try {
  const d = await dibujante("/scripts/video/portada.html?video", (ruta) => (ruta === "/portada.png" ? imagen : undefined));
  await d.cuadros(Array.from({ length: d.total }, (_, n) => n), trabajo);
  await d.cerrar();
  // Los mismos ajustes del anuncio, que por eso se pueden pegar; con más detalle, porque de aquí sale la miniatura.
  montar(trabajo, undefined, en("entrada.mp4"), { calidad: 19, mas: ["-x264-params", `zones=0,${d.total - 1},b=3`] });
  ffmpeg("-i", video, "-map", "0:v", "-c", "copy", en("video.mp4"));
  writeFileSync(en("lista.txt"), "file entrada.mp4\nfile video.mp4\n");

  const r = spawnSync(process.env.PYTHON ?? "python3", [join(RAIZ, "scripts/video/entrada.py"), en("entrada.wav")], { stdio: "inherit" });
  if (r.status) throw new Error("falló el sonido de la entrada");
  const espera = Math.round((d.total / 30) * 1000);
  ffmpeg("-f", "concat", "-i", en("lista.txt"), "-i", en("entrada.wav"), "-i", video,
    "-filter_complex", `[2:a]adelay=${espera}:all=1[a];[1:a][a]amix=2:duration=longest:normalize=0,alimiter=limit=0.89:level=disabled[s]`,
    "-map", "0:v", "-map", "[s]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", salida);
  console.log(salida);
} finally {
  rmSync(trabajo, { recursive: true, force: true });
}
