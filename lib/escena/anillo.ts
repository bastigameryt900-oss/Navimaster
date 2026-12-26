import { COLORES, GAJOS, NOCHE, lineal } from "../paleta";
import { N, PIEZA_A, POR_VERTICE, RADIOS, RADIO_BOLA, figuras } from "./figuras";

/** Un instante de la escena. Todo lo que se mueve entra por aquí: el dibujo no guarda nada. */
export type Momento = {
  /** Cuánto ha girado el anillo, en radianes. */
  giro: number;
  /** Por gajo: cuánto sube, cuánto se separa del centro, cuánto se inclina y su tamaño (0..1). */
  gajos: Float32Array;
  /** Cuánto ha salido la A (0..1, se pasa un poco al rebotar) y a qué altura está la bola. */
  a: number;
  bola: number;
  /** 0 noche, 1 día. */
  dia: number;
  /** Altura de la cámara en radianes (0 a ras de suelo, π/2 desde arriba) y cuánto se asoma a los lados. */
  altura: number;
  lado?: number;
};

/** Otras piezas que comparten la escena: se dibujan una vez para la sombra y otra a la vista. */
export type Invitados = (p: { gl: WebGL2RenderingContext; matriz: Float32Array; desdeLuz: Float32Array; ojo: [number, number, number]; momento: Momento; enSombra: boolean }) => void;

/** Dónde cae el anillo dentro del lienzo, en píxeles CSS: su centro y cuánto mide de punta a punta. */
export type Encaje = { x: number; y: number; ancho: number };

export const gajosQuietos = () => {
  const g = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) g[i * 4 + 3] = 1;
  return g;
};

const COMUN = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
precision highp sampler2DArray;
#define N ${N}
#define PI 3.14159265
uniform float uDia, uGiro, uA, uBola;
uniform vec4 uGajo[N];
`;

const COLOCAR = `${COMUN}
layout(location = 0) in vec3 aSitio;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
layout(location = 3) in vec3 aPieza;
uniform mat4 uVista, uLuz;
out vec3 vSitio, vNormal, vColor;
out vec2 vTipo;
out vec3 vSombra;
void main() {
  vec3 p = aSitio, n = aNormal;
  vColor = aColor;
  vTipo = vec2(0);
  int pieza = int(aPieza.z + .5);
  if (pieza < N * 2) {
    int i = pieza % N;
    float fuera = pieza < N ? 0. : 1.;
    vec4 g = uGajo[i];
    // La grada de fuera va más alta y más inclinada, como en un estadio.
    float t = -(mix(.2, .46, fuera) + g.z * mix(.7, 1., fuera));
    float s = max(g.w, .001);
    vec2 q = vec2(p.z - aPieza.y, p.y) * s;
    float co = cos(t), si = sin(t);
    q = vec2(q.x * co + q.y * si, -q.x * si + q.y * co);
    n.zy = vec2(n.z * co + n.y * si, -n.z * si + n.y * co);
    p = vec3(p.x * s, q.y + g.x * mix(.72, 1., fuera) + fuera * .12, q.x + aPieza.y * mix(.35, 1., s) + g.y);
    float a = aPieza.x + uGiro;
    mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a)); // El ángulo 0 mira a la cámara y crece hacia la derecha.
    p.xz = r * p.xz;
    n.xz = r * n.xz;
    vTipo = vec2(1, g.x);
  } else if (pieza == ${PIEZA_A}) {
    // Sale del suelo estirándose y se asienta.
    p.xy *= vec2(mix(.7, 1., clamp(uA, 0., 1.)), max(uA, .001));
    p.y -= (1. - clamp(uA, 0., 1.)) * .3;
    p *= step(.02, uA); // Hasta que asoma, no está: aplastada se vería desde arriba.
    vTipo = vec2(2, aPieza.x * 9.);
  } else {
    p.y += uBola;
    p.z += .02;
    vTipo = vec2(3, 0);
  }
  vSitio = p;
  vNormal = n;
  vec4 l = uLuz * vec4(p + n * .012, 1);
  vSombra = l.xyz * .5 + .5;
  gl_Position = uVista * vec4(p, 1);
}`;

/** Lo que comparten las piezas del anillo y los juguetes: el estudio que se refleja, la luz del anillo y la sombra. */
export const LUCES = `
in vec3 vSombra;
uniform sampler2DShadow uSombra;
uniform sampler2DArray uRueda;
uniform vec3 uOjo, uHaciaLuz;
out vec4 sale;

/** Un estudio: cúpula clara, suelo que rebota y dos cajas de luz. */
vec3 entorno(vec3 d, float dia) {
  vec3 dias = mix(vec3(.62, .64, .7), vec3(1.), smoothstep(-.25, .75, d.y));
  float caja = smoothstep(.62, .8, dot(d, normalize(vec3(-.62, .62, .48))));
  float tira = smoothstep(.09, .02, abs(d.x - .55)) * smoothstep(.1, .35, d.y);
  dias += caja * 2. + tira * 1.;
  vec3 noches = mix(vec3(.02, .03, .12), vec3(.1, .13, .42), smoothstep(-.3, 1., d.y)) + caja * vec3(.9, 1., 1.5) + tira * vec3(.35, .45, 1.1);
  return mix(noches, dias, dia);
}
/** El color del anillo mirando hacia ese lado, más borroso cuanto más \`b\`. */
vec3 rueda(vec2 d, float b) {
  return textureLod(uRueda, vec3((atan(d.x, d.y) - uGiro) / (2. * PI), .5, 0.), b).rgb;
}
float sombra() {
  if (vSombra.z > 1.) return 1.;
  float s = 0., giro = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283;
  for (int i = 0; i < 9; i++) {
    float r = sqrt((float(i) + .5) / 9.) * .0065, a = float(i) * 2.4 + giro;
    s += texture(uSombra, vec3(vSombra.xy + r * vec2(cos(a), sin(a)), vSombra.z - .0022));
  }
  return s / 9.;
}
vec3 aPantalla(vec3 c) {
  c = c / (1. + max(vec3(0), c - .8) * .55); // Solo doblega los brillos: los colores quedan enteros.
  return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c));
}
`;

const COLOREAR = `${COMUN}
in vec3 vSitio, vNormal, vColor;
in vec2 vTipo;
${LUCES}void main() {
  if (vTipo.x > 1.5 && vTipo.x < 2.5 && vTipo.y * vSitio.x < -.02) discard; // Cada pata, hasta la mitad de la punta (y un pelo más, para que no quede rendija).
  vec3 n = normalize(vNormal), v = normalize(uOjo - vSitio);
  float luz = sombra() * smoothstep(-.05, .25, dot(n, uHaciaLuz));
  float directa = max(dot(n, uHaciaLuz), 0.) * luz;
  vec3 r = reflect(-v, n);
  float borde = pow(1. - max(dot(n, v), 0.), 5.);
  vec3 h = normalize(uHaciaLuz + v);
  float brillo = pow(max(dot(n, h), 0.), 90.) * luz;
  // Más oscuro donde las piezas se juntan con el suelo.
  float hueco = smoothstep(-.08, .34, vSitio.y - .0) * .45 + .55;
  vec3 c;
  if (vTipo.x < 1.5) {
    vec3 dias = vColor * ((.5 + .22 * n.y) * hueco + directa * .5);
    // De noche cada gajo lleva su propia luz, más fuerte cuanto más sube.
    vec3 noches = vColor * (.36 + .5 * max(n.y, 0.) + directa * .3 + vTipo.y * 1.5) * mix(hueco, 1., .5);
    c = mix(noches, dias, uDia);
    c += max(entorno(r, uDia) - .5 * uDia, 0.) * mix(.035, .5, borde) * hueco;
    c += brillo * mix(.5, .7, uDia);
  } else if (vTipo.x < 2.5) {
    // La A: tinta de día, blanca de noche. Los colores del anillo le llegan desde abajo.
    vec3 llega = rueda(n.xz + vSitio.xz * .5, 2.) * (1. - .55 * n.y) * exp(-max(vSitio.y, 0.) * 1.05);
    vec3 dias = vec3(.006, .012, .085) * (.9 + directa * 1.5 + .4 * n.y) + llega * .045;
    dias += max(entorno(r, 1.) - .85, 0.) * mix(.04, .5, borde) + brillo * .3 + rueda(r.xz, 1.) * smoothstep(.35, -.3, r.y) * .09;
    vec3 noches = vec3(.86, .9, 1.) * (.34 + directa * .5 + .16 * n.y) + llega * 1.15 + entorno(r, 0.) * mix(.04, .4, borde);
    c = mix(noches, dias, uDia);
  } else {
    float borda = pow(1. - max(dot(n, v), 0.), 2.);
    vec3 sol = mix(vec3(1., .5, .02), vec3(1., .72, .06), n.y * .5 + .5);
    c = sol * mix(1.02 + .25 * n.y, .62 + .2 * n.y + directa * .52, uDia) + rueda(n.xz, 2.) * .12 * (1. - n.y) + borda * vec3(.3, .12, .02);
    c += entorno(r, uDia) * mix(.03, .3, borde) + brillo * .5;
  }
  sale = vec4(aPantalla(c), 1);
}`;

const SUELO = `${COMUN}
layout(location = 0) in vec3 aSitio;
uniform mat4 uVista, uLuz;
out vec3 vSitio, vSombra;
void main() {
  vSitio = aSitio;
  vSombra = (uLuz * vec4(aSitio, 1)).xyz * .5 + .5;
  gl_Position = uVista * vec4(aSitio, 1);
}`;

/** El suelo es la página: solo pinta la sombra (de día) y la luz que derraman los gajos (de noche). */
const COLOREAR_SUELO = `${COMUN}
in vec3 vSitio, vSombra;
uniform sampler2DShadow uSombra;
uniform sampler2DArray uRueda;
uniform float uAbre;
out vec4 sale;
void main() {
  float r = length(vSitio.xz);
  float s = 0., giro = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283;
  for (int i = 0; i < 16; i++) {
    float q = sqrt((float(i) + .5) / 16.) * .03, a = float(i) * 2.4 + giro;
    s += texture(uSombra, vec3(vSombra.xy + q * vec2(cos(a), sin(a)), min(vSombra.z, 1.) - .002));
  }
  s /= 16.;
  float lejos = smoothstep(3.4, 1.7, r);
  // Contacto: se oscurece bajo el anillo y junto a él.
  float d = max(max(${RADIOS.dentro.toFixed(2)} - r, r - ${RADIOS.fuera.toFixed(2)}), 0.);
  float oscuro = max((1. - s) * .3, exp(-d * 9.) * .26 * uAbre) * lejos * uDia;
  vec2 dir = vSitio.xz / max(r, .001);
  float lod = mix(1.3, 3., smoothstep(1.7, 2.7, r)) + smoothstep(.8, 0., r) * 3.;
  vec3 color = textureLod(uRueda, vec3((atan(dir.x, dir.y) - uGiro) / (2. * PI), .5, step(1.2, r)), lod).rgb;
  color = max(mix(vec3(dot(color, vec3(.3, .5, .2))), color, 1.35), 0.); // Al mezclarse, la luz no se vuelve gris.
  float derrame = (exp(-max(r - ${RADIOS.fuera.toFixed(2)}, 0.) * 3.) * 1.25 * step(1.2, r) + exp(-max(${RADIOS.dentro.toFixed(2)} - r, 0.) * 2.2) * step(r, 1.2)) * uAbre;
  vec3 brilla = color * derrame * smoothstep(3.6, 1.9, r);
  float grano = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  vec3 noche = pow(brilla * .7, vec3(1. / 2.2)) * (1. - uDia);
  float cubre = max(max(noche.r, noche.g), noche.b) * .42;
  // De día la sombra se tiñe apenas del color que tiene al lado.
  vec3 tinte = mix(vec3(.04, .06, .27), pow(max(color, 1e-4), vec3(1. / 2.2)), .5) * oscuro;
  sale = vec4(noche * .72 + tinte + grano, clamp(cubre + oscuro, 0., 1.));
}`;

const SOMBRA_VACIA = `#version 300 es
precision mediump float;
void main() {}`;

// ---------- Matrices (por columnas) ----------
export type M4 = Float32Array;
export const por = (a: M4, b: M4): M4 => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) for (let k = 0; k < 4; k++) o[c * 4 + f] += a[k * 4 + f] * b[c * 4 + k];
  return o;
};
type V3 = [number, number, number];
const resta = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const uno = (a: V3): V3 => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};
const punto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function mirar(ojo: V3, a: V3, arriba: V3): M4 {
  const z = uno(resta(ojo, a));
  const x = uno(cruz(arriba, z));
  const y = cruz(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, ojo), -punto(y, ojo), -punto(z, ojo), 1]);
}
const [CERCA, LEJOS] = [4, 16];

const MIRA: V3 = [0, 0.4, 0];
const DISTANCIA = 9;
/** Semiángulo de una cámara a la que le cabe justo el anillo de punta a punta. */
const ABERTURA = (RADIOS.fuera * 1.045) / DISTANCIA;
export const HACIA_LUZ = uno([-0.42, 1, 0.38]);

function camara(altura: number, lado: number) {
  const ojo: V3 = [
    Math.sin(lado) * Math.cos(altura) * DISTANCIA,
    MIRA[1] + Math.sin(altura) * DISTANCIA,
    Math.cos(lado) * Math.cos(altura) * DISTANCIA,
  ];
  // Desde arriba del todo, «arriba» es el fondo de la escena.
  return { ojo, m: mirar(ojo, MIRA, [-Math.sin(lado) * Math.sin(altura), Math.cos(altura), -Math.cos(lado) * Math.sin(altura)]) };
}

/** El ángulo del suelo que hay bajo un punto de la pantalla, medido desde el centro del anillo. */
export function apuntar(px: number, py: number, d: Encaje, altura: number) {
  const x = ((px - d.x) / (d.ancho / 2)) * ABERTURA;
  const y = ((d.y - py) / (d.ancho / 2)) * ABERTURA;
  // Rayo de la cámara hasta el suelo del anillo (a la altura a la que mira).
  const dir: V3 = [x, Math.cos(altura) * y - Math.sin(altura), -(Math.cos(altura) + Math.sin(altura) * y)];
  const t = (-Math.sin(altura) * DISTANCIA) / dir[1];
  const [sx, sz] = [dir[0] * t, Math.cos(altura) * DISTANCIA + dir[2] * t];
  return { angulo: Math.atan2(sx, sz), radio: Math.hypot(sx, sz) };
}

/**
 * Prepara el dibujo. Devuelve cómo pintar un instante, o nada si no hay WebGL 2.
 * La escena es transparente: debajo se ve la página, con su color de ahora.
 */
export function prepararAnillo(lienzo: HTMLCanvasElement, densidad: number | (() => number) = Math.min(devicePixelRatio || 1, 2), invitados?: Invitados) {
  const gl = lienzo.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return;
  const programa = (v: string, f: string) => {
    const p = gl.createProgram()!;
    for (const [tipo, codigo] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, codigo);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      if (!gl.isContextLost())
        console.error(gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s)));
      return;
    }
    const u: Record<string, WebGLUniformLocation | null> = {};
    return { p, u: (n: string) => (u[n] ??= gl.getUniformLocation(p, n)) };
  };
  const piezas = programa(COLOCAR, COLOREAR);
  const sombras = programa(COLOCAR, SOMBRA_VACIA);
  const suelo = programa(SUELO, COLOREAR_SUELO);
  if (!piezas || !sombras || !suelo) return;

  const f = figuras();
  const malla = gl.createVertexArray();
  gl.bindVertexArray(malla);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, f.vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, f.indices, gl.STATIC_DRAW);
  for (let i = 0; i < 4; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, POR_VERTICE * 4, i * 12);
  }
  const plano = gl.createVertexArray();
  gl.bindVertexArray(plano);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-4, 0, -4, 4, 0, -4, -4, 0, 4, 4, 0, 4]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  // Mapa de sombras: la escena vista desde la luz.
  const LADO = 1024;
  const mapa = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, mapa);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, LADO, LADO);
  for (const [k, v] of [
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  const marco = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, marco);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, mapa, 0);
  const TAM = invitados ? 3.3 : 2.6;
  const orto = new Float32Array([1 / TAM, 0, 0, 0, 0, 1 / TAM, 0, 0, 0, 0, -2 / 12, 0, 0, 0, -1, 1]);
  const desdeLuz = por(orto, mirar([HACIA_LUZ[0] * 6, HACIA_LUZ[1] * 6, HACIA_LUZ[2] * 6], [0, 0, 0], [0, 0, -1]));

  // El color de cada lado del anillo, por dentro y por fuera: su luz llega al suelo y a la A.
  const rueda = gl.createTexture();
  const ANCHO = 64;
  const colores = [0, 1].map((nivel) => GAJOS.map((g) => lineal(COLORES[g[nivel as 0 | 1]])));
  const pixeles = new Uint8Array(ANCHO * 4 * 2);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, rueda);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  gl.enable(gl.DEPTH_TEST);

  /** Pinta la escena. Devuelve la cámara con que la pintó, o nada si se perdió el contexto. */
  return function pintar(m: Momento, d: Encaje) {
    if (gl.isContextLost()) return;
    const escala = typeof densidad === "number" ? densidad : densidad();
    const ancho = Math.max(1, Math.round(lienzo.clientWidth * escala));
    const alto = Math.max(1, Math.round(lienzo.clientHeight * escala));
    if (lienzo.width !== ancho || lienzo.height !== alto) {
      lienzo.width = ancho;
      lienzo.height = alto;
    }
    // Una cámara cuadrada que ve justo el anillo, colocada donde diga el encaje.
    const { ojo, m: vista } = camara(m.altura, m.lado ?? 0);
    const [ex, ey] = [d.ancho / lienzo.clientWidth / ABERTURA, d.ancho / lienzo.clientHeight / ABERTURA];
    const [cx, cy] = [(d.x / lienzo.clientWidth) * 2 - 1, 1 - (d.y / lienzo.clientHeight) * 2];
    const lente = new Float32Array([ex, 0, 0, 0, 0, ey, 0, 0, -cx, -cy, -(LEJOS + CERCA) / (LEJOS - CERCA), -1, 0, 0, (-2 * LEJOS * CERCA) / (LEJOS - CERCA), 0]);
    const vp = por(lente, vista);

    let abre = 0;
    for (let i = 0; i < ANCHO; i++) {
      const q = (i / ANCHO) * N;
      const k = Math.floor(q + 0.5) % N;
      const fuerza = m.gajos[k * 4 + 3] * (0.72 + m.gajos[k * 4] * 1.6);
      for (let c = 0; c < 6; c++) pixeles[(i + (c < 3 ? 0 : ANCHO)) * 4 + (c % 3)] = Math.min(255, colores[c < 3 ? 0 : 1][k][c % 3] * fuerza * 255);
      abre += m.gajos[k * 4 + 3] / ANCHO;
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, rueda);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, ANCHO, 1, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixeles);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);

    const usar = (p: NonNullable<ReturnType<typeof programa>>, matriz: M4) => {
      gl.useProgram(p.p);
      gl.uniformMatrix4fv(p.u("uVista"), false, matriz);
      gl.uniformMatrix4fv(p.u("uLuz"), false, desdeLuz);
      gl.uniform4fv(p.u("uGajo"), m.gajos);
      gl.uniform1f(p.u("uGiro"), m.giro);
      gl.uniform1f(p.u("uA"), m.a);
      gl.uniform1f(p.u("uBola"), m.bola + RADIO_BOLA);
      gl.uniform1f(p.u("uDia"), m.dia);
      gl.uniform1f(p.u("uAbre"), abre);
      gl.uniform1i(p.u("uSombra"), 0);
      gl.uniform1i(p.u("uRueda"), 1);
      gl.uniform3fv(p.u("uOjo"), ojo);
      gl.uniform3fv(p.u("uHaciaLuz"), HACIA_LUZ);
    };

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, marco);
    gl.viewport(0, 0, LADO, LADO);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 3);
    usar(sombras, desdeLuz);
    gl.bindVertexArray(malla);
    gl.drawElements(gl.TRIANGLES, f.indices.length, gl.UNSIGNED_SHORT, 0);
    invitados?.({ gl, matriz: desdeLuz, desdeLuz, ojo, momento: m, enSombra: true });
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, ancho, alto);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, mapa);
    gl.bindVertexArray(malla);
    usar(piezas, vp);
    gl.drawElements(gl.TRIANGLES, f.indices.length, gl.UNSIGNED_SHORT, 0);
    invitados?.({ gl, matriz: vp, desdeLuz, ojo, momento: m, enSombra: false });
    // El suelo, al final y mezclado: es solo sombra y luz.
    usar(suelo, vp);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindVertexArray(plano);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    return vp;
  };
}

export { NOCHE };
