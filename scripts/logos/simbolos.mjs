import { A, BOLA, gajo, gajosDelLogo, TRAZO_GAJO } from "../../lib/logo.ts";

/**
 * Los símbolos, sobre un lienzo de 100. Cada uno recibe `c`, que da el color de cada pieza:
 * así el mismo dibujo sirve a todo color, para fondos oscuros y a una sola tinta.
 */
const n = (v) => +v.toFixed(2);
const poligono = (puntos) => `M${puntos.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z`;
/** Una pieza con las puntas redondas: el trazo, de su mismo color, le suma `redondo / 2` por cada lado. */
const pieza = (d, color, redondo = 4) => `<path d="${d}" fill="${color}" stroke="${color}" stroke-width="${redondo}" stroke-linejoin="round"/>`;
const bola = (x, y, r, color) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${color}"/>`;
const barra = (x, y, ancho, alto, color, r = Math.min(ancho, alto) / 2) => `<rect x="${n(x)}" y="${n(y)}" width="${n(ancho)}" height="${n(alto)}" rx="${n(r)}" fill="${color}"/>`;

/** El de la app: un anillo de gajos con la A y su bola. */
const anillo = (c) =>
  gajosDelLogo().map(({ color, d }) => pieza(d, c(color), TRAZO_GAJO)).join("") +
  `<path d="${A.d}" fill="none" stroke="${c("tinta")}" stroke-width="${A.trazo}" stroke-linecap="round" stroke-linejoin="round"/>` +
  bola(BOLA.x, BOLA.y, BOLA.r, c("amarillo"));

/** Una A de pisos: cada piso, un gajo; la bola es su travesaño. */
function grada(c) {
  const cortes = [5, 32, 54, 75, 96];
  const redondo = 4;
  const m = 1.4 + redondo / 2; // La mitad de la rendija, más lo que suma el trazo.
  const fuera = (y) => 7 + (y - 5) * 0.47;
  const dentro = (y) => fuera(y) - 27;
  const lado = (l, a, b, color) => pieza(poligono([[50 + l * (fuera(a) - m), a], [50 + l * (dentro(a) + m), a], [50 + l * (dentro(b) + m), b], [50 + l * (fuera(b) - m), b]]), c(color), redondo);
  const piso = (i) => [cortes[i] + m, cortes[i + 1] - m];
  const entero = (i, color) => {
    const [a, b] = piso(i);
    return pieza(poligono([[50 - fuera(a) + m, a], [50 + fuera(a) - m, a], [50 + fuera(b) - m, b], [50 - fuera(b) + m, b]]), c(color), redondo);
  };
  return entero(0, "rojo") + entero(1, "azul") + lado(-1, ...piso(2), "verde") + lado(1, ...piso(2), "naranja") + lado(-1, ...piso(3), "celeste") + lado(1, ...piso(3), "rojoHondo") + bola(50, 77, 9, c("amarillo"));
}

/** Aurora: el sol de gajos que sale del mar. */
function amanecer(c) {
  const rayos = ["azul", "celeste", "verde", "amarillo", "naranja", "rojo", "rojoHondo"];
  const paso = 180 / rayos.length;
  const [x, y] = [50, 62];
  return (
    rayos.map((r, i) => pieza(gajo(-90 + paso * (i + 0.5), paso / 2, 27, 48, 3.2, [x, y]), c(r))).join("") +
    `<path d="M${x - 18} ${y}a18 18 0 0 1 36 0z" fill="${c("amarillo")}" stroke="${c("amarillo")}" stroke-width="3" stroke-linejoin="round"/>` +
    [[92, "azul"], [62, "celeste"], [30, "azulHondo"]].map(([ancho, color], i) => barra(50 - ancho / 2, 68.5 + i * 9.6, ancho, 6.6, c(color))).join("")
  );
}

/** Una A cortada en franjas, como una cortina de luz movida por el viento. */
function cortina(c) {
  const colores = ["verde", "celeste", "azul", "rojo", "naranja"];
  const redondo = 4;
  const [ancho, aire] = [16.8, 2.6];
  const m = redondo / 2;
  const techo = (x) => 4 + Math.abs(x - 50) * 1.36;
  const suelo = (x) => Math.min(96, techo(x) + 48);
  return (
    colores
      .map((color, i) => {
        const x0 = 50 - ancho / 2 + (i - 2) * (ancho + aire) + m;
        const x1 = x0 + ancho - m * 2;
        const [a, b] = [techo, suelo];
        const medio = i === 2 ? [[50, a(50) + m]] : [];
        const abajo = i === 2 ? [[50, b(50) - m]] : [];
        return pieza(poligono([[x0, a(x0) + m], ...medio, [x1, a(x1) + m], [x1, b(x1) - m], ...abajo, [x0, b(x0) - m]]), c(color), redondo);
      })
      .join("") + bola(50, 82, 9.4, c("amarillo"))
  );
}

/** Dos cintas que se doblan en la punta y, entre ellas, un botón de reproducir. */
function play(c, unaTinta) {
  const redondo = 5;
  const cinta = (l, abre = 0) => poligono([[50 + l * 9.5 + l * abre, 9], [50 - l * 9.5 - l * abre * 1.1, 9], [50 + l * 18.5 - l * abre * 1.1, 91], [50 + l * 45.5 + l * abre, 91]]);
  const triangulo = pieza("M46 70.6V88.4L57.6 79.5Z", c("amarillo"), redondo);
  // El doblez: lo que comparten las dos cintas.
  const y = 9 + 82 * (9.5 / 28);
  const doblez = `M${n(50 - 9.5)} 9H${n(50 + 9.5)}L50 ${n(y)}Z`;
  if (unaTinta)
    return `<mask id="cruce" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/><path d="${cinta(1)}" fill="#000" stroke="#000" stroke-width="${redondo + 6}" stroke-linejoin="round"/></mask><g mask="url(#cruce)">${pieza(cinta(-1), c("azul"), redondo)}</g>${pieza(cinta(1), c("rojo"), redondo)}${triangulo}`;
  return pieza(cinta(-1), c("azul"), redondo) + pieza(cinta(1), c("rojo"), redondo) + pieza(doblez, c("azulHondo"), redondo) + triangulo;
}



/** La «o» de aurora: un ojo, un lente, un sol. */
function ojo(c) {
  const colores = ["rojo", "amarillo", "azul", "naranja", "verde", "rojoHondo", "celeste", "azulHondo"];
  return colores.map((color, i) => pieza(gajo(i * 45, 22.5, 25, 46, 3.2), c(color))).join("") + bola(50, 50, 14.5, c("amarillo"));
}

/** Nueve azulejos que arman una A y, de paso, la cara de un bot. */
function mosaico(c) {
  const [lado, aire] = [31, 2.6];
  const en = (i) => 50 + (i - 1) * (lado + aire) - lado / 2;
  const [a, b, d] = [en(0), en(1), en(2)];
  const cuadro = (x, y, color, r = 3) => barra(x, y, lado, lado, c(color), r);
  /** Un azulejo con una sola esquina muy redonda. */
  const esquina = (x, y, color, espejo) => {
    const [r, q] = [lado, 3];
    const d1 = espejo
      ? `M${n(x)} ${n(y)}A${r} ${r} 0 0 1 ${n(x + lado)} ${n(y + lado)}H${n(x + q)}Q${n(x)} ${n(y + lado)} ${n(x)} ${n(y + lado - q)}Z`
      : `M${n(x + lado)} ${n(y)}A${r} ${r} 0 0 0 ${n(x)} ${n(y + lado)}H${n(x + lado - q)}Q${n(x + lado)} ${n(y + lado)} ${n(x + lado)} ${n(y + lado - q)}Z`;
    return `<path d="${d1}" fill="${c(color)}"/>`;
  };
  return (
    esquina(a, a, "azul") +
    cuadro(b, a, "rojo") +
    esquina(d, a, "verde", true) +
    cuadro(a, b, "naranja") +
    bola(50, 50, lado / 2, c("amarillo")) +
    cuadro(d, b, "azulHondo") +
    cuadro(a, d, "celeste") +
    `<path d="M${n(b)} ${n(d)}h${lado}a${lado / 2} ${lado / 2} 0 0 1 -${lado} 0z" fill="${c("rojoHondo")}"/>` +
    cuadro(d, d, "rojo")
  );
}

export const SIMBOLOS = { anillo, grada, amanecer, cortina, play, ojo, mosaico };
