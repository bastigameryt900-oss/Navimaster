import { COLORES, NOCHE } from "@/lib/paleta";
import { cruz, dobla, entre, entreAfines, giraY, giraZ, mezcla, mueve, norma, por, QUIETA, resta, suave, suma, TAU, tramo, type Afin, type Punto, type V3 } from "./cuentas";
import { hacia, OCULTA, tubo } from "./modelos";
import type { Caja } from "./pincel";
import { terminar, tras } from "./solo";
import { rect, Taller } from "./taller";

/**
 * De una idea a un avión de papel. La hoja mide 3 × 4,2 y la punta del avión es el medio del borde de arriba: todos los
 * dobleces pasan por ahí. Por eso cada mitad se parte en gajos que salen de la punta, y doblar es girar unos sobre otros.
 */
export const HOJA = { ancho: 3, alto: 4.2 };
const { ancho: W, alto: H } = HOJA;
const RAD = Math.PI / 180;
/** El ala se dobla a estos grados del centro. */
const ALA = 8.5;
const RAYOS = [0, ALA, 22.5, 45 - ALA, 45, 45 + ALA, 67.5, 90 - ALA, 90];
const PUNTA: V3 = [0, 0, 0];
/** Lo que se levanta el segundo doblez para que quepa debajo el primero. */
const LOMO = 0.006;

/** Lo que queda de media hoja entre dos rayos que salen de la punta, en grados desde el centro. */
function gajo(a: number, b: number): Punto[] {
  let p: Punto[] = [[0, 0], [0, -H], [W / 2, -H], [W / 2, 0]];
  const cortar = (dentro: (q: Punto) => number) => {
    const sale: Punto[] = [];
    p.forEach((q, i) => {
      const r = p[(i + 1) % p.length];
      const [dq, dr] = [dentro(q), dentro(r)];
      if (dq >= 0) sale.push(q);
      if (dq >= 0 !== dr >= 0) sale.push([mezcla(q[0], r[0], dq / (dq - dr)), mezcla(q[1], r[1], dq / (dq - dr))]);
    });
    p = sale;
  };
  cortar(([x, y]) => x * Math.cos(a * RAD) + y * Math.sin(a * RAD) + 1e-7);
  cortar(([x, y]) => 1e-7 - x * Math.cos(b * RAD) - y * Math.sin(b * RAD));
  return p.filter((q, i) => Math.hypot(q[0] - p[(i + 1) % p.length][0], q[1] - p[(i + 1) % p.length][1]) > 1e-3);
}

// ---------- Lo que se dibuja en la hoja, en un papel de 300 × 420 ----------
const IDEA = [
  "M136 172C134 150 112 140 112 112a38 38 0 1 1 76 0c0 28-22 38-24 60z",
  "M137 183h26M141 193h18",
  "M142 170l-6-36 14 12 14-12-6 36",
  "M150 58V42M108 74 97 62M192 74l11-12M94 112H78M206 112h16",
  "M30 226h112v82H30zM30 245h112M40 256h44v42H40zM94 260h38M94 273h38M94 286h24M37 236h2M46 236h2M55 236h2",
  "M196 220h50v92h-50zM214 303h14M205 234h32v22h-32zM205 268h32M205 281h20",
  "M150 266q12-13 32-3M173 252l10 11-13 8",
  "M40 340h82v36H80l-15 15v-15H40zM54 353h52M54 364h34",
  "M160 338h94v54h-94zM198 353v24l22-12z",
];
const lejosA = (g: number, y: number) => Math.tan(g * RAD) * y;
/** Los dobleces: el del medio, los de las puntas, los de los costados y los de las alas. */
const MARCAS: [Punto, Punto, string][] = [
  [[150, 0], [150, 420], NOCHE],
  [[150, 0], [0, 150], "rojo"],
  [[150, 0], [300, 150], "rojo"],
  [[150, 0], [0, 150 / Math.tan(22.5 * RAD)], "azul"],
  [[150, 0], [300, 150 / Math.tan(22.5 * RAD)], "azul"],
  [[150, 0], [150 - lejosA(ALA, 420), 420], "verdeHondo"],
  [[150, 0], [150 + lejosA(ALA, 420), 420], "verdeHondo"],
];
const FINO = 2.4;

/** El papel que se va llenando: la idea primero y los dobleces después. */
function cuaderno() {
  const lienzo = Object.assign(document.createElement("canvas"), { width: 300 * FINO, height: 420 * FINO });
  const c = lienzo.getContext("2d")!;
  const ideas = IDEA.map((d) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
    el.setAttribute("d", d);
    return { el, trazo: new Path2D(d), largo: el.getTotalLength() };
  });
  const total = ideas.reduce((s, x) => s + x.largo, 0);
  let puesto = "";
  /** Dónde va el lápiz cuando falta la parte `f` de la idea. */
  const enIdea = (f: number): Punto => {
    let falta = entre(f) * total;
    for (const x of ideas) {
      if (falta <= x.largo) {
        const q = x.el.getPointAtLength(falta);
        return [q.x, q.y];
      }
      falta -= x.largo;
    }
    const q = ideas.at(-1)!.el.getPointAtLength(1e6);
    return [q.x, q.y];
  };
  const enMarca = (f: number) => {
    const n = Math.min(MARCAS.length - 1, Math.floor(entre(f) * MARCAS.length));
    const u = suave(tramo(entre(f) * MARCAS.length - n, 0.12, 0.92));
    const [a, b] = MARCAS[n];
    return { n, u, en: [mezcla(a[0], b[0], u), mezcla(a[1], b[1], u)] as Punto };
  };
  return {
    lienzo,
    enIdea,
    enMarca,
    /** Devuelve el lienzo solo si algo cambió. */
    dibujar(idea: number, marcas: number) {
      const clave = `${Math.round(entre(idea) * 130)} ${Math.round(entre(marcas) * 110)} ${COLORES.rojo}`;
      if (clave === puesto) return null;
      puesto = clave;
      c.setTransform(FINO, 0, 0, FINO, 0, 0);
      c.fillStyle = "#fff0b3";
      c.fillRect(0, 0, 300, 420);
      c.strokeStyle = "#f1d072";
      c.lineWidth = 0.8;
      c.setLineDash([]);
      c.beginPath();
      for (let i = 15; i < 420; i += 15) {
        c.moveTo(0, i);
        c.lineTo(300, i);
        if (i < 300) {
          c.moveTo(i, 0);
          c.lineTo(i, 420);
        }
      }
      c.stroke();
      c.lineCap = c.lineJoin = "round";
      c.strokeStyle = COLORES.azul;
      c.lineWidth = 3.4;
      let falta = entre(idea) * total;
      for (const x of ideas) {
        if (falta <= 0) break;
        c.setLineDash([Math.min(falta, x.largo + 1), 1e5]);
        c.stroke(x.trazo);
        falta -= x.largo;
      }
      const { n, u } = enMarca(marcas);
      c.lineWidth = 2.6;
      c.setLineDash([9, 7]);
      MARCAS.forEach(([a, b, color], i) => {
        const k = marcas <= 0 || i > n ? 0 : i < n ? 1 : u;
        if (!k) return;
        c.strokeStyle = color === NOCHE ? NOCHE : COLORES[color as keyof typeof COLORES];
        c.beginPath();
        c.moveTo(...a);
        c.lineTo(mezcla(a[0], b[0], k), mezcla(a[1], b[1], k));
        c.stroke();
      });
      return lienzo;
    },
  };
}

export type EstadoAvion = {
  /** Segundos desde que cayó la hoja en la mesa. */
  llego: number;
  /** Por qué paso va: 0 se dibuja, 1 se marca, 2 se dobla, 3 vuela. */
  p: number;
  s: number;
  dt: number;
  /** Lo que se ve de la página, en las mismas medidas que la hoja, y dónde va el centro de la hoja. */
  ancho: number;
  alto: number;
  centro: Punto;
};

export function avion() {
  const t = new Taller();
  const papel = cuaderno();
  const impreso = ([x, y]: Punto): Punto => [x / W + 0.5, 1 + y / H];
  const gajos = [1, -1].flatMap((lado) =>
    RAYOS.slice(0, -1).map((a, j) => {
      const medio = (a + RAYOS[j + 1]) / 2;
      const p = t.nueva();
      const forma = gajo(a, RAYOS[j + 1]);
      t.hoja(lado > 0 ? forma : forma.map(([x, y]): Punto => [-x, y]).reverse(), { color: "blanco", dorso: "rojo", canto: "rojo", grosor: 0.012, estampa: impreso });
      // En qué dobleces participa, según dónde va quedando.
      const conA = medio > 45;
      const t1 = conA ? 90 - medio : medio;
      const conB = t1 > 22.5;
      const t2 = conB ? 45 - t1 : t1;
      return { p, lado, conA, conB, conAla: t2 > ALA };
    }),
  );
  // El lápiz, con la punta en el origen.
  const lapiz = t.nueva();
  tubo(t, 0.004, 0.036, 0, 0.09, "noche", 6);
  tubo(t, 0.036, 0.13, 0.09, 0.34, "amarilloClaro", 6);
  tubo(t, 0.13, 0.13, 0.34, 2.3, "azul", 6);
  tubo(t, 0.137, 0.137, 2.3, 2.5, "blanco", 6);
  tubo(t, 0.125, 0.12, 2.5, 2.74, "rojo", 6);
  tubo(t, 0.12, 0.002, 2.74, 2.76, "rojo", 6);
  // La regla, con el canto que se apoya en la línea en y = 0.
  const regla = t.nueva();
  t.hoja(rect(-2.3, -0.62, 4.6, 0.6), { color: "verde", grosor: 0.05 });
  for (let i = 0; i <= 44; i++) {
    const [x, l] = [-2.2 + i * 0.1, i % 5 ? 0.1 : 0.2];
    t.cara([[x, -0.02, 0.028], [x, -0.02 - l, 0.028], [x + 0.022, -0.02 - l, 0.028], [x + 0.022, -0.02, 0.028]], "noche");
  }
  // La estela: rayitas que quedan un momento donde pasó.
  const ESTELA = 26;
  const rayas = Array.from({ length: ESTELA }, (_, i) => {
    const p = t.nueva();
    t.hoja(rect(-0.035, -0.13, 0.07, 0.26), { color: i % 2 ? "celeste" : "azul", grosor: 0.01 });
    return p;
  });
  const { figura, matrices, pon } = terminar(t);

  /** La hoja con sus dobleces, de 0 a 1 cada uno. El orden importa: de adentro hacia afuera. */
  const doblar = (lugar: Afin, a: Punto, b: Punto, quilla: number, alas: number) => {
    for (const g of gajos) {
      const i = g.lado > 0 ? 0 : 1;
      const eje = (grados: number, z = 0): V3 => [g.lado * Math.sin(grados * RAD), -Math.cos(grados * RAD), z];
      let m = por(lugar, dobla(PUNTA, [0, -1, 0], g.lado * quilla * 86 * RAD));
      if (g.conAla) m = por(m, dobla(PUNTA, eje(ALA), -g.lado * alas * 79 * RAD));
      if (g.conB) m = por(m, dobla(PUNTA, eje(22.5, LOMO), g.lado * b[i] * (Math.PI - 0.012)));
      if (g.conA) m = por(m, dobla(PUNTA, eje(45), g.lado * a[i] * (Math.PI - 0.012)));
      pon(g.p, m);
    }
  };

  // ---------- El vuelo ----------
  const camino = (e: EstadoAvion, vuelta: boolean): V3[] => {
    const [cx, cy] = e.centro;
    const [w, h] = [e.ancho, e.alto];
    return vuelta
      ? [[-0.72 * w, -0.3 * h, 1], [-0.5 * w, -0.16 * h, 1.4], [-0.2 * w, -0.02 * h, 2], [0.12 * w, 0.02 * h, 2.6], [0.33 * w, 0.18 * h, 3], [0.2 * w, 0.38 * h, 3.1], [-0.05 * w, 0.24 * h, 2.6], [-0.02 * w, -0.04 * h, 2.1], [0.24 * w, -0.16 * h, 2], [0.5 * w, 0.02 * h, 2.3], [0.78 * w, 0.24 * h, 3]]
      : [[cx, cy, 0.12], [cx, cy + 0.09 * h, 0.8], [cx + 0.03 * w, cy + 0.27 * h, 1.7], [cx + 0.2 * w, cy + 0.35 * h, 2.5], [cx + 0.42 * w, cy + 0.17 * h, 2.9], [cx + 0.42 * w, cy - 0.12 * h, 2.6], [cx + 0.2 * w, cy - 0.27 * h, 2.1], [cx - 0.02 * w, cy - 0.12 * h, 1.7], [cx + 0.08 * w, cy + 0.14 * h, 2], [cx + 0.38 * w, cy + 0.24 * h, 2.7], [cx + 0.75 * w, cy + 0.36 * h, 3.3], [cx + 1.1 * w, cy + 0.44 * h, 3.6]];
  };
  /** Un punto de la curva que pasa por todos los sitios. */
  const enCurva = (c: V3[], u: number): V3 => {
    const x = entre(u, 0, 0.99999) * (c.length - 1);
    const [i, f] = [Math.floor(x), x - Math.floor(x)];
    const q = (k: number) => c[entre(i + k, 0, c.length - 1)];
    return [0, 1, 2].map((d) => {
      const [a, b, e, g] = [q(-1)[d], q(0)[d], q(1)[d], q(2)[d]];
      return b + 0.5 * f * (e - a + f * (2 * a - 5 * b + 4 * e - g + f * (3 * (b - e) + g - a)));
    }) as V3;
  };
  const volando = (c: V3[], u: number, s: number): Afin => {
    const d = 0.012;
    const [a, b, e] = [enCurva(c, u - d), enCurva(c, u), enCurva(c, u + d)];
    const y = norma(u < d ? resta(e, b) : u > 1 - d ? resta(b, a) : resta(e, a));
    // Se ladea hacia adentro de la curva.
    const tira = suma(suma(a, e), [-2 * b[0], -2 * b[1], -2 * b[2]]);
    const fuerza = tramo(u, 0.02, 0.1) * tramo(1 - u, 0.01, 0.06);
    const arriba = norma(suma([0, 0, 1], [tira[0] * 46 * fuerza, tira[1] * 46 * fuerza, 0]));
    const x = norma(cruz(y, arriba));
    const z = cruz(x, y);
    const k = mezcla(1, 0.74, suave(tramo(u, 0, 0.16)));
    const m: Afin = [x[0] * k, y[0] * k, z[0] * k, b[0], x[1] * k, y[1] * k, z[1] * k, b[1], x[2] * k, y[2] * k, z[2] * k, b[2]];
    return por(m, giraY(Math.sin(s * 5.3) * 0.05 * fuerza), mueve(0, H / 2, 0));
  };
  const DESPEGA = 5.4;
  const RONDA = 6.4;
  const PAUSA = 1.1;
  let enAire = -1;
  let vuelve = 0;
  let desde: Afin = QUIETA;
  let ultima: Afin = QUIETA;

  const manos = { x: tras(3, 11), y: tras(-1, 11), z: tras(0, 9), rx: tras(-4, 7), ry: tras(0, 7), ra: tras(0, 7), escribe: tras(0, 8), mide: tras(0, 6) };
  return {
    figura,
    /** Hasta dónde llegan las sombras: toda la mesa que se ve. */
    caja: (e: EstadoAvion): Caja => ({ centro: [0, 0, 1.6], mide: [e.ancho * 1.08, e.alto * 1.08, 4.6] }),
    imprime: () => papel.lienzo,
    repinta: (e: EstadoAvion) => papel.dibujar(tramo(e.p, 0.06, 0.86), tramo(e.p, 1.08, 1.86)),
    mover(e: EstadoAvion) {
      const { p, s, dt } = e;
      const quieta = !dt;
      // La hoja cae planeando sobre la mesa.
      const cae = quieta ? 1 : tramo(e.llego, 0, 0.95);
      const falta = 1 - (1 - (1 - cae) ** 2);
      // Entra por el costado, para no pasar por encima del título.
      const base = por(mueve(e.centro[0] - falta * 5.4, e.centro[1] + H / 2 - falta * 1.1, 0.02 + falta * 1.5), giraZ(-0.035 + falta * 0.55 + Math.sin(cae * TAU) * 0.12 * falta), giraY(falta * 0.7));
      const [a1, a2, b1, b2] = [[2.02, 2.24], [2.12, 2.34], [2.36, 2.56], [2.46, 2.66]].map(([x, y]) => suave(tramo(p, x, y)));
      const quilla = suave(tramo(p, 2.68, 2.86));
      const alas = suave(tramo(p, 2.8, 2.97));
      const alza = Math.sin(suave(tramo(p, 2.66, 3)) * Math.PI) * 0.6 + quilla * 0.06;
      const mesa = por(base, mueve(0, 0, alza), giraZ(0.035 * quilla));

      // Al llegar al último paso, despega; si se vuelve atrás, regresa a la mesa.
      const debe = p > 3.1 && !quieta;
      if (debe && enAire < 0) enAire = 0;
      if (!debe && enAire >= 0) {
        [desde, vuelve, enAire] = [ultima, 1, -1];
      }
      let lugar = mesa;
      let curva: { c: V3[]; u: number; dura: number } | null = null;
      if (enAire >= 0) {
        enAire += dt;
        const ronda = enAire - DESPEGA - PAUSA;
        if (ronda < 0) curva = { c: camino(e, false), u: enAire / DESPEGA, dura: DESPEGA };
        else curva = { c: camino(e, true), u: (ronda % (RONDA + PAUSA)) / RONDA, dura: RONDA };
        // Toma velocidad de a poco.
        const u = ronda < 0 ? (curva.u < 0.2 ? curva.u * curva.u * 2.5 + curva.u * 0.5 : curva.u) : curva.u;
        curva.u = u;
        lugar = u >= 1 ? OCULTA : por(volando(curva.c, u, s));
      } else if (vuelve > 0) {
        vuelve = Math.max(0, vuelve - dt * 1.7);
        lugar = desde[0] === 0 && desde[5] === 0 ? (vuelve > 0.5 ? OCULTA : por(mesa, mueve(0, vuelve * 8, vuelve * 3))) : entreAfines(mesa, desde, suave(vuelve));
      }
      ultima = lugar;
      doblar(lugar, [a1, a2], [b1, b2], quilla, alas);

      rayas.forEach((r, i) => {
        const u = curva ? curva.u - 0.075 - i * 0.017 : -1;
        if (!curva || u <= 0.03 || u >= 1) return pon(r, OCULTA);
        const [q, w] = [enCurva(curva.c, u), enCurva(curva.c, u + 0.004)];
        const k = Math.max(0.001, 1 - i / ESTELA) * tramo(u, 0.03, 0.1);
        pon(r, por(mueve(q[0], q[1], q[2] - 0.12), giraZ(Math.atan2(w[1] - q[1], w[0] - q[0]) - Math.PI / 2), [k, 0, 0, 0, 0, 0.55 + k * 0.45, 0, 0, 0, 0, 1, 0]));
      });

      // El lápiz sigue el trazo; cuando no hace falta, descansa al lado de la hoja.
      const enPapel = ([x, y]: Punto): V3 => [e.centro[0] + ((x - 150) / 300) * W * Math.cos(0.035) + (y - 210) * (-H / 420) * 0.035, e.centro[1] - ((y - 210) / 420) * H - ((x - 150) / 300) * W * 0.035, 0.035];
      const [idea, marcas] = [tramo(p, 0.06, 0.86), tramo(p, 1.08, 1.86)];
      const escribe = manos.escribe(p < 1.96 && (e.llego > 1 || quieta) ? 1 : 0, dt);
      const mide = manos.mide(p > 0.95 && p < 1.93 ? 1 : 0, dt);
      const donde = p < 1 ? papel.enIdea(idea) : papel.enMarca(marcas).en;
      const q = enPapel(donde);
      const tip: V3 = [manos.x(q[0], dt), manos.y(q[1], dt), 0];
      const salta = Math.min(0.5, Math.hypot(q[0] - tip[0], q[1] - tip[1]) * 0.8);
      tip[2] = manos.z(q[2] + salta + (p > 0.88 && p < 1.06 ? 0.35 : 0), dt);
      const tiembla = Math.sin(s * 23) * 0.02 * (idea > 0 && idea < 1 ? 1 : 0);
      const enMano = hacia(tip, suma(tip, norma([0.5 + tiembla, 0.62, 0.78])));
      const lado = Math.min(e.ancho / 2 - 0.3, e.centro[0] + W / 2 + 0.62);
      const guardado = hacia([lado, e.centro[1] - 1.75, 0.13], [lado + 0.16, e.centro[1] + 1, 0.13]);
      pon(lapiz, e.llego < 0.2 && !quieta ? OCULTA : entreAfines(guardado, enMano, escribe));

      const { n, u } = papel.enMarca(marcas);
      const [m0, m1] = MARCAS[n].slice(0, 2).map((x) => enPapel(x as Punto));
      const angulo = Math.atan2(m1[1] - m0[1], m1[0] - m0[0]);
      const medio: V3 = [mezcla(m0[0], m1[0], 0.5), mezcla(m0[1], m1[1], 0.5), 0.05];
      const [rx, ry, ra] = [manos.rx(medio[0], dt), manos.ry(medio[1], dt), manos.ra(angulo, dt)];
      pon(regla, mide < 0.01 ? OCULTA : por(mueve(rx - (1 - mide) * e.ancho * 0.7, ry, 0.05 + (1 - mide) * 1.5 + Math.sin(tramo(u, 0, 0.1) * Math.PI) * 0.06), giraZ(ra + (1 - mide) * 0.8)));
      return matrices;
    },
  };
}
