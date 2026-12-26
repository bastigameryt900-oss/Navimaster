import { HACIA_LUZ, LUCES, type Invitados, type M4, type Momento } from "@/lib/escena/anillo";

/**
 * Los juguetes 3D que acompañan al anillo: el robot, las piezas de cada servicio y el teléfono.
 * Las formas vienen de Blender (scripts/3d/mallas.py) y aquí se iluminan igual que el anillo.
 */
export type NombreJuguete = "bots" | "web" | "apps" | "reels" | "video" | "medida" | "telefono";
type Sitio3 = [number, number, number];
type Ficha = { desdeV: number; desdeI: number; vertices: number; indices: number; talla: number; partes: Record<string, Sitio3> };
export type Cofre = { vertices: ArrayBuffer; indices: Uint16Array; fichas: Record<NombreJuguete, Ficha> };

/** Cómo está un juguete en un instante. */
export type Pose = {
  cual: NombreJuguete;
  sitio: Sitio3;
  /** Giros en radianes: cabeceo, giro sobre sí mismo y ladeo. */
  giro: Sitio3;
  escala: number;
  /** Cuánto se estira a lo alto (1 es lo normal); a lo ancho compensa. */
  estira?: number;
  /** Lo que hacen sus partes: se mueven desde su pivote, giran sobre la vista y crecen. */
  partes?: Record<string, { mueve?: Sitio3; gira?: number; crece?: number }>;
  /** Hacia dónde mira el robot (-1..1), cuánto abre los ojos, cuánto se alegra y cuánto está pensando. */
  ojos?: { x: number; y: number; abre: number; alegre: number; piensa: number };
  /** Qué pantalla de la app se ve: con decimales, a medio pasar. */
  pagina?: number;
};

const VERTICES = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aSitio;
layout(location = 1) in vec2 aTipo;
layout(location = 2) in vec4 aNormal;
layout(location = 3) in vec4 aColor;
uniform mat4 uVista, uLuz;
uniform mat4 uPartes[5];
uniform float uTalla;
out vec3 vSitio, vLocal, vNormal, vPlana, vColor, vSombra;
out float vHueco;
flat out int vMaterial;
void main() {
  vec3 q = aSitio * uTalla;
  mat4 m = uPartes[int(aTipo.x + .5)];
  vec4 p = m * vec4(q, 1);
  vec3 n = normalize(mat3(m) * aNormal.xyz);
  vSitio = p.xyz;
  vLocal = q;
  vPlana = aNormal.xyz;
  vNormal = n;
  vColor = aColor.rgb;
  vHueco = aNormal.w * .5 + .5;
  vMaterial = int(aTipo.y + .5);
  vSombra = (uLuz * vec4(p.xyz + n * .02, 1)).xyz * .5 + .5;
  gl_Position = uVista * p;
}`;

const FRAGMENTOS = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
precision highp sampler2DArray;
#define PI 3.14159265
uniform float uDia, uGiro, uTiempo, uPagina, uAnillo;
uniform vec4 uOjos; // mira x, mira y, abre, alegre
uniform float uPiensa;
uniform sampler2D uPantalla;
in vec3 vSitio, vLocal, vNormal, vPlana, vColor;
in float vHueco;
flat in int vMaterial;
${LUCES}
float caja(vec2 q, vec2 t, float r) {
  vec2 d = abs(q) - (t - r);
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r;
}
/** Un ojo: de cápsula a media luna contenta; cerrado, una raya. */
float ojo(vec2 q) {
  float alto = mix(.03, .235, uOjos.z);
  float normal = caja(q, vec2(.185, alto), min(.17, alto));
  float luna = max(length(q + vec2(0, .14)) - .3, -(q.y + .1));
  return mix(normal, luna, uOjos.w);
}
float cara(vec2 q) {
  q -= uOjos.xy * vec2(.3, .16);
  float dos = min(ojo(q - vec2(.47, 0)), ojo(q + vec2(.47, 0)));
  float tres = 1.;
  for (int i = -1; i < 2; i++) tres = min(tres, length(q - vec2(float(i) * .4, .12 * sin(uTiempo * 7. - float(i) * .9))) - .13);
  return mix(dos, tres, uPiensa);
}
void main() {
  vec3 n = normalize(vNormal), v = normalize(uOjo - vSitio);
  float luz = sombra() * smoothstep(-.05, .25, dot(n, uHaciaLuz));
  float directa = max(dot(n, uHaciaLuz), 0.) * luz;
  vec3 r = reflect(-v, n);
  float borde = pow(1. - max(dot(n, v), 0.), 5.);
  float brillo = pow(max(dot(n, normalize(uHaciaLuz + v)), 0.), 70.) * luz;
  float hueco = mix(.42, 1., vHueco);
  vec3 base = pow(vColor, vec3(2.2));
  // El anillo le tiñe los bajos: de día apenas, de noche es su luz.
  vec3 llega = rueda(normalize(vSitio.xz + n.xz * .6 + 1e-4), 2.) * max(.55 - .55 * n.y, 0.) * exp(-max(vSitio.y, 0.) * .9) * uAnillo;
  vec3 dias = base * ((.7 + .12 * n.y) * hueco + directa * .42) + base * llega * .3;
  dias += max(entorno(r, 1.) - .6, 0.) * mix(.03, .42, borde) * hueco + brillo * .35;
  vec3 noches = base * ((.46 + .16 * n.y) * hueco + directa * .36) * vec3(.86, .92, 1.12) + base * llega * 1.3 + llega * .06;
  noches += entorno(r, 0.) * mix(.05, .5, borde) * hueco + brillo * vec3(.25, .3, .45);
  vec3 c = mix(noches, dias, uDia);
  if (vMaterial == 1) c = base * (1.02 + .1 * n.y);
  if (vMaterial == 2) {
    c = vec3(.004, .006, .045) * (1. + directa) + max(entorno(r, uDia) - .55 * uDia, 0.) * mix(.03, .34, borde) + brillo * .4;
    if (vPlana.z > .93) {
      float d = cara(vLocal.xy);
      float filo = max(fwidth(d), .001);
      vec3 sol = vec3(1., .58, .013);
      c = mix(c + sol * .16 * exp(-max(d, 0.) * 9.), sol * 1.05, smoothstep(filo, -filo, d));
    }
  }
  c = aPantalla(c);
  if (vMaterial == 3) {
    vec2 uv = vLocal.xy / vec2(2.46, ${((2.46 * 2110) / 975).toFixed(4)}) + .5;
    float x = clamp(uv.x + uPagina, 0., 4.);
    c = texture(uPantalla, vec2(x / 4., 1. - uv.y)).rgb;
    // Al pasar de una pantalla a otra queda una rendija oscura.
    c *= mix(1., .25, smoothstep(.02, .0, abs(fract(x + .5) - .5)) * smoothstep(.0, .05, abs(fract(uPagina + .5) - .5)));
    c += (borde * .25 + brillo * .3) * vec3(1);
  }
  sale = vec4(c, 1);
}`;

const NADA = `#version 300 es
precision mediump float;
void main() {}`;

/** Lo decide web/construir.mjs. */
declare const VISTA_PREVIA: boolean;
let cofre: Promise<Cofre> | undefined;

/** Baja las formas una sola vez. Falla si el navegador no sabe descomprimir: ahí quedan las imágenes. */
export const abrirCofre = (carpeta: string) =>
  (cofre ??= Promise.all([
    fetch(`${carpeta}juguetes.json`).then((r) => r.json() as Promise<{ bytesV: number; juguetes: Cofre["fichas"] }>),
    fetch(`${carpeta}juguetes.${VISTA_PREVIA ? "txt" : "bin.gz"}`).then(async (r) => {
      const crudo = VISTA_PREVIA ? Uint8Array.from(atob(await r.text()), (c) => c.charCodeAt(0)).buffer : await r.arrayBuffer();
      // Algunos servidores ya lo entregan descomprimido.
      if (new Uint8Array(crudo, 0, 2)[0] !== 0x1f) return crudo;
      return new Response(new Blob([crudo]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    }),
  ]).then(([f, b]) => ({ vertices: b.slice(0, f.bytesV), indices: new Uint16Array(b.slice(f.bytesV)), fichas: f.juguetes })));

/** Una matriz por columnas: mueve, gira (ladeo, cabeceo y giro) y escala. */
function matriz([x, y, z]: Sitio3, [rx, ry, rz]: Sitio3, sx: number, sy = sx): M4 {
  const [cx, zx, cy, zy, cz, zz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  return new Float32Array([
    (cy * cz + zy * zx * zz) * sx, cx * zz * sx, (-zy * cz + cy * zx * zz) * sx, 0,
    (-cy * zz + zy * zx * cz) * sy, cx * cz * sy, (zy * zz + cy * zx * cz) * sy, 0,
    zy * cx * sx, -zx * sx, cy * cx * sx, 0,
    x, y, z, 1,
  ]);
}
const pasar = (m: M4, [x, y, z]: Sitio3): Sitio3 => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];

/** Dónde se ve un punto de la escena, en píxeles CSS del lienzo, y cuán cerca está. */
export function enPantalla(vista: M4, [x, y, z]: Sitio3, lienzo: HTMLElement) {
  const w = vista[3] * x + vista[7] * y + vista[11] * z + vista[15];
  return {
    x: (((vista[0] * x + vista[4] * y + vista[8] * z + vista[12]) / w) * 0.5 + 0.5) * lienzo.clientWidth,
    y: (0.5 - ((vista[1] * x + vista[5] * y + vista[9] * z + vista[13]) / w) * 0.5) * lienzo.clientHeight,
    lejos: w,
  };
}

/**
 * Prepara los juguetes para la escena del anillo. `poses` dice, en cada cuadro, cuáles hay y cómo están.
 */
export function prepararJuguetes(poses: () => Pose[], reloj: () => number) {
  type Listo = { formas: Record<string, WebGLVertexArrayObject>; vista: Prog; sombra: Prog; pantalla: WebGLTexture; f: Cofre["fichas"] };
  type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null };
  let listo: Listo | undefined;
  let gls: WebGL2RenderingContext | undefined;
  let datos: Cofre | undefined;
  let imagen: TexImageSource | undefined;

  const programa = (gl: WebGL2RenderingContext, v: string, f: string): Prog => {
    const p = gl.createProgram()!;
    for (const [tipo, codigo] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, codigo);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(String(gl.getProgramInfoLog(p)) + gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s)).join("\n"));
    const u: Record<string, WebGLUniformLocation | null> = {};
    return { p, u: (n) => (u[n] ??= gl.getUniformLocation(p, n)) };
  };

  const montar = (gl: WebGL2RenderingContext, c: Cofre): Listo => {
    const [vertices, indices] = [gl.createBuffer(), gl.createBuffer()];
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, c.vertices, gl.STATIC_DRAW);
    const formas: Listo["formas"] = {};
    for (const [nombre, f] of Object.entries(c.fichas)) {
      const forma = gl.createVertexArray()!;
      gl.bindVertexArray(forma);
      gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
      const base = f.desdeV * 16;
      gl.vertexAttribPointer(0, 3, gl.SHORT, true, 16, base);
      gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, false, 16, base + 6);
      gl.vertexAttribPointer(2, 4, gl.BYTE, true, 16, base + 8);
      gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 16, base + 12);
      for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
      formas[nombre] = forma;
    }
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, c.indices, gl.STATIC_DRAW);
    const pantalla = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, pantalla);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([42, 70, 240, 255]));
    gl.activeTexture(gl.TEXTURE0); // La escena da por hecho que la unidad activa es la primera.
    return { formas, vista: programa(gl, VERTICES, FRAGMENTOS), sombra: programa(gl, VERTICES, NADA), pantalla, f: c.fichas };
  };

  const invitados: Invitados = ({ gl, matriz: vista, desdeLuz, ojo, momento, enSombra }) => {
    if (!datos) return;
    if (gls !== gl) {
      gls = gl;
      listo = montar(gl, datos);
    }
    const l = listo!;
    if (imagen) {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, l.pantalla);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const fino = gl.getExtension("EXT_texture_filter_anisotropic");
      if (fino) gl.texParameterf(gl.TEXTURE_2D, fino.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      imagen = undefined;
      gl.activeTexture(gl.TEXTURE0);
    }
    const p = enSombra ? l.sombra : l.vista;
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(p.u("uVista"), false, vista);
    gl.uniformMatrix4fv(p.u("uLuz"), false, desdeLuz);
    if (!enSombra) {
      gl.uniform1f(p.u("uDia"), momento.dia);
      gl.uniform1f(p.u("uGiro"), momento.giro);
      gl.uniform1f(p.u("uAnillo"), brillaElAnillo(momento));
      gl.uniform1f(p.u("uTiempo"), reloj());
      gl.uniform3fv(p.u("uOjo"), ojo);
      gl.uniform3fv(p.u("uHaciaLuz"), HACIA_LUZ);
      gl.uniform1i(p.u("uSombra"), 0);
      gl.uniform1i(p.u("uRueda"), 1);
      gl.uniform1i(p.u("uPantalla"), 2);
    }
    for (const pose of poses()) {
      if (pose.escala < 0.005) continue;
      const f = l.f[pose.cual];
      const estira = pose.estira ?? 1;
      const ancho = pose.escala / Math.sqrt(estira);
      const cuerpo = matriz(pose.sitio, pose.giro, ancho, pose.escala * estira);
      const todas = new Float32Array(16 * 5);
      Object.entries(f.partes).forEach(([nombre, pivote], i) => {
        const que = pose.partes?.[nombre];
        const [mx, my, mz] = que?.mueve ?? [0, 0, 0];
        const crece = que?.crece ?? 1;
        const m = matriz([0, 0, 0], [pose.giro[0], pose.giro[1], pose.giro[2] + (que?.gira ?? 0)], ancho * crece, pose.escala * estira * crece);
        m.set(pasar(cuerpo, [pivote[0] + mx, pivote[1] + my, pivote[2] + mz]), 12);
        todas.set(m, i * 16);
      });
      gl.uniformMatrix4fv(p.u("uPartes"), false, todas);
      gl.uniform1f(p.u("uTalla"), f.talla);
      if (!enSombra) {
        const o = pose.ojos ?? { x: 0, y: 0, abre: 1, alegre: 0, piensa: 0 };
        gl.uniform4f(p.u("uOjos"), o.x, o.y, o.abre, o.alegre);
        gl.uniform1f(p.u("uPiensa"), o.piensa);
        gl.uniform1f(p.u("uPagina"), pose.pagina ?? 0);
      }
      gl.bindVertexArray(l.formas[pose.cual]);
      gl.drawElements(gl.TRIANGLES, f.indices, gl.UNSIGNED_SHORT, f.desdeI * 2);
    }
  };
  return {
    invitados,
    /** Desde aquí aparecen: antes solo está el anillo. */
    llenar: (c: Cofre) => void (datos = c),
    /** La imagen con las cuatro pantallas de la app, una al lado de la otra. */
    encender: (i: TexImageSource) => void (imagen = i),
  };
}

/** Cuánto anillo hay desplegado: si no ha salido, no ilumina. */
const brillaElAnillo = (m: Momento) => {
  let s = 0;
  for (let i = 3; i < m.gajos.length; i += 4) s += Math.min(1, m.gajos[i]);
  return s / (m.gajos.length / 4);
};
