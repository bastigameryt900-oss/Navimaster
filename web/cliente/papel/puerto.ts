import { GAJOS } from "@/lib/paleta";
import { azarDe, giraX, giraY, giraZ, mezcla, mueve, por, suave, TAU, tramo, type Afin, type Punto, type V3 } from "./cuentas";
import { barquito } from "./ciudad";
import { OCULTA, tubo } from "./modelos";
import type { Caja } from "./pincel";
import { terminar } from "./solo";
import { disco, rect, Taller, type Tinta } from "./taller";

export type EstadoPuerto = {
  s: number;
  /** Cuánto ha amanecido, de 0 a 1. */
  sale: number;
  dia: number;
  /** Por dónde anda el puntero, en unidades de la escena; muy lejos si no está. */
  puntero: number;
  /** El bote que se tocó y cuándo. */
  toques: { bote: number; cuando: number }[];
};
const RECTO = Math.PI / 2;
const talla = (k: number): Afin => [Math.max(1e-4, k), 0, 0, 0, 0, Math.max(1e-4, k), 0, 0, 0, 0, Math.max(1e-4, k), 0];
/** Una gaviota: dos alas que se doblan por la mitad del cuerpo. */
const ALA: Punto[] = [[0, -0.12], [0.34, -0.02], [0.78, -0.16], [0.5, 0.14], [0.2, 0.2], [0, 0.16]];

/** El puerto: el sol sale por detrás de las olas, los barquitos se mecen y el faro da vueltas. Se corta al ancho de la pantalla. */
export function puerto(ancho: number) {
  const t = new Taller();
  const a = azarDe(33);
  const medio = ancho / 2;
  const angosta = ancho < 13;

  // ---------- El sol: el anillo de la marca, abierto como un abanico ----------
  const R = angosta ? 2.5 : 3.1;
  const solX = angosta ? -medio * 0.28 : -medio * 0.46;
  const n = GAJOS.length;
  const gajos = GAJOS.map(([dentro, fuera, corte], i) => {
    const p = t.nueva();
    const m = (Math.PI / n) * 0.93;
    const r0 = R * 0.6;
    const parte = (a: number, b: number, color: Tinta) => t.hoja([[-Math.sin(m) * a, Math.cos(m) * a], [Math.sin(m) * a, Math.cos(m) * a], [Math.sin(m) * b, Math.cos(m) * b], [-Math.sin(m) * b, Math.cos(m) * b]], { color, grosor: 0.07 });
    const medioRadio = mezcla(r0, R, corte);
    parte(r0, medioRadio, dentro);
    parte(medioRadio, R, fuera);
    return { p, i };
  });
  const bola = t.nueva();
  t.hoja(disco(0, 0, R * 0.42, 40), { color: "amarillo", grosor: 0.09 });

  // ---------- El mar: seis tiras de olas, una detrás de otra ----------
  const PASO = 1.9;
  const largo = Math.ceil((ancho + 5) / PASO) * PASO;
  const cresta = (alto: number, hondo: number): Punto[] => {
    const p: Punto[] = [[largo / 2, -hondo]];
    const k = Math.round(largo / PASO) * 10;
    for (let i = 0; i <= k; i++) {
      const u = i / 10;
      p.push([largo / 2 - u * PASO, alto * (1 - Math.abs(Math.sin(u * Math.PI))) ** 1.3]);
    }
    p.push([-largo / 2, -hondo]);
    return p;
  };
  const MAR: [Tinta, number, number, number][] = [
    ["celesteClaro", 1.62, -2.6, 0.2],
    ["azul", 1.3, -1.7, -0.27],
    ["blanco", 1.02, -0.8, 0.33],
    ["azul", 0.76, 0.1, -0.38],
    ["azulHondo", 0.4, 1.1, 0.42],
    ["azul", -0.02, 2.1, -0.5],
  ];
  const olas = MAR.map(([color, y, z, v], i) => {
    const p = t.nueva();
    t.hoja(cresta(0.36, 4), { color, canto: color === "blanco" ? "celesteClaro" : "blanco", grosor: 0.045 });
    return { p, y, z, v, i };
  });
  const nivel = (i: number, s: number) => olas[i].y + Math.sin(s * 0.9 + i * 1.7) * 0.07;

  // ---------- Los barquitos ----------
  type Bote = { fila: number; x: number; k: number; v: number; color: Tinta; dorso?: Tinta };
  const BOTES: Bote[] = angosta
    ? [{ fila: 0, x: 0.62, k: 0.62, v: 0.05, color: "rojo" }, { fila: 2, x: -0.6, k: 0.85, v: -0.05, color: "amarillo" }, { fila: 3, x: 0.35, k: 1.35, v: 0.03, color: "blanco", dorso: "rojo" }]
    : [
        { fila: 0, x: -0.08, k: 0.62, v: 0.06, color: "rojo" },
        { fila: 0, x: -0.8, k: 0.55, v: 0.05, color: "verde" },
        { fila: 1, x: 0.3, k: 0.8, v: -0.07, color: "naranja" },
        { fila: 2, x: -0.55, k: 1.05, v: 0.05, color: "amarillo" },
        { fila: 3, x: 0.06, k: 1.75, v: 0.025, color: "blanco", dorso: "rojo" },
        { fila: 4, x: -0.78, k: 1.2, v: -0.04, color: "rojo" },
        { fila: 4, x: 0.52, k: 1.05, v: 0.05, color: "verde" },
      ];
  const botes = BOTES.map((b) => {
    const p = t.nueva();
    barquito(t, b.color, b.dorso ?? "blanco");
    // El grande lleva mástil y bandera.
    let bandera = -1;
    if (b.k > 1.3) {
      t.hoja(rect(-0.022, 0.9, 0.044, 0.95), { color: "noche", grosor: 0.044 });
      bandera = t.nueva();
      t.hoja([[0, 0], [0.62, 0.08], [0.46, 0.21], [0.62, 0.36], [0, 0.42]], { color: "azul", grosor: 0.02 });
    }
    return { ...b, p, bandera, x: b.x * medio };
  });

  // ---------- El faro ----------
  const faroX = angosta ? medio * 0.72 : medio * 0.76;
  const [faroZ, faroK] = [-1.25, angosta ? 0.72 : 1];
  const faro = t.nueva();
  for (let i = 0; i < 5; i++) tubo(t, 0.62 - i * 0.055, 0.62 - (i + 1) * 0.055, 0.7 + i * 0.62, 0.7 + (i + 1) * 0.62, i % 2 ? "blanco" : "rojo", 16);
  t.hoja(disco(0, 0, 0.52, 20), { color: "noche", grosor: 0.1, m: por(mueve(0, 3.84, 0), giraX(RECTO)) });
  tubo(t, 0.05, 0.05, 3.9, 4.0, "noche", 8);
  tubo(t, 0.46, 0.02, 4.42, 4.86, "rojo", 16);
  // La baranda y los palos de la linterna.
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * TAU;
    t.hoja(rect(-0.02, 3.88, 0.04, 0.56), { color: "blanco", grosor: 0.04, m: mueve(Math.cos(ang) * 0.34, 0, Math.sin(ang) * 0.34) });
  }
  for (const [y, w, x] of [[1.0, 0.3, 0], [1.9, 0.2, 0], [2.75, 0.18, 0]] as const) t.hoja(rect(x - w / 2, y, w, y === 1 ? 0.52 : 0.26), { color: "azulHondo", grosor: 0.02, m: mueve(0, 0, 0.66 - (y - 0.7) * 0.075) });
  // Las rocas.
  const roca = (x: number, z: number, w: number, h: number, color: Tinta) => t.hoja([[x - w, -0.6], [x + w, -0.6], [x + w * 0.72, h * 0.6], [x + w * 0.3, h], [x - w * 0.26, h * 0.82], [x - w * 0.8, h * 0.5]], { color, grosor: 0.08, m: mueve(0, 0, z) });
  roca(-0.1, 0.86, 1.25, 0.92, "azulHondo");
  roca(0.62, 0.68, 1.0, 1.12, "noche");
  roca(-0.5, 0.64, 0.9, 1.2, "noche");
  const linterna = t.nueva();
  t.hoja(disco(0, 0, 0.2, 18), { color: "amarillo", clase: "luz", grosor: 0.1 });
  const haces = [0, 1].map(() => {
    const p = t.nueva();
    t.hoja([[0.2, -0.05], [3.1, -0.42], [3.1, 0.42], [0.2, 0.05]], { color: "amarilloClaro", clase: "luz", grosor: 0.02 });
    return p;
  });

  // ---------- El cielo: nubes de hilo y gaviotas ----------
  const nube = (w: number): Punto[] => {
    const p: Punto[] = [[-w / 2, 0], [w / 2, 0]];
    let x = w / 2;
    for (const b of [0.26, 0.44, 0.3]) {
      const r = (b * w) / 2;
      for (let i = 0; i <= 9; i++) p.push([x - r + Math.cos((i / 9) * Math.PI) * r, 0.05 + Math.sin((i / 9) * Math.PI) * r * 1.2]);
      x -= r * 2;
    }
    return p;
  };
  const nubes = (angosta ? [[0.35, 5.3, -2.9, 1.9]] : [[0.12, 5.5, -2.9, 2.4], [0.47, 6.1, -3.1, 1.9], [-0.86, 5.7, -3, 2.1]]).map(([x, y, z, w], i) => {
    const p = t.nueva();
    t.hoja(nube(w), { color: "blanco", grosor: 0.05 });
    return { p, x: x * medio, y, z, i };
  });
  const aves = Array.from({ length: angosta ? 3 : 5 }, (_, i) => {
    const cuerpo = t.nueva();
    t.hoja([[-0.07, -0.2], [0.07, -0.2], [0.09, 0.12], [0, 0.34], [-0.09, 0.12]], { color: "blanco", grosor: 0.05 });
    t.hoja([[-0.03, 0.3], [0.03, 0.3], [0, 0.44]], { color: "naranja", grosor: 0.04 });
    const alas = [1, -1].map((l) => {
      const p = t.nueva();
      t.hoja(l > 0 ? ALA : ALA.map(([x, y]): Punto => [-x, y]).reverse(), { color: "blanco", dorso: "celesteClaro", grosor: 0.02 });
      return p;
    });
    return { cuerpo, alas, i, r: a.de(1.1, 2.4), x: mezcla(-0.6, 0.62, angosta ? i / 2 : i / 4) * medio, y: a.de(4.1, 5.4), f: a.de(0, 6), k: a.de(0.62, 0.95), v: a.de(0.28, 0.42) };
  });

  const { figura, matrices, pon } = terminar(t);
  const caja: Caja = { centro: [0, 2.2, -0.2], mide: [ancho + 2, 9, 8.4] };
  /** Dónde está cada bote ahora, para saber cuál se tocó. */
  const sitios: V3[] = botes.map(() => [0, 0, 0]);
  return {
    figura,
    caja,
    sitios,
    mover({ s, sale, dia, puntero, toques }: EstadoPuerto) {
      const alto = mezcla(-R * 0.9, angosta ? 2.5 : 2.15, suave(sale));
      const centro = mueve(solX, alto, -3.3);
      for (const g of gajos) pon(g.p, por(centro, giraZ((g.i / n) * TAU + s * 0.07), giraX(Math.sin(s * 1.1 + g.i * 0.8) * 0.13)));
      pon(bola, por(centro, mueve(0, 0, 0.12), talla(1 + Math.sin(s * 1.4) * 0.02)));

      for (const o of olas) {
        const x = (((s * o.v + o.i * 0.6) % PASO) + PASO) % PASO;
        pon(o.p, por(mueve(x - PASO / 2, nivel(o.i, s), o.z), giraX(-0.12)));
      }
      botes.forEach((b, i) => {
        // Van de una orilla a la otra y vuelven a entrar por el otro lado.
        const vuelta = ancho + 5;
        const x = ((((b.x + s * b.v * 3 + vuelta / 2) % vuelta) + vuelta) % vuelta) - vuelta / 2;
        const toque = toques.find((q) => q.bote === i);
        const u = toque ? (s - toque.cuando) / 0.9 : 1;
        const salta = u < 1 ? Math.sin(u * Math.PI) : 0;
        // Si el puntero pasa cerca, el agua se agita.
        const cerca = Math.max(0, 1 - Math.abs(puntero - x) / 2.6);
        const agita = 1 + cerca * 1.6;
        const y = nivel(b.fila, s) + 0.02 + Math.sin(s * 1.7 + i * 2.2) * 0.05 * agita + salta * 1.25;
        const z = olas[b.fila].z + 0.42;
        sitios[i] = [x, y + 0.5 * b.k, z];
        const m = por(mueve(x, y, z), giraY(Math.sin(s * 0.4 + i) * 0.16 + (b.v < 0 ? Math.PI : 0) + (u < 1 ? suave(u) * TAU : 0)), giraZ(Math.sin(s * 1.25 + i * 1.9) * 0.1 * agita), talla(b.k));
        pon(b.p, m);
        if (b.bandera >= 0) pon(b.bandera, por(m, mueve(0.02, 1.4, 0), giraY(Math.sin(s * 3.2) * 0.35 - 0.2)));
      });

      const enFaro = por(mueve(faroX, nivel(1, 0) - 0.5, faroZ), talla(faroK));
      pon(faro, enFaro);
      const prende = 1 - dia;
      const foco = por(enFaro, mueve(0, 4.16, 0));
      pon(linterna, por(foco, giraY(s * 0.7)));
      haces.forEach((p, i) => pon(p, prende < 0.02 ? OCULTA : por(foco, giraY(s * 0.7 + i * Math.PI), giraX(-RECTO * 0.12), talla(suave(tramo(prende, 0, 1))))));

      for (const c of nubes) pon(c.p, por(mueve(c.x + Math.sin(s * 0.11 + c.i * 2) * 0.5, c.y + Math.sin(s * 0.5 + c.i) * 0.06, c.z), giraY(Math.sin(s * 0.3 + c.i) * 0.12)));
      for (const g of aves) {
        const u = s * g.v + g.f;
        const p: V3 = [g.x + Math.cos(u) * g.r * 1.5, g.y + Math.sin(u * 2) * 0.35, -0.5 + Math.sin(u) * g.r * 0.7];
        const rumbo = Math.atan2(-Math.sin(u) * 1.5, Math.cos(u) * 0.7);
        const m = por(mueve(...p), giraY(rumbo + Math.PI), giraX(RECTO - 0.35), giraY(Math.cos(u) * 0.35), talla(g.k));
        pon(g.cuerpo, m);
        // Aletean un rato y después planean.
        const bate = Math.sin(s * 7 + g.f) * 0.55 * suave(tramo(Math.sin(s * 0.6 + g.f * 3), -0.2, 0.4)) + 0.12;
        g.alas.forEach((q, i) => pon(q, por(m, mueve(0, 0, 0.03), giraY((i ? 1 : -1) * bate))));
      }
      return matrices;
    },
    /** El bote más cercano a un punto de la escena. */
    cual(x: number, y: number) {
      let [mejor, lejos] = [-1, 1.5];
      sitios.forEach((q, i) => {
        const d = Math.hypot(q[0] - x, q[1] - y) / Math.max(0.8, botes[i].k);
        if (d < lejos) [mejor, lejos] = [i, d];
      });
      return mejor;
    },
  };
}
