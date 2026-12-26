import { aplica, cruz, mirar, norma, plana, porM4, resta, suma, type M4, type V3 } from "./cuentas";
import { BYTES, TINTAS, tintasLineales, type Figura } from "./taller";

/**
 * Dibuja papel: cartulina mate con su grano, canto claro, la sombra blanda de una hoja sobre otra
 * y la luz que se cuela por detrás. Un solo dibujo por figura; cada pieza rígida lleva su matriz.
 */
export type Luz = { de: V3; sol: V3; cielo: V3; suelo: V3; noche: number };
export type Caja = { centro: V3; mide: V3 };
export type Cuadro = {
  vista: M4;
  ojo: V3;
  luz: Luz;
  /** Lo que ocupa la escena: hasta ahí llegan las sombras. */
  caja: Caja;
  /** Una hoja invisible que solo recibe sombras, para que caigan sobre lo que es HTML: cuatro puntas. */
  atrapa?: { puntas: V3[]; fuerza: number };
  /** Hasta dónde se ablanda una sombra lejana. Con 1 llega a media unidad. */
  blanda?: number;
};
type Subida = { vao: WebGLVertexArrayObject; vertices: number; piezas: number };
export type Pincel = {
  lienzo: HTMLCanvasElement;
  subir(f: Figura): Subida;
  soltar(s: Subida): void;
  estampar(imagen: TexImageSource, encima?: WebGLTexture | null): WebGLTexture;
  pinta(s: Subida, matrices: Float32Array, c: Cuadro, estampa?: WebGLTexture | null, borrar?: boolean): boolean;
  /** Ajusta los puntos del lienzo a su tamaño en la página. */
  medir(ancho: number, alto: number, fineza: number): void;
  calidad(n: number): void;
};

const FILA = 128;
const VERTICES = `#version 300 es
precision highp float;
layout(location=0) in vec3 aSitio;
layout(location=1) in vec2 aUv;
layout(location=2) in uvec4 aMarca;
layout(location=3) in uint aPieza;
uniform highp sampler2D uPiezas;
uniform mat4 uVista;
out vec3 vSitio;
out vec3 vHoja;
out vec2 vUv;
flat out uvec4 vMarca;
void main() {
  int p = int(aPieza);
  ivec2 t = ivec2((p % ${FILA}) * 3, p / ${FILA});
  vec4 s = vec4(aSitio, 1.);
  vSitio = vec3(dot(texelFetch(uPiezas, t, 0), s), dot(texelFetch(uPiezas, t + ivec2(1, 0), 0), s), dot(texelFetch(uPiezas, t + ivec2(2, 0), 0), s));
  vHoja = aSitio;
  vUv = aUv;
  vMarca = aMarca;
  gl_Position = uVista * vec4(vSitio, 1.);
}`;
const NADA = `#version 300 es
precision mediump float;
void main() {}`;
const PAPEL = (muestras: number) => `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vSitio;
in vec3 vHoja;
in vec2 vUv;
flat in uvec4 vMarca;
uniform vec3 uTintas[${TINTAS.length}];
uniform vec3 uOjo, uDe, uSolLuz, uCielo, uSuelo;
uniform mat4 uSol, uAire;
uniform vec4 uMide;
uniform float uNoche, uAtrapa, uBlanda;
uniform sampler2DShadow uSombraSol, uSombraAire;
uniform highp sampler2D uHondoSol;
uniform sampler2D uGrano, uEstampa;
out vec4 salida;

vec2 vuelta(int i, float n, float giro) {
  float a = float(i) * 2.39996 + giro;
  return vec2(cos(a), sin(a)) * sqrt((float(i) + .5) / n);
}
/** Cuanto más lejos está la hoja que tapa, más blanda es su sombra. */
float sol(vec3 p, float giro, float cae) {
  vec3 q = (uSol * vec4(p, 1.)).xyz * .5 + .5;
  if (any(greaterThan(abs(q - .5), vec3(.499)))) return 1.;
  float falta = .0006 + .0016 * cae;
  float suma = 0., n = 0.;
  for (int i = 0; i < 6; i++) {
    float d = texture(uHondoSol, q.xy + vuelta(i, 6., giro) * uMide.x * .42 * uBlanda).r;
    if (d < q.z - falta) { suma += d; n += 1.; }
  }
  if (n < .5) return 1.;
  float lejos = (q.z - suma / n) * uMide.y;
  float radio = clamp(lejos * .17, .018, .55 * uBlanda) * uMide.x;
  float s = 0.;
  for (int i = 0; i < ${muestras}; i++) s += texture(uSombraSol, vec3(q.xy + vuelta(i, ${muestras}., giro) * radio, q.z - falta));
  return s / ${muestras}.;
}
/** La luz que viene de todas partes no entra en los rincones. */
float aire(vec3 p, float giro) {
  vec3 q = (uAire * vec4(p, 1.)).xyz * .5 + .5;
  if (any(greaterThan(abs(q - .5), vec3(.499)))) return 1.;
  float s = 0.;
  for (int i = 0; i < ${muestras - 2}; i++) {
    vec2 o = vuelta(i, ${muestras - 2}., giro + 1.7);
    s += texture(uSombraAire, vec3(q.xy + o * uMide.z * .62, q.z - .0022 - .0022 * length(o)));
  }
  return s / ${muestras - 2}.;
}
vec3 aPantalla(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(max(c, vec3(.0001)), vec3(1. / 2.4)) - .055, step(.0031308, c));
}
void main() {
  vec3 mira = normalize(uOjo - vSitio);
  vec3 n = normalize(cross(dFdx(vSitio), dFdy(vSitio)));
  if (dot(n, mira) < 0.) n = -n;
  float giro = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832;
  float cara = dot(n, uDe);
  vec3 p = vSitio + n * .012;
  float s = sol(p, giro, 1. - abs(cara));
  if (uAtrapa > 0.) {
    float a = (1. - s) * uAtrapa * vUv.x;
    salida = vec4(vec3(.012, .016, .1) * a, a);
    return;
  }
  uint clase = vMarca.y;
  float azar = float(vMarca.z) / 255.;
  vec2 hoja = vHoja.xy + vHoja.z * vec2(.71, .37);
  vec3 grano = texture(uGrano, hoja * .33).rgb;
  vec3 base = uTintas[vMarca.x] * (float(vMarca.w) / 255.) * 2.;
  if (clase == 3u) { vec4 e = texture(uEstampa, vUv); base = e.rgb; }
  if (clase == 1u) base = mix(base, vec3(1.), .42);
  base *= .93 + .14 * grano.r;
  if (clase == 4u) { salida = vec4(aPantalla(base), 1.); return; }
  float claro = aire(p, giro);
  vec3 ambiente = mix(uSuelo, uCielo, n.y * .5 + .5) * (.34 + .66 * claro);
  vec3 c = base * (uSolLuz * max(cara, 0.) * s + ambiente);
  // La cartulina deja pasar algo de luz cuando el sol le da por detrás.
  c += base * base * uSolLuz * max(-cara, 0.) * .22;
  if (clase == 2u) {
    float prende = smoothstep(azar * .8, azar * .8 + .16, uNoche);
    c = mix(c, vec3(1., .72, .24) * (.86 + .3 * fract(azar * 7.3)), prende * step(azar, .82));
  }
  // De noche, el papel con una vela detrás.
  if (clase == 5u) c = mix(c, base * (.82 + .3 * max(cara, 0.)), uNoche * .92);
  salida = vec4(aPantalla(min(c, 1.)), 1.);
}`;

/** El grano del papel: manchas suaves y fibras cortas. */
function hacerGrano() {
  const L = 256;
  const l = Object.assign(document.createElement("canvas"), { width: L, height: L });
  const c = l.getContext("2d")!;
  c.fillStyle = "#808080";
  c.fillRect(0, 0, L, L);
  let s = 7;
  const azar = () => ((s = (s * 16807) % 2147483647), s / 2147483647);
  for (const [n, r, a] of [[90, 34, 0.05], [420, 10, 0.05]] as const)
    for (let i = 0; i < n; i++) {
      const [x, y, k] = [azar() * L, azar() * L, r * (0.6 + azar())];
      c.fillStyle = `rgba(${azar() < 0.5 ? "0,0,0" : "255,255,255"},${a})`;
      for (const dx of [-L, 0, L]) for (const dy of [-L, 0, L]) c.fillRect(x + dx - k / 2, y + dy - k / 2, k, k * (0.4 + (i % 5) / 5));
    }
  c.lineWidth = 0.8;
  for (let i = 0; i < 1500; i++) {
    const [x, y, a, k] = [azar() * L, azar() * L, azar() * 6.3, 3 + azar() * 7];
    c.strokeStyle = `rgba(${azar() < 0.5 ? "0,0,0" : "255,255,255"},${0.1 + azar() * 0.16})`;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a) * k, y + Math.sin(a) * k, x + Math.cos(a + 0.5) * k * 2, y + Math.sin(a + 0.5) * k * 2);
    c.stroke();
  }
  return l;
}

export function prepararPincel(lienzo: HTMLCanvasElement, sombras = 2048): Pincel | null {
  const gl = lienzo.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "default" });
  if (!gl) return null;
  const compilar = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    for (const [tipo, codigo] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, codigo);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return p;
  };
  const revisar = (p: WebGLProgram) => {
    if (gl.getProgramParameter(p, gl.LINK_STATUS)) return;
    throw new Error([gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s))].filter(Boolean).join("\n"));
  };
  const lugares = (p: WebGLProgram) => {
    const l: Record<string, WebGLUniformLocation> = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i)!.name.replace("[0]", "");
      l[n] = gl.getUniformLocation(p, n)!;
    }
    return l;
  };
  let [papel, sombra] = [compilar(VERTICES, PAPEL(12)), compilar(VERTICES, NADA)];
  revisar(papel);
  revisar(sombra);
  let u = lugares(papel);
  const us = lugares(sombra);

  const textura = (unidad: number, filtro: number, repite = gl.CLAMP_TO_EDGE as number) => {
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unidad);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repite);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repite);
    return t;
  };
  const fina = gl.getExtension("EXT_texture_filter_anisotropic");
  const afinar = () => fina && gl.texParameterf(gl.TEXTURE_2D, fina.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(fina.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number));

  // ---------- Mapas de sombra: el del sol, nítido; el del aire, más chico y muy blando ----------
  const mapa = (unidad: number, lado: number) => {
    const t = textura(unidad, gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, lado, lado);
    const f = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    return { t, f, lado };
  };
  const compara = gl.createSampler()!;
  gl.samplerParameteri(compara, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.samplerParameteri(compara, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.samplerParameteri(compara, f, gl.LINEAR);
  for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.samplerParameteri(compara, f, gl.CLAMP_TO_EDGE);
  const delSol = mapa(1, sombras);
  const delAire = mapa(2, sombras / 2);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const matrices = textura(0, gl.NEAREST);
  let filas = 0;
  textura(3, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, hacerGrano());
  gl.generateMipmap(gl.TEXTURE_2D);
  afinar();
  const lisa = textura(4, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));

  /** La hoja que recibe sombras, en su propio dibujo. */
  const deAtrapa = gl.createVertexArray()!;
  const puntasAtrapa = gl.createBuffer()!;
  gl.bindVertexArray(deAtrapa);
  gl.bindBuffer(gl.ARRAY_BUFFER, puntasAtrapa);
  gl.bufferData(gl.ARRAY_BUFFER, 6 * 5 * 4, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
  gl.bindVertexArray(null);

  /** Una cámara sin perspectiva que mira la escena entera desde donde viene la luz. */
  const desdeLaLuz = (de: V3, { centro, mide }: Caja) => {
    const vista = mirar(suma(centro, de), centro, Math.abs(de[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0]);
    let [x, y, z] = [0, 0, 0];
    for (const sx of [-0.5, 0.5])
      for (const sy of [-0.5, 0.5])
        for (const sz of [-0.5, 0.5]) {
          const d: V3 = [mide[0] * sx, mide[1] * sy, mide[2] * sz];
          x = Math.max(x, Math.abs(vista[0] * d[0] + vista[4] * d[1] + vista[8] * d[2]));
          y = Math.max(y, Math.abs(vista[1] * d[0] + vista[5] * d[1] + vista[9] * d[2]));
          z = Math.max(z, Math.abs(vista[2] * d[0] + vista[6] * d[1] + vista[10] * d[2]));
        }
    return { m: porM4(plana(x * 2, y * 2, -z, z), vista), ancho: Math.max(x, y) * 2, rango: z * 2 };
  };

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0, 0, 0, 0);

  return {
    lienzo,
    subir({ datos, vertices, piezas }) {
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
      for (const i of [0, 1, 2, 3]) gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, BYTES, 0);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, BYTES, 12);
      gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, BYTES, 20);
      gl.vertexAttribIPointer(3, 1, gl.UNSIGNED_INT, BYTES, 24);
      gl.bindVertexArray(null);
      return { vao, vertices, piezas };
    },
    soltar(s) {
      gl.deleteVertexArray(s.vao);
    },
    estampar(imagen, encima) {
      if (encima) gl.deleteTexture(encima);
      const t = textura(4, gl.LINEAR_MIPMAP_LINEAR);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      afinar();
      return t;
    },
    medir(ancho, alto, fineza) {
      const [w, h] = [Math.max(1, Math.round(ancho * fineza)), Math.max(1, Math.round(alto * fineza))];
      if (lienzo.width !== w || lienzo.height !== h) [lienzo.width, lienzo.height] = [w, h];
    },
    calidad(n) {
      gl.deleteProgram(papel);
      papel = compilar(VERTICES, PAPEL(n));
      revisar(papel);
      u = lugares(papel);
    },
    pinta(s, m, c, estampa = null, borrar = true) {
      if (gl.isContextLost()) return false;
      // Las matrices de las piezas.
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, matrices);
      const hacen = Math.ceil(s.piezas / FILA);
      if (hacen > filas) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, FILA * 3, (filas = hacen), 0, gl.RGBA, gl.FLOAT, null);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FILA * 3, hacen, gl.RGBA, gl.FLOAT, m);

      // Las dos sombras.
      const de = norma(c.luz.de);
      const [sol, aire] = [desdeLaLuz(de, c.caja), desdeLaLuz(norma([-de[0] * 0.2, 0.8, 0.75]), c.caja)];
      gl.useProgram(sombra);
      gl.uniform1i(us.uPiezas, 0);
      gl.bindVertexArray(s.vao);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      for (const unidad of [1, 2]) gl.bindSampler(unidad, null);
      for (const [d, l] of [[delSol, sol], [delAire, aire]] as const) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, d.f);
        gl.viewport(0, 0, d.lado, d.lado);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(us.uVista, false, l.m);
        gl.drawArrays(gl.TRIANGLES, 0, s.vertices);
      }

      // El papel.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, lienzo.width, lienzo.height);
      if (borrar) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(papel);
      const unir = (unidad: number, t: WebGLTexture, muestra: WebGLSampler | null) => {
        gl.activeTexture(gl.TEXTURE0 + unidad);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.bindSampler(unidad, muestra);
      };
      unir(1, delSol.t, compara);
      unir(2, delAire.t, compara);
      unir(5, delSol.t, null);
      unir(4, estampa ?? lisa, null);
      gl.uniform1i(u.uPiezas, 0);
      gl.uniform1i(u.uSombraSol, 1);
      gl.uniform1i(u.uSombraAire, 2);
      gl.uniform1i(u.uGrano, 3);
      gl.uniform1i(u.uEstampa, 4);
      gl.uniform1i(u.uHondoSol, 5);
      gl.uniform3fv(u.uTintas, tintasLineales());
      gl.uniform3fv(u.uOjo, c.ojo);
      gl.uniform3fv(u.uDe, de);
      gl.uniform3fv(u.uSolLuz, c.luz.sol);
      gl.uniform3fv(u.uCielo, c.luz.cielo);
      gl.uniform3fv(u.uSuelo, c.luz.suelo);
      gl.uniform1f(u.uNoche, c.luz.noche);
      gl.uniform1f(u.uBlanda, c.blanda ?? 1);
      gl.uniformMatrix4fv(u.uSol, false, sol.m);
      gl.uniformMatrix4fv(u.uAire, false, aire.m);
      gl.uniform4f(u.uMide, 1 / sol.ancho, sol.rango, 1 / aire.ancho, aire.rango);
      gl.uniformMatrix4fv(u.uVista, false, c.vista);
      if (c.atrapa) {
        const [a, b, d, e] = c.atrapa.puntas;
        gl.bindVertexArray(deAtrapa);
        gl.bindBuffer(gl.ARRAY_BUFFER, puntasAtrapa);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array([a, b, d, a, d, e].flatMap((p) => [...p, 1, 1])));
        gl.vertexAttribI4ui(2, 0, 0, 0, 0);
        gl.vertexAttribI4ui(3, 0, 0, 0, 0);
        // Esta hoja no se mueve: su matriz es la de no hacer nada.
        gl.uniform1f(u.uAtrapa, c.atrapa.fuerza);
        gl.depthMask(false);
        gl.activeTexture(gl.TEXTURE0);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 3, 1, gl.RGBA, gl.FLOAT, QUIETAS);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 3, 1, gl.RGBA, gl.FLOAT, m.subarray(0, 12));
        gl.depthMask(true);
      }
      gl.uniform1f(u.uAtrapa, 0);
      gl.bindVertexArray(s.vao);
      gl.drawArrays(gl.TRIANGLES, 0, s.vertices);
      gl.bindVertexArray(null);
      return true;
    },
  };
}
const QUIETAS = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
/** Guarda las matrices de todas las piezas en el orden en que se cortaron. */
export const matricesPara = (piezas: number) => new Float32Array(Math.ceil(piezas / FILA) * FILA * 12);
export { aplica, cruz, resta };
