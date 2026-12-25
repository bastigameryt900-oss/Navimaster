import { marca } from "@/lib/marca";
import { FRAGMENTOS, VERTICES, entreLuces, lineal } from "./sombreador";

/** Dónde cae la escena dentro del lienzo, en píxeles CSS. Con `lados` a 1 se funde también a izquierda y derecha. */
export type Encaje = { x: number; y: number; w: number; h: number; lados: number };

/**
 * Prepara el programa que mezcla las luces. Devuelve cómo pintar un instante, o nada si no hay WebGL 2.
 * Pintar devuelve `false` si el lienzo quedó negro: hay tarjetas gráficas que fallan sin avisar.
 */
export function prepararLienzo(lienzo: HTMLCanvasElement, lamina: HTMLImageElement) {
  const gl = lienzo.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return;
  const programa = gl.createProgram();
  for (const [tipo, fuente] of [
    [gl.VERTEX_SHADER, VERTICES],
    [gl.FRAGMENT_SHADER, FRAGMENTOS],
  ] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fuente);
    gl.compileShader(s);
    gl.attachShader(programa, s);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return;
  gl.useProgram(programa);

  // Un solo triángulo que cubre todo el lienzo.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(programa, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, lamina);
  for (const filtro of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filtro, gl.LINEAR);
  for (const borde of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, borde, gl.CLAMP_TO_EDGE);

  const u = (nombre: string) => gl.getUniformLocation(programa, nombre);
  const [uZ, uLuz, uEntre, uDia, uLatido, uCaja, uLienzo, uLados] = ["uZ", "uLuz", "uEntre", "uDia", "uLatido", "uCaja", "uLienzo", "uLados"].map(u);
  gl.uniform3fv(u("uTinta"), lineal("#141319"));
  gl.uniform3fv(u("uCrema"), lineal(marca.crema));
  gl.uniform3fv(u("uAlba"), lineal("#ffb347"));
  gl.uniform3fv(u("uSol"), lineal(marca.sol));

  let comprobado = false;
  return (z: number, dia: number, latido: number, d: Encaje) => {
    const escala = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(lienzo.clientWidth * escala);
    const h = Math.round(lienzo.clientHeight * escala);
    if (lienzo.width !== w || lienzo.height !== h) {
      lienzo.width = w;
      lienzo.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uLienzo, w, h);
    }
    gl.uniform4f(uCaja, d.x * escala, d.y * escala, d.w * escala, d.h * escala);
    gl.uniform1f(uLados, d.lados);
    const { i, t } = entreLuces(z);
    gl.uniform1f(uZ, z);
    gl.uniform1i(uLuz, i);
    gl.uniform1f(uEntre, t);
    gl.uniform1f(uDia, dia);
    gl.uniform1f(uLatido, latido);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (comprobado) return true;
    comprobado = true;
    // En la esquina solo está el color de la página, que ni de noche es negro del todo.
    const esquina = new Uint8Array(4);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, esquina);
    return esquina[0] + esquina[1] + esquina[2] > 12;
  };
}
