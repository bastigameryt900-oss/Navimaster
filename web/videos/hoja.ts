/** La hoja que se da vuelta entre una parte y otra: se enrolla en un cilindro que cruza en diagonal y deja ver la de abajo. */
const PLANO = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0., 1.); }`;
const DOBLEZ = `#version 300 es
precision highp float;
uniform sampler2D uHoja;
uniform vec2 uMide;
uniform vec2 uHacia;
uniform float uLinea;
uniform float uRadio;
out vec4 sale;
const float PI = 3.14159265;
bool dentro(vec2 q) { return q.x >= 0. && q.y >= 0. && q.x <= uMide.x && q.y <= uMide.y; }
/** El revés que cae sobre este punto, si cae: en qué parte de la hoja está y a qué altura del cilindro. */
bool reves(vec2 p, out vec2 q, out float giro) {
  float s = dot(p, uHacia) - uLinea;
  if (s > uRadio) return false;
  giro = s < 0. ? PI : PI - asin(s / uRadio);
  float u = s < 0. ? uLinea + PI * uRadio - s : uLinea + uRadio * giro;
  q = p + uHacia * (u - uLinea - s);
  return dentro(q);
}
bool frente(vec2 p, out vec2 q, out float giro) {
  float s = dot(p, uHacia) - uLinea;
  if (s > uRadio) return false;
  giro = s < 0. ? 0. : asin(s / uRadio);
  q = s < 0. ? p : p + uHacia * (uRadio * giro - s);
  return dentro(q);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uMide.y - gl_FragCoord.y);
  vec2 q; float g;
  bool atras = reves(p, q, g);
  if (atras) {
    float luz = 1. - .3 * pow(sin(g), 2.) * step(0., dot(p, uHacia) - uLinea) - .05;
    vec3 huella = texture(uHoja, q / uMide).rgb;
    float canto = min(min(q.x, q.y), min(uMide.x - q.x, uMide.y - q.y));
    vec3 c = mix(vec3(.975, .975, 1.), huella, .07) * luz;
    sale = vec4(mix(vec3(1.), c, smoothstep(0., 2.5, canto)), 1.);
    return;
  }
  bool delante = frente(p, q, g);
  // La sombra de la hoja levantada: lo que tapa a este punto visto desde la luz, arriba a la izquierda.
  float sombra = 0., suma = 0.;
  for (int i = 1; i <= 14; i++) {
    float k = float(i) / 14.;
    float peso = 1. - k * .75;
    for (int j = -1; j <= 1; j++) {
      vec2 o = p - vec2(26., 34.) * k + vec2(float(j) * 11., -float(j) * 8.) * k;
      vec2 r; float h;
      bool tapa = reves(o, r, h) || (!delante && frente(o, r, h));
      sombra += tapa ? peso : 0.;
      suma += peso;
    }
  }
  sombra = pow(sombra / suma, 1.15);
  if (delante) {
    vec3 c = texture(uHoja, q / uMide).rgb * (1. - .5 * pow(sin(g), 2.));
    sale = vec4(mix(c, vec3(.043, .063, .275), sombra * .34), 1.);
  } else sale = vec4(vec3(.043, .063, .275) * sombra * .42, sombra * .42);
}`;

export function doblador(ancho: number, alto: number) {
  const lienzo = Object.assign(document.createElement("canvas"), { width: ancho, height: alto });
  const gl = lienzo.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false })!;
  const p = gl.createProgram()!;
  for (const [tipo, codigo] of [[gl.VERTEX_SHADER, PLANO], [gl.FRAGMENT_SHADER, DOBLEZ]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)!);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(p, n);
  gl.uniform2f(u("uMide"), ancho, alto);
  let puesta: TexImageSource | null = null;
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
  for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
  return {
    lienzo,
    /** Cuánto se ha dado vuelta `hoja`, de 0 a 1. */
    dobla(hoja: TexImageSource, k: number) {
      if (puesta !== hoja) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, (puesta = hoja));
      // Parte por la esquina de abajo a la derecha y termina casi derecha.
      const g = 0.62 - 0.4 * k;
      const [x, y] = [Math.cos(g), Math.sin(g)];
      const radio = ancho * (0.1 + 0.05 * Math.sin(k * Math.PI));
      const lejos = ancho * x + alto * y;
      gl.uniform2f(u("uHacia"), x, y);
      gl.uniform1f(u("uRadio"), radio);
      gl.uniform1f(u("uLinea"), lejos + (-radio * 1.3 - lejos) * k);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
