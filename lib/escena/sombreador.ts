import puerta from "./puerta.json";

/**
 * Mezcla en directo las luces de la puerta, calculadas en 3D por scripts/3d/portada.py.
 * La lámina trae 16 casillas grises: el sol a 12 alturas, el ambiente de noche, el de
 * día, la silueta de la A y su profundidad. El sol en sí se dibuja aquí, con la misma
 * cámara, para que quede justo donde está su luz.
 */
const f = (x: number) => (Number.isInteger(x) ? `${x}.` : String(x));
const vec = (x: number[]) => `vec3(${x.map(f).join(",")})`;

export const VERTICES = `#version 300 es
in vec2 p;
void main(){ gl_Position = vec4(p, 0., 1.); }`;

export const FRAGMENTOS = `#version 300 es
precision highp float;
uniform sampler2D uLamina;
uniform vec4 uCaja;      // Dónde cae la escena dentro del lienzo: x, y (desde arriba), ancho, alto.
uniform vec2 uLienzo;
uniform float uZ, uDia, uLatido, uLados;
uniform int uLuz;        // La casilla de luz más cercana por debajo del sol…
uniform float uEntre;    // …y cuánto pesa la siguiente.
uniform vec3 uTinta, uCrema, uAlba, uSol;
out vec4 color;

const vec3 OJO = ${vec(puerta.ojo)}, FRENTE = ${vec(puerta.frente)}, DERECHA = ${vec(puerta.derecha)}, ARRIBA = ${vec(puerta.arriba)};
const float MEDIO = ${f(puerta.medioAncho)}, ASPECTO = ${f(puerta.alto / puerta.ancho)}, RADIO = ${f(puerta.radio)}, Y_SOL = ${f(puerta.ySol)}, HONDO = ${f(puerta.hondo)};

float casilla(int i, vec2 uv){
  vec2 borde = .5 / vec2(${f(puerta.ancho)}, ${f(puerta.alto)});
  vec2 q = clamp(uv, borde, 1. - borde);
  return texture(uLamina, (vec2(float(i % 4), float(i / 4)) + q) * .25).r;
}
vec3 aPantalla(vec3 c){
  c = clamp(c, 0., 1.);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
}
float ruido(vec2 q){ return fract(52.9829189 * fract(dot(q, vec2(.06711056, .00583715)))); }

void main(){
  vec2 px = vec2(gl_FragCoord.x, uLienzo.y - gl_FragCoord.y);
  vec2 uv = (px - uCaja.xy) / uCaja.zw;

  // El color de la página, con la misma mezcla que --fondo en globals.css.
  vec3 fondo = mix(uTinta, uCrema, uDia);
  fondo = mix(fondo, uAlba, uDia * (1. - uDia) * 2.2);

  vec3 d = normalize(FRENTE + (uv.x * 2. - 1.) * MEDIO * DERECHA + (1. - 2. * uv.y) * MEDIO * ASPECTO * ARRIBA);
  float suelo = smoothstep(0., .12, -d.z);

  float silueta = smoothstep(.25, .75, casilla(14, uv)) * step(0., uv.y);
  float noche = casilla(12, uv) * 1.25, dia = casilla(13, uv) * 1.25;

  // Luz del sol a esta altura, entre las dos casillas más cercanas.
  float a = casilla(uLuz, uv), b = casilla(uLuz + 1, uv);
  float q = mix(a * a, b * b, uEntre);
  float luz = 1. - pow(1. - min(q, .996), mix(2.5, .72, uDia) * (1. + .35 * uLatido));

  float ambiente = mix(1., mix(noche, dia, uDia), suelo);
  vec3 piso = fondo * ambiente;
  vec3 arco = mix(uTinta * noche * 1.7, vec3(.93, .92, 1.04) * dia * .062, uDia);
  vec3 c = mix(piso, arco, silueta);
  luz *= mix(1., mix(1., .16, uDia), silueta);
  c = mix(c, uSol, luz);

  // El sol.
  float r = RADIO * (1. + .05 * uLatido);
  vec3 o = OJO - vec3(0., Y_SOL, uZ);
  float bb = dot(o, d), h = bb * bb - dot(o, o) + r * r;
  float lejos = sqrt(max(0., dot(o, o) - bb * bb));
  float asoma = smoothstep(-.66, .05, uZ);
  c += uSol * exp(-pow(max(0., lejos - r) / .62, 1.25) * 2.) * asoma * mix(.17, .05, uDia) * (1. + uLatido) * (1. - .8 * silueta * uDia);
  float cubre = clamp(h / max(fwidth(h), 1e-5) + .5, 0., 1.);
  if (cubre > 0.) {
    vec3 p = OJO + (-bb - sqrt(max(h, 0.))) * d;
    vec3 nor = (p - vec3(0., Y_SOL, uZ)) / r;
    cubre *= smoothstep(-.004, .018, p.z);
    float yArco = (casilla(15, uv) - .5) * HONDO;
    cubre *= 1. - silueta * smoothstep(-.02, .02, p.y - yArco);
    float arriba = clamp(nor.z * .5 + .5, 0., 1.);
    vec3 s = uSol * mix(.84, 1.03, arriba) + vec3(.0, .05, .09) * pow(arriba, 3.) * (1. - smoothstep(.2, .9, length(nor.xz - vec2(-.18, .42))));
    c = mix(c, s, cubre);
  }

  // La escena se funde con la página: arriba, abajo y, si el lienzo es más ancho que ella, a los lados.
  float funde = 1. - smoothstep(.76, .99, uv.y);
  // Abajo, nunca por encima de los pies de la A (al 70 % de la escena).
  funde *= smoothstep(0., min(.24, (uLienzo.y - uCaja.y) / uCaja.w - .7) * uCaja.w, uLienzo.y - px.y);
  funde *= mix(1., smoothstep(0., .2, uv.x) * smoothstep(0., .2, 1. - uv.x), uLados);
  c = mix(fondo, c, funde * smoothstep(0., .06, uv.y));

  color = vec4(aPantalla(c) + (ruido(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

/**
 * Entre qué dos casillas de luz cae el sol a la altura `z`, y cuánto pesa la segunda.
 * Se resuelve aquí porque hay teléfonos cuyo WebGL falla con listas constantes en el sombreador.
 */
export function entreLuces(z: number) {
  const { alturas } = puerta;
  let i = 0;
  while (i < alturas.length - 2 && z >= alturas[i + 1]) i++;
  return { i, t: Math.min(1, Math.max(0, (z - alturas[i]) / (alturas[i + 1] - alturas[i]))) };
}

/** #rrggbb a RGB lineal. */
export function lineal(hex: string): [number, number, number] {
  const c = (i: number) => {
    const x = parseInt(hex.slice(i, i + 2), 16) / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return [c(1), c(3), c(5)];
}

/** Dónde se ve el centro del sol (0..1 dentro de la escena) y cuánto mide un metro ahí. */
export function proyectarSol(z: number) {
  const [ox, oy, oz] = puerta.ojo;
  const v = [0 - ox, puerta.ySol - oy, z - oz];
  const punto = (e: number[]) => v[0] * e[0] + v[1] * e[1] + v[2] * e[2];
  const fondo = punto(puerta.frente);
  const aspecto = puerta.alto / puerta.ancho;
  return {
    x: 0.5 + punto(puerta.derecha) / fondo / puerta.medioAncho / 2,
    y: 0.5 - punto(puerta.arriba) / fondo / puerta.medioAncho / aspecto / 2,
    /** Anchos de escena por metro, a la distancia del sol. */
    metro: 1 / (2 * puerta.medioAncho * fondo),
  };
}
export const ASPECTO_PUERTA = puerta.ancho / puerta.alto;
export const RADIO_SOL = puerta.radio;
