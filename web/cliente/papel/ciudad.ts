import { GAJOS } from "@/lib/paleta";
import { azarDe, cruz, entre, frena, giraX, giraY, giraZ, mezcla, mueve, muelle, norma, por, QUIETA, resta, suave, TAU, tramo, type Afin, type Azar, type Punto, type V3 } from "./cuentas";
import { matricesPara, type Caja, type Luz } from "./pincel";
import { disco, rect, Taller, type Figura, type Tinta } from "./taller";

/**
 * Valparaíso de papel, como un libro que se abre: el sol es el anillo de la marca hecho roseta,
 * los cerros se levantan desde el pliegue y las casas salen de cada cerro, como en una tarjeta pop-up.
 * Todo se corta al ancho de la pantalla, en unidades: una casa mide más o menos una.
 */
export type Estado = {
  /** Segundos desde que se abrió. */
  t: number;
  /** Cuánto se ha vuelto a plegar al bajar, de 0 a 1. */
  pliega: number;
  dia: number;
  /** Por dónde anda el puntero, de -1 a 1. */
  mira: [number, number];
  /** Las casas tocadas y cuándo: dan un salto. */
  toques: { pieza: number; cuando: number }[];
  /** Vueltas de más que lleva dadas el sol. */
  giro: number;
};
/** Lo que ocupa el texto, en unidades: medio ancho, dónde termina y hasta dónde puede subir el sol. Nada se le pone delante. */
export type Texto = { medio: number; abajo: number; techo: number };
type Mueble = { fila: number; x: number; y: number; z: number; yaw: number; sale: number; pieza: number; mece?: number };

const FILAS = 5;
const zDe = (f: number) => 1.9 + f * 1.15;
const PAREDES: Tinta[] = ["rojo", "blanco", "naranja", "amarillo", "blanco", "celeste", "naranjaClaro", "azul", "amarilloClaro", "blanco", "celesteClaro", "rojo", "amarillo"];
const TECHOS: Tinta[] = ["rojoHondo", "azulHondo", "rojo", "azul", "naranja", "blanco", "verdeHondo"];
const CERROS: [Tinta, number][] = [["verdeHondo", 1.25], ["verde", 1], ["verdeHondo", 1.05], ["verde", 0.86], ["verdeHondo", 0.9]];

/** Una casa plegada: frente en z = fondo, espalda abierta contra el cerro. */
function casa(t: Taller, a: Azar, w: number, h: number, d: number, pared: Tinta, techo: Tinta, tipo: number) {
  const [x, tono] = [w / 2, a.de(0.94, 1.04)];
  const c = (p: V3[], tinta: Tinta, k = tono) => t.cara(p, tinta, { tono: k });
  const alero = 0.07;
  const g = 0.035;
  c([[-x, 0, d], [x, 0, d], [x, h, d], [-x, h, d]], pared);
  c([[x, 0, d], [x, 0, 0], [x, h, 0], [x, h, d]], pared);
  c([[-x, 0, 0], [-x, 0, d], [-x, h, d], [-x, h, 0]], pared);
  if (tipo === 0) {
    // Dos aguas con el hastial hacia el frente.
    const s = w * a.de(0.38, 0.55);
    c([[-x, h, d], [x, h, d], [0, h + s, d]], pared);
    const largo = Math.hypot(x, s);
    for (const lado of [-1, 1]) {
      const m = por(mueve(0, h + s + g, d / 2), giraZ(lado * Math.atan2(-s, x)));
      t.hoja(rect(lado > 0 ? 0 : -largo - alero, -d / 2 - alero, largo + alero, d + alero * 2), { color: techo, grosor: g, m: por(m, giraX(-Math.PI / 2)), tono });
    }
  } else if (tipo === 1) {
    // Un agua que baja hacia el mar.
    const s = d * a.de(0.4, 0.75);
    c([[x, h, d], [x, h, 0], [x, h + s, 0]], pared);
    c([[-x, h, d], [-x, h + s, 0], [-x, h, 0]], pared);
    const largo = Math.hypot(d, s);
    t.hoja(rect(-x - alero, -largo / 2 - alero, w + alero * 2, largo + alero * 1.5), { color: techo, grosor: g, m: por(mueve(0, h + s / 2 + g, d / 2), giraX(-Math.PI / 2 + Math.atan2(s, d))), tono });
  } else {
    // Techo plano con su borde.
    t.hoja(rect(-x - 0.05, -d / 2 - 0.04, w + 0.1, d + 0.1), { color: techo, grosor: 0.09, m: por(mueve(0, h + 0.03, d / 2), giraX(-Math.PI / 2)), tono });
    if (a() < 0.4) {
      const [k, q] = [a.de(-0.2, 0.2) * w, 0.17];
      for (const [p, n] of [[[[k - q, h, d * 0.7], [k + q, h, d * 0.7], [k + q, h + 0.34, d * 0.7], [k - q, h + 0.34, d * 0.7]], 0], [[[k + q, h, d * 0.7], [k + q, h, d * 0.3], [k + q, h + 0.34, d * 0.3], [k + q, h + 0.34, d * 0.7]], 0], [[[k - q, h + 0.34, d * 0.7], [k + q, h + 0.34, d * 0.7], [k + q, h + 0.34, d * 0.3], [k - q, h + 0.34, d * 0.3]], 1]] as [V3[], number][]) c(p, n ? "blanco" : pared);
    }
  }
  // Ventanas con marco: de noche se van encendiendo.
  const [cols, pisos] = [Math.max(1, Math.round(w / 0.42)), Math.max(1, Math.floor(h / 0.52))];
  const [vw, vh] = [0.2, a() < 0.3 ? 0.32 : 0.25];
  const marco: Tinta = pared === "blanco" ? "celesteClaro" : "blanco";
  const hueco = (m: Afin, q = 1) => {
    t.cara([[-vw / 2 - 0.035, -0.035, 0.006], [vw / 2 + 0.035, -0.035, 0.006], [vw / 2 + 0.035, vh + 0.035, 0.006], [-vw / 2 - 0.035, vh + 0.035, 0.006]], marco, { m });
    t.cara([[-vw / 2, 0, 0.012], [vw / 2, 0, 0.012], [vw / 2, vh, 0.012], [-vw / 2, vh, 0.012]], "azulHondo", { m, clase: "ventana", azar: entre(a() * q) });
  };
  const puerta = a() < 0.45 ? Math.floor(a() * cols) : -1;
  for (let p = 0; p < pisos; p++)
    for (let i = 0; i < cols; i++) {
      const [px, py] = [(i - (cols - 1) / 2) * (w / cols), 0.17 + p * (h / pisos)];
      if (p === 0 && i === puerta) t.cara([[px - 0.1, 0, d + 0.008], [px + 0.1, 0, d + 0.008], [px + 0.1, 0.4, d + 0.008], [px - 0.1, 0.4, d + 0.008]], techo === pared ? "azulHondo" : techo);
      else hueco(mueve(px, py, d));
    }
  if (tipo === 0 && w > 0.9) hueco(mueve(0, h + 0.02, d));
  for (const lado of [-1, 1]) for (let p = 0; p < pisos; p++) if (d > 0.45) hueco(por(mueve((lado * w) / 2, 0.17 + p * (h / pisos), d / 2), giraY((lado * Math.PI) / 2)));
}

/** Un árbol de dos hojas cruzadas. */
function arbol(t: Taller, a: Azar, alto: number, color: Tinta) {
  const copa: Punto[] = a() < 0.5 ? [[-0.05, 0.12], [0.05, 0.12], [0.34, 0.24], [0.3, 0.5], [0.16, 0.82], [0, 1], [-0.16, 0.82], [-0.3, 0.5], [-0.34, 0.24]] : [[0, 0.1], [0.34, 0.3], [0.2, 0.32], [0.3, 0.56], [0.16, 0.56], [0.2, 0.76], [0, 1], [-0.2, 0.76], [-0.16, 0.56], [-0.3, 0.56], [-0.2, 0.32], [-0.34, 0.3]];
  for (const g of [0.5, -0.75]) t.hoja(copa.map(([x, y]) => [x * alto, y * alto]), { color, m: por(mueve(0, 0, 0.3), giraY(g)), tono: a.de(0.95, 1.2) });
  t.hoja(rect(-0.035, 0, 0.07, alto * 0.3), { color: "naranja", m: mueve(0, 0, 0.3), tono: 0.6 });
}
function palmera(t: Taller, a: Azar, alto: number) {
  t.hoja([[-0.06, 0], [0.06, 0], [0.13, alto], [0.03, alto]], { color: "naranjaClaro", m: mueve(0, 0, 0.3), tono: 0.8 });
  const hoja: Punto[] = [[0, -0.03], [0.22, -0.02], [0.5, -0.1], [0.72, -0.3], [0.56, 0.02], [0.3, 0.12], [0, 0.04]];
  for (let i = 0; i < 7; i++) t.hoja(hoja, { color: i % 2 ? "verde" : "verdeHondo", grosor: 0.02, tono: 1.15, m: por(mueve(0.08, alto, 0.3 + (i % 3) * 0.05 - 0.05), giraZ(-0.35 + (i / 6) * 3.7 + a.de(-0.1, 0.1)), giraX(i % 2 ? 0.5 : -0.4)) });
}

/** El borde de una ola: crestas en punta y valles redondos, como las del teatro de papel. */
function ola(ancho: number, paso: number, alto: number, hondo: number): Punto[] {
  const n = Math.ceil(ancho / paso);
  const p: Punto[] = [[(n * paso) / 2, -hondo]];
  for (let i = 0; i <= n * 8; i++) p.push([(n * paso) / 2 - (i * paso) / 8, alto * (1 - Math.abs(Math.sin((i / 8) * Math.PI))) ** 1.25]);
  p.push([(-n * paso) / 2, -hondo]);
  return p;
}
const nube = (w: number, bultos: number[]): Punto[] => {
  const p: Punto[] = [[-w / 2, 0], [w / 2, 0]];
  const total = bultos.reduce((s, b) => s + b, 0);
  let x = w / 2;
  for (const b of bultos) {
    const r = ((b / total) * w) / 2;
    for (let i = 0; i <= 9; i++) p.push([x - r + Math.cos((i / 9) * Math.PI) * r, 0.05 + Math.sin((i / 9) * Math.PI) * r * 1.25]);
    x -= r * 2;
  }
  return p;
};

/** El barquito de papel de toda la vida. */
export function barquito(t: Taller, color: Tinta, dorso: Tinta = "blanco") {
  for (const s of [1, -1]) {
    const m: V3 = [0, 0.4, 0.36 * s];
    const [a, b, c, d]: V3[] = [[-1.05, 0.62, 0], [-0.5, 0, 0.13 * s], [0.5, 0, 0.13 * s], [1.05, 0.62, 0]];
    t.cara([a, b, m], color);
    t.cara([b, c, m], color, { tono: 0.96 });
    t.cara([c, d, m], color);
    t.cara([[-0.46, 0.3, 0.02 * s], [0, 0.3, 0.16 * s], [0, 1.12, 0]], dorso);
    t.cara([[0, 0.3, 0.16 * s], [0.46, 0.3, 0.02 * s], [0, 1.12, 0]], dorso);
  }
}

/** Un volantín: cuatro triángulos de papel de seda y su cola. */
function volantin(t: Taller, c: Tinta[]) {
  const r = 0.62;
  const p: V3[] = [[0, r, 0.02], [r, 0, 0], [0, -r, 0.02], [-r, 0, 0]];
  for (let i = 0; i < 4; i++) t.cara([[0, 0, 0.09], p[i], p[(i + 1) % 4]], c[i % c.length]);
  t.hilo([-r, 0, 0.1], [r, 0, 0.1], 0.03, "blanco");
  t.hilo([0, -r, 0.1], [0, r, 0.1], 0.03, "blanco");
}

export function ciudad(ancho: number, texto: Texto = { medio: 9, abajo: 8, techo: 7.6 }) {
  const t = new Taller();
  const a = azarDe(20);
  const [W, medio] = [ancho + 3, ancho / 2];
  const angosta = ancho < 14;
  const muebles: Mueble[] = [];
  const lado = (x: number) => entre(Math.abs(x) / medio, 0, 1.25);
  const BASES = [2.75, 2.2, 1.65, 1.1, 0.52];
  const SUBE = angosta ? [2.7, 2.1, 1.5, 0.85, 0.3] : [3.5, 2.8, 1.9, 1.05, 0.35];
  const cerro = (f: number, x: number) => BASES[f] + SUBE[f] * lado(x) ** 1.5 + 0.16 * Math.sin(x * 1.3 + f * 2.1) + 0.1 * Math.sin(x * 3.1 + f);
  const escalera = angosta ? -medio * 0.6 : -medio * 0.44;
  const ascensor = angosta ? medio * 0.56 : medio * 0.42;

  // ---------- El sol: el anillo de la marca, plisado como una roseta ----------
  const DOBLECES = GAJOS.length;
  const R = angosta ? 2.35 : 2.7;
  const ALTURA = Math.min(angosta ? 5 : 5.25, texto.techo - R);
  const r0 = R * 0.6;
  const K = 0.168;
  const facetas: number[] = [];
  const abertura = 2 * Math.asin(K / 2);
  for (let i = 0; i < DOBLECES * 2; i++) {
    const [dentro, fuera, corte] = GAJOS[i >> 1];
    facetas.push(t.nueva());
    const [ca, sa] = [Math.cos(abertura), Math.sin(abertura)];
    const m = mezcla(r0, R, corte);
    const tira = (x: number, y: number, c: Tinta) => t.cara([[x, 0, 0], [y, 0, 0], [y * ca, y * sa, 0], [x * ca, x * sa, 0]], c, { clase: "farol" });
    tira(r0, m, dentro);
    tira(m, R, fuera);
  }
  // El centro es una moneda de papel: sol por un lado, luna por el otro. Los dos llevan la A con su bola.
  const centro = t.nueva();
  t.hoja(disco(0, 0, r0 * 1.04, 48), { color: "amarillo", dorso: "blanco", grosor: 0.06, clase: "farol" });
  const k = (r0 * 1.04) / 34;
  const esc = (p: Punto[]): Punto[] => p.map(([x, y]) => [x * k, y * k]);
  const LETRA = esc([[-20.6, -12.6], [-19.2, -17.6], [-14.2, -18.6], [-12.6, -16.6], [0, 7.6], [12.6, -16.6], [14.2, -18.6], [19.2, -17.6], [20.6, -12.6], [3.8, 19.8], [0, 21.9], [-3.8, 19.8]]);
  for (const z of [0.09, -0.09]) {
    t.hoja(LETRA, { color: "noche", m: mueve(0, 0, z), grosor: 0.06 });
    t.hoja(disco(0, -13.4 * k, 5.6 * k, 20), { color: z > 0 ? "rojo" : "amarillo", m: mueve(0, 0, z), grosor: 0.06, clase: "farol" });
  }
  for (const [x, y, r] of [[-15, 12, 4], [18, 3, 3], [13, 17, 2.4], [-24, -1, 2.6]]) t.hoja(disco(x * k, y * k, r * k, 14), { color: "celesteClaro", m: mueve(0, 0, -0.04), grosor: 0.03 });
  const pata = (x0: number, y0: number, x1: number, y1: number, g: number): Punto[] => {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const l = Math.hypot(dx, dy);
    const [nx, ny] = [(-dy / l) * g, (dx / l) * g];
    return [[x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny], [x0 + nx, y0 + ny]];
  };

  // ---------- La cordillera, a lo lejos ----------
  const lejos: number[] = [];
  for (const [z, base, alto, color, tono] of [[0.9, 3.3, 2.3, "celesteClaro", 0.96], [1.35, 2.7, 1.6, "celeste", 0.95]] as [number, number, number, Tinta, number][]) {
    lejos.push(t.nueva());
    const cima: Punto[] = [];
    const n = Math.ceil(W / 1.05);
    for (let i = 0; i <= n; i++) {
      const x = -W / 2 + (i / n) * W;
      cima.push([x, base + alto * lado(x) ** 0.8 * 0.55 + (i % 2 ? a.de(0.45, 1) : a.de(0, 0.35)) * alto * 0.5]);
    }
    t.hoja([[-W / 2, 0], [W / 2, 0], ...[...cima].reverse()], { color, tono });
    // Nieve en las puntas.
    if (color === "celesteClaro")
      cima.forEach(([x, y], i) => {
        const [p, q] = [cima[i - 1], cima[i + 1]];
        if (!p || !q || y < p[1] || y < q[1]) return;
        const baja = (o: Punto, f: number): Punto => [mezcla(x, o[0], f), mezcla(y, o[1], f)];
        const [l, r] = [baja(p, 0.42), baja(q, 0.42)];
        t.hoja([l, [mezcla(l[0], r[0], 0.3), Math.min(l[1], r[1]) + 0.12], [mezcla(l[0], r[0], 0.5), Math.min(l[1], r[1]) - 0.1], [mezcla(l[0], r[0], 0.74), Math.min(l[1], r[1]) + 0.14], r, [x, y]], { color: "blanco", m: mueve(0, 0.02, 0.03) });
      });
  }

  // ---------- Cerros con sus casas ----------
  const filas: number[] = [];
  let anterior: Tinta = "blanco";
  for (let f = 0; f < FILAS; f++) {
    filas.push(t.nueva());
    const perfil: Punto[] = [];
    for (let x = -W / 2; x <= W / 2 + 0.01; x += 0.5) perfil.push([x, cerro(f, x) + 0.16 + 0.1 * Math.sin(x * 5.3 + f * 3)]);
    t.hoja([[-W / 2, 0], [perfil.at(-1)![0], 0], ...[...perfil].reverse()], { color: CERROS[f][0], tono: CERROS[f][1], canto: "verde" });
    let x = -W / 2 + a.de(0, 0.6);
    while (x < W / 2) {
      const w = a.de(0.72, 1.24);
      const c = x + w / 2;
      // Delante del sol no se construye: la A se ve entera.
      const libre = Math.abs(c - escalera) > (w + 0.95) / 2 && Math.abs(c - ascensor) > (w + 1.15) / 2 && !(f === 0 && Math.abs(c) < R * 0.86);
      if (!libre) {
        x += 0.22;
        continue;
      }
      const pieza = t.nueva();
      const dado = a();
      const y = cerro(f, c) - 0.12;
      if (dado < 0.13) {
        arbol(t, a, a.de(0.9, 1.4), f % 2 ? "verdeHondo" : "verde");
        muebles.push({ fila: f, x: x + 0.3, y, z: 0, yaw: 0, sale: a(), pieza });
        x += 0.62;
        continue;
      }
      if (dado < 0.17 && f > 1) {
        palmera(t, a, a.de(1.3, 1.8));
        muebles.push({ fila: f, x: x + 0.3, y, z: 0, yaw: 0, sale: a(), pieza });
        x += 0.6;
        continue;
      }
      const pared = a.uno(PAREDES.filter((p) => p !== anterior && !(anterior === "naranja" && p === "naranjaClaro")));
      anterior = pared;
      const alto = a.de(0.62, 1.0) + (a() < 0.3 && !(f < 2 && Math.abs(c) < R) ? 0.5 : 0);
      casa(t, a, w, alto, a.de(0.6, 0.85), pared, a.uno(TECHOS.filter((q) => q !== pared)), Math.floor(a() * 3));
      muebles.push({ fila: f, x: c, y, z: 0, yaw: a() < 0.45 ? a.de(-0.42, 0.42) : 0, sale: a(), pieza });
      x += w + a.de(0.02, 0.2);
    }
  }

  // ---------- La escalera pintada y el ascensor ----------
  const subida = (x: number, y0: number, y1: number, z0: number, z1: number) => ({ x, y0, y1, z0, z1 });
  const deEscalera = subida(escalera, 0.35, cerro(1, escalera) + 0.1, zDe(4) + 0.55, zDe(1) + 0.3);
  const peldanos: { pieza: number; f: number }[] = [];
  const PINTA: Tinta[] = ["rojo", "naranja", "amarillo", "verde", "celeste", "azul"];
  const N = 18;
  for (let i = 0; i < N; i++) {
    const e = deEscalera;
    const [y0, y1, z0, z1] = [mezcla(e.y0, e.y1, i / N), mezcla(e.y0, e.y1, (i + 1) / N), mezcla(e.z0, e.z1, i / N), mezcla(e.z0, e.z1, (i + 1) / N)];
    peldanos.push({ pieza: t.nueva(), f: i / N });
    const m = 0.4;
    t.cara([[-m, y0, z0], [m, y0, z0], [m, y1, z0], [-m, y1, z0]], PINTA[i % 6]);
    t.cara([[-m, y1, z0], [m, y1, z0], [m, y1, z1], [-m, y1, z1]], "blanco");
    for (const s of [-1, 1]) t.cara([[s * m, y0 - 0.4, z0], [s * m, y0 - 0.4, z1], [s * m, y1, z1], [s * m, y1, z0]], "blanco", { tono: 0.95 });
  }
  const riel = subida(ascensor, 0.5, cerro(0, ascensor) + 0.05, zDe(4) + 0.5, zDe(0) + 0.35);
  const piezaRiel = t.nueva();
  const largoRiel = Math.hypot(riel.y1 - riel.y0, riel.z1 - riel.z0);
  const cae = Math.atan2(riel.z0 - riel.z1, riel.y1 - riel.y0);
  t.hoja(rect(-0.52, 0, 1.04, largoRiel), { color: "naranjaClaro", tono: 0.95 });
  for (let i = 0; i < largoRiel / 0.26; i++) t.cara(rect(-0.44, 0.08 + i * 0.26, 0.88, 0.09).map(([x, y]) => [x, y, 0.022]), "rojoHondo");
  for (const x of [-0.27, 0.27]) t.hoja(rect(x - 0.03, 0, 0.06, largoRiel), { color: "blanco", m: mueve(0, 0, 0.05), grosor: 0.04 });
  const cabina = t.nueva();
  {
    const [w, h, d] = [0.84, 0.86, 0.62];
    const caja: [V3[], Tinta][] = [
      [[[-w / 2, 0, d], [w / 2, 0, d], [w / 2, h, d], [-w / 2, h, d]], "rojo"],
      [[[w / 2, 0, d], [w / 2, 0, 0], [w / 2, h, 0], [w / 2, h, d]], "rojo"],
      [[[-w / 2, 0, 0], [-w / 2, 0, d], [-w / 2, h, d], [-w / 2, h, 0]], "rojo"],
      [[[-w / 2, 0.3, d + 0.01], [w / 2, 0.3, d + 0.01], [w / 2, 0.38, d + 0.01], [-w / 2, 0.38, d + 0.01]], "amarillo"],
    ];
    for (const [p, c] of caja) t.cara(p, c);
    for (const x of [-0.25, 0, 0.25]) t.cara(rect(x - 0.09, 0.44, 0.18, 0.28).map(([u, v]) => [u, v, d + 0.012]), "azulHondo", { clase: "ventana", azar: 0.02 });
    t.hoja(rect(-w / 2 - 0.08, 0, w + 0.16, d + 0.16), { color: "blanco", grosor: 0.06, m: por(mueve(0, h + 0.03, d + 0.08), giraX(-Math.PI / 2)) });
  }

  // ---------- El puerto ----------
  const zMuelle = zDe(FILAS) - 0.1;
  const muelleP = t.nueva();
  const BANDAS: Tinta[] = ["amarillo", "blanco", "naranja", "blanco"];
  t.hoja(rect(-W / 2, 0, W, 0.62), { color: "naranja", dorso: "blanco" });
  for (let i = 0; i * 0.8 < W; i++) t.cara(([[0, 0.44], [0.4, 0.44], [0.55, 0.62], [0.15, 0.62]] as Punto[]).map(([x, y]) => [x - W / 2 + i * 0.8, y, 0.03]), BANDAS[(i % 2) * 2]);
  const grua = t.nueva();
  {
    const c: Tinta = "rojo";
    const barra = (x0: number, y0: number, x1: number, y1: number, g = 0.055, z = 0) => t.hoja(pata(x0, y0, x1, y1, g), { color: c, m: mueve(0, 0, z) });
    for (const z of [0, 0.7]) {
      barra(-0.5, 0, -0.34, 2.5, 0.06, z);
      barra(0.5, 0, 0.34, 2.5, 0.06, z);
      barra(-0.45, 0.8, 0.42, 0.8, 0.05, z);
      barra(-0.42, 0.85, 0.36, 2.4, 0.035, z);
    }
    t.hoja([[-1.1, 2.5], [2.1, 2.5], [2.1, 2.66], [-1.1, 2.66]], { color: "blanco", dorso: "blanco", grosor: 0.5, canto: "rojo", m: mueve(0, 0, 0.35) });
    barra(0, 2.6, 0.02, 3.5, 0.05, 0.35);
    barra(0.02, 3.5, 1.95, 2.66, 0.02, 0.35);
    barra(0.02, 3.5, -1, 2.66, 0.02, 0.35);
    t.hilo([1.5, 2.5, 0.35], [1.5, 1.45, 0.35], 0.03, "noche");
    t.hoja(rect(1.1, 1.0, 0.8, 0.45), { color: "amarillo", grosor: 0.45, canto: "amarillo", m: mueve(0, 0, 0.35) });
  }
  const cajones = t.nueva();
  {
    // Contenedores apilados.
    const c: Tinta[] = ["azul", "naranja", "blanco", "celeste", "rojo"];
    [[0, 0], [1, 0], [2, 0], [0.4, 1], [1.5, 1]].forEach(([i, j], n) => t.hoja(rect(i * 0.86, j * 0.44, 0.82, 0.42), { color: c[n], canto: c[n], grosor: 0.46 }));
  }
  const faro = t.nueva();
  {
    const n = 8;
    const banda = (r: number, s: number, y0: number, y1: number, c: Tinta) => {
      for (let i = 0; i < n; i++) {
        const [u, v] = [(i / n) * TAU, ((i + 1) / n) * TAU];
        t.cara([[Math.cos(v) * r, y0, Math.sin(v) * r], [Math.cos(u) * r, y0, Math.sin(u) * r], [Math.cos(u) * s, y1, Math.sin(u) * s], [Math.cos(v) * s, y1, Math.sin(v) * s]], c);
      }
    };
    const r = (y: number) => 0.46 - y * 0.075;
    for (let i = 0; i < 5; i++) banda(r(i * 0.5), r(i * 0.5 + 0.5), i * 0.5, i * 0.5 + 0.5, i % 2 ? "blanco" : "rojo");
    t.hoja(disco(0, 0, 0.42, 8), { color: "blanco", grosor: 0.07, m: por(mueve(0, 2.54, 0), giraX(-Math.PI / 2)) });
    banda(0.2, 0.2, 2.56, 2.92, "amarillo");
    banda(0.32, 0.02, 2.92, 3.3, "azulHondo");
  }

  // ---------- El mar ----------
  const MAR: [Tinta, number, Tinta][] = [["celeste", 1, "blanco"], ["azul", 1.12, "celesteClaro"], ["celeste", 0.86, "celesteClaro"], ["azul", 1, "celeste"], ["azulHondo", 1.15, "celeste"]];
  const mares = MAR.map(([c, tono, espuma], i) => {
    const pieza = t.nueva();
    const p = ola(W + 4, 1.15 + (i % 2) * 0.25, 0.32 + i * 0.03, 5);
    t.hoja(p, { color: c, tono, canto: espuma });
    t.hoja(p.map(([x, y]) => [x + 0.12, y + 0.13]), { color: espuma, m: mueve(0, 0, -0.07) });
    return { pieza, z: zMuelle + 0.75 + i * 0.95, y: 0.2 - i * 0.42 };
  });
  const barcos = (angosta ? [{ x: 0.9, c: "rojo" as Tinta, m: 2, k: 0.8 }] : [{ x: -medio * 0.36, c: "amarillo" as Tinta, m: 1, k: 0.78 }, { x: medio * 0.2, c: "rojo" as Tinta, m: 3, k: 0.95 }]).map((b) => {
    const pieza = t.nueva();
    barquito(t, b.c);
    return { ...b, pieza };
  });

  // ---------- Lo que flota: nubes, volantines y banderines ----------
  const holgura = medio - texto.medio;
  const alLado = holgura > 2.4;
  const nubes = (angosta ? [[-0.78, texto.abajo - 1.1, 0.8, 1.9], [0.8, texto.abajo - 0.75, 1.1, 1.6]] : [[-0.52, 6.9, 0.9, 2.7], [0.44, 7.2, 1.2, 2.3], [0.97, 9.4, 1.6, 2.4], [-0.97, 10.2, 0.8, 2.2]]).map(([x, y, z, w], i) => {
    const pieza = t.nueva();
    const b = [[1, 1.7, 1.2], [1.2, 1.8, 1.4, 0.8], [0.9, 1.5, 1]][i % 3];
    t.hoja(nube(w, b), { color: "blanco" });
    t.hoja(nube(w * 0.8, [...b].reverse()), { color: "celesteClaro", m: mueve(w * 0.17, -0.14, -0.16) });
    // Las que caben al lado del texto cuelgan de un hilo; las otras entran por el costado, sin taparlo.
    const cuelga = Math.abs(x) * medio > texto.medio + 1;
    if (cuelga) t.hilo([0, w * 0.2, -0.02], [0, 18, -0.02], 0.022, "blanco");
    return { pieza, x: x * medio, y, z, i, de: cuelga ? [0, 7] : [Math.sign(x) * 8, 0] };
  });
  const COLAS: Tinta[][] = [["rojo", "amarillo", "azul", "blanco"], ["verde", "blanco", "naranja", "amarillo"], ["celeste", "rojo", "blanco", "azulHondo"], ["amarillo", "azulHondo", "rojo", "celesteClaro"]];
  const orilla = (texto.medio + holgura * 0.52) / medio;
  const volantines = (angosta ? [[0.7, texto.abajo - 1.5, 5.2, 0.8], [-0.62, texto.abajo - 2.1, 4.4, 0.62]] : alLado ? [[-orilla, texto.abajo + 3.6, 5, 1.2], [orilla, texto.abajo + 4.8, 5.4, 1.4], [0.66, 7.9, 4.2, 0.8], [-0.62, 8.2, 3.6, 0.74]] : [[-0.8, 8.4, 5, 1.05], [0.8, 8.9, 5.4, 1.15]]).map(([x, y, z, s], i) => {
    const pieza = t.nueva();
    volantin(t, COLAS[i % 4]);
    const cola = Array.from({ length: 5 }, (_, n) => {
      const p = t.nueva();
      const c = COLAS[i % 4][n % 4];
      t.cara([[0, 0, 0], [-0.17, -0.1, 0.03], [-0.17, 0.1, 0.03]], c);
      t.cara([[0, 0, 0], [0.17, 0.1, 0.03], [0.17, -0.1, 0.03]], c);
      return p;
    });
    const hilo = t.nueva();
    t.hilo([0, 0, 0], [0, 1, 0], 0.026, "blanco");
    return { pieza, cola, hilo, x: x * medio, y, z, s, i };
  });
  // Banderines de cerro a cerro.
  const banderines: { pieza: number; p: V3; i: number }[] = [];
  const cuerda = t.nueva();
  {
    const x = angosta ? medio * 0.86 : medio * 0.3;
    const [y, z, n] = [angosta ? 5.35 : 4.7, zDe(1) + 0.7, angosta ? 13 : 19];
    const en = (u: number): V3 => [mezcla(-x, x, u), y - Math.sin(u * Math.PI) * (angosta ? 1.35 : 1.15) + (angosta ? 0 : 0.25 * u), z];
    for (let i = 0; i < n; i++) t.hilo(en(i / n), en((i + 1) / n), 0.03, "blanco");
    for (let i = 0; i < n; i++) {
      const p = en((i + 0.5) / n);
      banderines.push({ pieza: t.nueva(), p, i });
      t.hoja([[-0.17, 0], [0, -0.42], [0.17, 0]], { color: (["rojo", "amarillo", "blanco", "celeste", "naranja"] as Tinta[])[i % 5], grosor: 0.02 });
    }
  }
  // Gaviotas: una hoja doblada por la mitad.
  const gaviotas = Array.from({ length: angosta ? 3 : 6 }, (_, i) => {
    const alas = [t.nueva(), 0];
    const ala: V3[] = [[0, 0, 0.16], [0.52, 0.02, -0.04], [0.3, 0, -0.1], [0, 0, -0.12]];
    t.cara(ala, "blanco");
    alas[1] = t.nueva();
    t.cara(ala.map(([x, y, z]) => [-x, y, z]), "blanco");
    return { alas, i };
  });

  const figura: Figura = t.lista();
  const m = matricesPara(figura.piezas);
  const pon = (pieza: number, x: Afin) => m.set(x, pieza * 12);
  const NADA: Afin = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

  /** Coloca cada pieza. Lo de atrás se levanta primero. */
  function mover({ t: s, pliega, dia, mira, toques, giro }: Estado) {
    const cierra = suave(pliega);
    const levanta = (cuando: number, w = 8.5) => muelle(s - cuando, w) * (1 - suave(entre(pliega * 1.35 - 0.18)));
    /** Una hoja que se pone de pie desde el pliegue: acostada hacia atrás con 0, derecha con 1. */
    const hojaDePie = (z: number, k: number, y = 0): Afin => por(mueve(0, y, z), giraX((k - 1) * 1.5));

    // El sol se abre como un abanico mientras sale.
    const abre = frena(tramo(s, 0.35, 1.9));
    const sale = muelle(s - 0.3, 5, 0.6) * (1 - cierra * 0.8);
    const paso = (TAU * mezcla(0.05, 1, abre)) / (DOBLECES * 2);
    const h = Math.sqrt(Math.max(0, K * K - (2 * Math.sin(paso / 2)) ** 2));
    const lugar = por(mueve(0, mezcla(-1.5, ALTURA + mira[1] * 0.12, sale), 0.45), giraZ(s * 0.05 + giro * TAU + Math.PI / 2 + (1 - abre) * 2.4 - mira[0] * 0.08));
    facetas.forEach((p, i) => {
      // Valle, cresta, valle: cada faceta va de una línea baja a una alta.
      const [u, v] = [i * paso, (i + 1) * paso];
      const alto = (j: number) => (j % 2 ? h * 0.5 : -h * 0.5);
      const e1 = norma([Math.cos(u), Math.sin(u), alto(i)]);
      const e2 = norma([Math.cos(v), Math.sin(v), alto(i + 1)]);
      const n = norma(cruz(e1, e2));
      const e3 = cruz(n, e1);
      pon(p, por(lugar, [e1[0], e3[0], n[0], 0, e1[1], e3[1], n[1], 0, e1[2], e3[2], n[2], 0.1]));
    });
    pon(centro, por(mueve(0, mezcla(-1.5, ALTURA + mira[1] * 0.12, sale), 0.72), giraZ((1 - abre) * -2.2 + Math.sin(s * 0.7) * 0.03), giraY((1 - dia) * Math.PI + giro * TAU), [abre, 0, 0, 0, 0, abre, 0, 0, 0, 0, 1, 0]));

    lejos.forEach((p, i) => pon(p, por(hojaDePie(0.9 + i * 0.45, levanta(0.25 + i * 0.12)), QUIETA)));
    const alturas = filas.map((p, f) => {
      const x = hojaDePie(zDe(f), levanta(0.4 + f * 0.14));
      pon(p, x);
      return x;
    });
    for (const x of muebles) {
      const k = levanta(0.75 + x.fila * 0.14 + x.sale * 0.7, 11);
      const toque = toques.find((q) => q.pieza === x.pieza);
      const salto = toque ? Math.exp(-(s - toque.cuando) * 3.2) * Math.sin((s - toque.cuando) * 15) : 0;
      // El cajón se aplasta contra el cerro como lo hace una tarjeta al cerrarse.
      const g = entre(k, 0, 1.12) * (Math.PI / 2);
      const [c0, s0] = [Math.cos(g), Math.sin(g)];
      pon(x.pieza, por(alturas[x.fila], mueve(x.x, x.y + Math.max(0, salto) * 0.5, x.z + 0.02), [1, 0, 0, 0, 0, 1 + salto * 0.12, c0 * 0.9, 0, 0, 0, Math.max(0.02, s0), 0], giraY(x.yaw * k + salto * 0.25), k < 0.02 ? NADA : QUIETA));
    }
    // Los peldaños se estiran como un acordeón.
    for (const { pieza, f } of peldanos) {
      const k = levanta(1.25 + f * 0.55, 10);
      pon(pieza, k < 0.02 ? NADA : por(mueve(escalera, (1 - k) * -1.4 * f, (1 - k) * 2 * f), [1, 0, 0, 0, 0, Math.max(0.02, k), 0, 0, 0, 0, 1, 0]));
    }
    const kr = levanta(1.05, 7);
    const suelo = por(mueve(ascensor, 0.5 * kr, riel.z0), giraX(-cae - (1 - kr) * 0.9), [1, 0, 0, 0, 0, Math.max(0.02, kr), 0, 0, 0, 0, 1, 0]);
    pon(piezaRiel, suelo);
    const viaje = 0.5 - 0.5 * Math.cos(Math.max(0, s - 2.2) * 0.42);
    const enRiel = mezcla(0.06, 0.8, suave(viaje));
    pon(cabina, kr < 0.02 ? NADA : por(mueve(ascensor, 0.5 * kr + (riel.y1 - riel.y0) * enRiel * kr, mezcla(riel.z0, riel.z1, enRiel) - 0.1), [1, 0, 0, 0, 0, Math.max(0.02, kr), 0, 0, 0, 0, Math.max(0.02, kr), 0]));

    pon(muelleP, hojaDePie(zMuelle, levanta(1.05)));
    const alMuelle = (p: number, x: number, k: number, giro = 0) => pon(p, k < 0.02 ? NADA : por(mueve(x, 0.4, zMuelle - 0.75), giraX((k - 1) * 1.4), giraY(giro)));
    alMuelle(grua, angosta ? -medio * 0.7 : -medio * 0.8, angosta ? 0 : levanta(1.5, 7), 0.25);
    alMuelle(cajones, -medio * 0.68, angosta ? 0 : levanta(1.6, 9));
    pon(faro, por(mueve(angosta ? medio * 0.8 : medio * 0.84, angosta ? -0.1 : 0, zMuelle + 1.1), giraX((levanta(1.45, 7) - 1) * 1.4), [1, 0, 0, 0, 0, angosta ? 0.86 : 1.1, 0, 0, 0, 0, 1, 0]));

    mares.forEach(({ pieza, z, y }, i) => {
      const k = levanta(0.95 + i * 0.13);
      pon(pieza, por(mueve(Math.sin(s * (0.55 + i * 0.06) + i * 1.9) * (0.32 + i * 0.04), y - (1 - k) * 1.6 + Math.sin(s * 0.9 + i * 1.3) * 0.05, z), giraX(Math.sin(s * 0.8 + i) * 0.02)));
    });
    for (const b of barcos) {
      const mar = mares[b.m];
      const k = muelle(s - 1.9, 6) * (1 - cierra);
      const va = Math.sin(s * 0.13 + b.m) * (angosta ? 0.9 : 2.2);
      pon(b.pieza, por(mueve(b.x + va, mar.y + 0.1 - (1 - k) * 1.5 + Math.sin(s * 1.3 + b.m) * 0.07, mar.z - 0.45), giraZ(Math.sin(s * 1.15 + b.m * 2) * 0.1), giraY(0.25), [b.k, 0, 0, 0, 0, b.k, 0, 0, 0, 0, b.k, 0]));
    }
    for (const n of nubes) {
      const k = muelle(s - 0.7 - n.i * 0.16, 5, 0.5) * (1 - cierra);
      pon(n.pieza, por(mueve(n.x + (1 - k) * n.de[0] + Math.sin(s * 0.21 + n.i * 2) * 0.35 + mira[0] * -0.12 * (n.i + 1), n.y + (1 - k) * n.de[1], n.z), giraZ(Math.sin(s * 0.6 + n.i * 1.7) * 0.025), giraY(Math.sin(s * 0.33 + n.i) * 0.16)));
    }
    for (const v of volantines) {
      const k = muelle(s - 1.7 - v.i * 0.25, 4.4, 0.5) * (1 - cierra);
      const [ox, oy] = [Math.sin(s * 0.62 + v.i * 2.1) * 0.55 + Math.sin(s * 0.27 + v.i) * 0.5, Math.cos(s * 0.74 + v.i * 1.4) * 0.38];
      const p: V3 = [v.x * mezcla(0.6, 1, k) + ox + mira[0] * 0.25, mezcla(2, v.y, k) + oy, v.z];
      const inclina = Math.sin(s * 0.62 + v.i * 2.1 + 0.9) * 0.22;
      pon(v.pieza, k < 0.02 ? NADA : por(mueve(...p), giraZ(inclina), giraX(-0.25), giraY(Math.sin(s * 0.9 + v.i) * 0.3), [v.s, 0, 0, 0, 0, v.s, 0, 0, 0, 0, v.s, 0]));
      let [cx, cy] = [p[0] + Math.sin(inclina) * 0.62 * v.s, p[1] - Math.cos(inclina) * 0.62 * v.s];
      v.cola.forEach((c, n) => {
        const g = inclina * 1.4 + Math.sin(s * 2.1 - n * 0.8 + v.i) * (0.18 + n * 0.09);
        cx += Math.sin(g) * 0.3 * v.s;
        cy -= Math.cos(g) * 0.3 * v.s;
        pon(c, k < 0.02 ? NADA : por(mueve(cx, cy, v.z), giraZ(g + 0.2), [v.s, 0, 0, 0, 0, v.s, 0, 0, 0, 0, v.s, 0]));
      });
      const ata: V3 = [v.x * 0.72, 3.4, zDe(3)];
      const d = resta(ata, p);
      pon(v.hilo, k < 0.4 ? NADA : [1, d[0], 0, p[0], 0, d[1], 0, p[1], 0, d[2], 1, p[2]]);
    }
    const kb = levanta(2.0, 8);
    pon(cuerda, kb < 0.02 ? NADA : por(mueve(0, (1 - kb) * -2.4, 0)));
    for (const b of banderines) pon(b.pieza, kb < 0.02 ? NADA : por(mueve(b.p[0], b.p[1] - (1 - kb) * 2.4, b.p[2] + 0.02), giraX(Math.sin(s * 2.2 + b.i * 0.7) * 0.28 * mezcla(1, 3, entre(2 - s + 1.2))), giraZ(Math.sin(s * 1.3 + b.i) * 0.06)));
    for (const { alas, i } of gaviotas) {
      const u = s * 0.045 + i * 0.23;
      const f = u - Math.floor(u);
      const x = mezcla(-medio - 2, medio + 2, i % 2 ? f : 1 - f);
      const alto = (angosta ? 6.1 : 7.4) + Math.sin(i * 2.4) * 0.9 + Math.sin(s * 0.8 + i) * 0.25;
      const bate = Math.sin(s * (5.5 + i * 0.4) + i) * 0.55 + 0.25;
      const cuerpo = por(mueve(x, alto - 0.6, 3.4 + i * 0.5), giraY(i % 2 ? 0.9 : -0.9), giraX(0.5));
      const ve = s > 2 && cierra < 0.6;
      pon(alas[0], ve ? por(cuerpo, giraZ(bate)) : NADA);
      pon(alas[1], ve ? por(cuerpo, giraZ(-bate)) : NADA);
    }
    return m;
  }

  const caja: Caja = { centro: [0, 5, 5], mide: [ancho + 1, 13, 13] };
  return { figura, mover, caja, casas: muebles.map((q) => ({ pieza: q.pieza, en: [q.x, q.y + 0.6, zDe(q.fila) + 0.5] as V3 })), sol: { en: [0, ALTURA, 0.6] as V3, radio: R } };
}

/** De la noche al día, pasando por el amanecer. */
export function luzDe(dia: number): Luz {
  const m = (n: V3, d: V3): V3 => [mezcla(n[0], d[0], dia), mezcla(n[1], d[1], dia), mezcla(n[2], d[2], dia)];
  return { de: [-0.62, 0.78, 0.9], sol: m([0.16, 0.22, 0.5], [0.8, 0.76, 0.7]), cielo: m([0.13, 0.17, 0.42], [0.55, 0.58, 0.66]), suelo: m([0.06, 0.07, 0.2], [0.42, 0.42, 0.5]), noche: 1 - dia };
}
