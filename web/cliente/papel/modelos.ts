import { aplica, cruz, entre, escala, giraX, giraY, giraZ, mezcla, mueve, muelle, norma, por, QUIETA, resta, suave, TAU, tramo, type Afin, type Punto, type V3 } from "./cuentas";
import type { Imprenta } from "./imprenta";
import { disco, rect, redondeado, type Taller, type Tinta } from "./taller";

/**
 * Los modelos de cada servicio. Todos parten planos sobre la mesa, con el revés blanco hacia arriba y los dobleces
 * marcados, y se arman doblando: con `k` en 0 son una hoja, con 1 están de pie y se mueven solos.
 */
export type Cual = "bots" | "web" | "apps" | "reels" | "video" | "medida";
export type Pon = (pieza: number, m: Afin) => void;
export type Gesto = { mira: [number, number]; salto: number; alegre: number; piensa: number };
export type Modelo = (pon: Pon, lugar: Afin, k: number, s: number, g: Gesto) => void;

export const OCULTA: Afin = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const G = 0.035;
const RECTO = Math.PI / 2;
const talla = (x: number, y = x, z = x): Afin => [Math.max(1e-4, x), 0, 0, 0, 0, Math.max(1e-4, y), 0, 0, 0, 0, Math.max(1e-4, z), 0];
/** Un doblez que llega con ganas: se pasa un pelo y se acomoda. */
const cae = (k: number, a: number, b: number) => {
  const x = tramo(k, a, b);
  return suave(x) + 0.06 * Math.sin(x * Math.PI) * x;
};
/** Las rayitas por donde se dobla, en el revés de la hoja. */
function rayitas(t: Taller, x0: number, x1: number, y: number, z = -G / 2 - 0.004) {
  const n = Math.max(2, Math.round((x1 - x0) / 0.2));
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.25) / n) * (x1 - x0);
    const w = ((x1 - x0) / n) * 0.5;
    t.cara([[x, y - 0.012, z], [x, y + 0.012, z], [x + w, y + 0.012, z], [x + w, y - 0.012, z]], "azul");
  }
}

/** Un sitio en `p` cuyo eje de arriba apunta a `q`. */
export function hacia(p: V3, q: V3, frente: V3 = [0, 0, 1]): Afin {
  const y = norma(resta(q, p));
  const x = norma(cruz(y, frente));
  const z = cruz(x, y);
  return [x[0], y[0], z[0], p[0], x[1], y[1], z[1], p[1], x[2], y[2], z[2], p[2]];
}

// ---------- Piezas que se repiten ----------
type Cara = "frente" | "atras" | "izq" | "der" | "tapa";
type Caja = { base: number; caras: Record<Cara, number>; solapas: { p: number; en: Cara; m: Afin }[]; mide: V3 };
/** Una caja con su plantilla en cruz: la base queda en la mesa, las paredes se levantan y la tapa cierra desde atrás. */
function caja(t: Taller, [w, h, d]: V3, color: Tinta, encima: Partial<Record<Cara, (t: Taller) => void>> = {}, tapa: Tinta = color): Caja {
  const base = t.nueva();
  t.hoja(rect(-w / 2, -d / 2, w, d), { color, dorso: "blanco", canto: "blanco", grosor: G });
  const cara = (n: Cara, a: number, b: number, c = color) => {
    const p = t.nueva();
    t.hoja(rect(-a / 2, 0, a, b), { color: c, dorso: "blanco", canto: "blanco", grosor: G });
    rayitas(t, -a / 2, a / 2, 0.02);
    encima[n]?.(t);
    return p;
  };
  const caras = { frente: cara("frente", w, h), atras: cara("atras", w, h), izq: cara("izq", d, h), der: cara("der", d, h), tapa: cara("tapa", w, d, tapa) };
  // Las solapas para pegar: se esconden adentro al cerrar.
  const solapa = (en: Cara, m: Afin, largo: number) => {
    const p = t.nueva();
    const s = 0.24;
    t.hoja([[-largo / 2, 0], [largo / 2, 0], [largo / 2 - s * 0.7, s], [-largo / 2 + s * 0.7, s]], { color: "blanco", grosor: 0.02, tono: 0.97 });
    rayitas(t, -largo / 2, largo / 2, 0.01, -0.014);
    return { p, en, m };
  };
  const solapas = [
    solapa("tapa", mueve(0, d, 0), w * 0.94),
    solapa("izq", por(mueve(-d / 2, h / 2, 0), giraZ(RECTO)), h * 0.94),
    solapa("izq", por(mueve(d / 2, h / 2, 0), giraZ(-RECTO)), h * 0.94),
    solapa("der", por(mueve(-d / 2, h / 2, 0), giraZ(RECTO)), h * 0.94),
    solapa("der", por(mueve(d / 2, h / 2, 0), giraZ(-RECTO)), h * 0.94),
  ];
  return { base, caras, solapas, mide: [w, h, d] };
}
/** Pone la caja con sus dobleces y dice dónde quedó cada cara. `cierra` deja la tapa abierta con 0. */
function armaCaja(pon: Pon, c: Caja, lugar: Afin, k: number, cierra = 1) {
  const [w, h, d] = c.mide;
  pon(c.base, por(lugar, mueve(0, G / 2, 0), giraX(RECTO)));
  const pared = (vuelta: number, lejos: number, a: number, b: number) => por(lugar, giraY(vuelta), mueve(0, G / 2, lejos), giraX((1 - cae(k, a, b)) * RECTO));
  const m: Record<Cara, Afin> = { frente: pared(0, d / 2, 0.02, 0.5), der: pared(RECTO, w / 2, 0.1, 0.6), izq: pared(-RECTO, w / 2, 0.14, 0.64), atras: pared(Math.PI, d / 2, 0.06, 0.56), tapa: QUIETA };
  m.tapa = por(m.atras, mueve(0, h, 0), giraX(-cae(k, 0.55, 0.95) * cierra * RECTO));
  for (const n of Object.keys(m) as Cara[]) pon(c.caras[n], m[n]);
  for (const s of c.solapas) pon(s.p, k > 0.985 ? OCULTA : por(m[s.en], s.m, giraX(-cae(k, 0.3, 0.6) * 1.5)));
  return m;
}
/** Una tira doblada en acordeón: el resorte de papel de las manualidades. */
export function acordeon(t: Taller, n: number, ancho: number, largo: number, colores: Tinta[]) {
  const piezas = Array.from({ length: n }, (_, i) => {
    const p = t.nueva();
    t.hoja(rect(-ancho / 2, 0, ancho, largo), { color: colores[i % colores.length], grosor: 0.02 });
    return p;
  });
  /** Se estira hasta `llega` y se dobla `curva` en total. Devuelve dónde quedó la punta. */
  return (pon: Pon, lugar: Afin, llega: number, curva = 0) => {
    const e = entre(llega / n, 0.004, largo * 0.985);
    const c = Math.sqrt(largo * largo - e * e);
    const a = Math.atan2(c, e);
    let m = lugar;
    piezas.forEach((p, i) => {
      const s = i % 2 ? -1 : 1;
      pon(p, por(m, mueve(0, 0, (-s * c) / 2), giraX(s * a)));
      m = por(m, mueve(0, e, 0), giraZ(curva / n));
    });
    return m;
  };
}
/** Un cilindro de papel de pocas caras. */
export function tubo(t: Taller, r0: number, r1: number, y0: number, y1: number, color: Tinta, n = 14, tono = 1) {
  for (let i = 0; i < n; i++) {
    const [u, v] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    t.cara([[Math.cos(v) * r0, y0, Math.sin(v) * r0], [Math.cos(u) * r0, y0, Math.sin(u) * r0], [Math.cos(u) * r1, y1, Math.sin(u) * r1], [Math.cos(v) * r1, y1, Math.sin(v) * r1]], color, { tono });
  }
}

// ---------- 1. El robot ----------
export function robot(t: Taller): Modelo {
  const cuerpo = caja(t, [1.3, 1.05, 0.9], "azul", {
    frente(t) {
      t.hoja(redondeado(-0.42, 0.22, 0.84, 0.6, 0.1), { color: "blanco", m: mueve(0, 0, 0.04) });
      t.hoja(disco(-0.2, 0.6, 0.11, 20), { color: "rojo", m: mueve(0, 0, 0.075) });
      t.hoja(rect(0, 0.62, 0.3, 0.07), { color: "celeste", m: mueve(0, 0, 0.07) });
      t.hoja(rect(0, 0.49, 0.22, 0.07), { color: "celeste", m: mueve(0, 0, 0.07) });
      for (const [i, c] of (["amarillo", "verde", "naranja"] as Tinta[]).entries()) t.hoja(rect(-0.3 + i * 0.21, 0.3, 0.16, 0.09), { color: c, m: mueve(0, 0, 0.07) });
    },
  });
  const oreja = (t: Taller) => {
    t.hoja(disco(0, 0.68, 0.36, 26), { color: "naranja", m: mueve(0, 0, 0.05), grosor: 0.07 });
    t.hoja(disco(0, 0.68, 0.19, 20), { color: "amarillo", m: mueve(0, 0, 0.11) });
  };
  const cabeza = caja(t, [2.05, 1.42, 1.25], "celeste", {
    frente(t) {
      t.hoja(redondeado(-0.86, 0.17, 1.72, 1.08, 0.24, 7), { color: "blanco", m: mueve(0, 0, 0.035) });
      t.hoja(redondeado(-0.78, 0.25, 1.56, 0.92, 0.18, 7), { color: "noche", m: mueve(0, 0, 0.07) });
    },
    izq: oreja,
    der: oreja,
  });
  const ojos = [0, 1].map(() => {
    const p = t.nueva();
    t.hoja(disco(0, 0, 0.17, 22), { color: "amarillo", clase: "luz", grosor: 0.03 });
    return p;
  });
  // Contento, los ojos se le vuelven dos arcos.
  const risas = [0, 1].map(() => {
    const p = t.nueva();
    const arco = (r: number, de: number, a: number): Punto[] => Array.from({ length: 11 }, (_, i) => [Math.cos(mezcla(de, a, i / 10)) * r, Math.sin(mezcla(de, a, i / 10)) * r]);
    t.hoja([...arco(0.2, 0.25, Math.PI - 0.25), ...arco(0.115, Math.PI - 0.25, 0.25)], { color: "amarillo", clase: "luz", grosor: 0.03 });
    return p;
  });
  const boca = t.nueva();
  t.hoja([[-0.2, 0], ...Array.from({ length: 9 }, (_, i): Punto => [Math.cos(Math.PI + (i / 8) * Math.PI) * 0.2, Math.sin(Math.PI + (i / 8) * Math.PI) * 0.15]), [0.2, 0]], { color: "blanco", clase: "luz", grosor: 0.03 });
  const antena = t.nueva();
  t.hoja(rect(-0.035, 0, 0.07, 0.5), { color: "blanco" });
  for (const g of [0, RECTO]) t.hoja(disco(0, 0.6, 0.15, 20), { color: "rojo", m: giraY(g) });
  const brazos = [0, 1].map(() => {
    const tira = acordeon(t, 7, 0.3, 0.27, ["amarillo", "blanco"]);
    const mano = t.nueva();
    t.hoja([[-0.1, 0], [0.1, 0], [0.24, 0.12], [0.27, 0.36], [0.14, 0.5], [0.08, 0.27], [-0.08, 0.27], [-0.14, 0.5], [-0.27, 0.36], [-0.24, 0.12]], { color: "naranja", grosor: 0.05 });
    return { tira, mano };
  });
  const piernas = [0, 1].map(() => {
    const tira = acordeon(t, 5, 0.36, 0.23, ["amarillo", "blanco"]);
    const pie = t.nueva();
    t.hoja(redondeado(-0.27, -0.3, 0.54, 0.78, 0.2), { color: "naranja", grosor: 0.07 });
    return { tira, pie };
  });
  return (pon, lugar, k, s, { mira, salto, alegre, piensa }) => {
    const [kc, kh] = [tramo(k, 0, 0.5), tramo(k, 0.08, 0.6)];
    const sube = cae(k, 0.5, 0.72);
    const llega = suave(tramo(k, 0.56, 0.82));
    const vivo = suave(tramo(k, 0.86, 1));
    const brinca = Math.abs(Math.sin(salto * Math.PI)) * 0.9 * (salto > 0 && salto < 1 ? 1 : 0);
    const bota = vivo * Math.sin(s * 3.1) * 0.035 + brinca;
    const alto = 0.62 * sube;
    const suelo = brinca * 0.92;
    for (const [i, { tira, pie }] of piernas.entries()) {
      const va = suave(tramo(k, 0.36 + i * 0.05, 0.5 + i * 0.05));
      const m = por(lugar, mueve(mezcla(-2.75 + i * 0.8, (i - 0.5) * 0.74, va), 0.06 + suelo + Math.sin(va * Math.PI) * 0.5, mezcla(2.35, 0, va)));
      pon(pie, por(m, giraX(-RECTO)));
      tira(pon, sube < 0.02 ? OCULTA : m, Math.max(0.03, alto + (bota - suelo)));
    }
    // El cuerpo sube con las piernas; la cabeza da un salto y le cae encima.
    const cuerpoEn = por(lugar, mueve(mezcla(-2.35, 0, suave(tramo(k, 0.42, 0.58))), 0.07 + alto + bota, mezcla(1.1, 0, suave(tramo(k, 0.42, 0.58)))));
    armaCaja(pon, cuerpo, cuerpoEn, kc);
    const arco = Math.sin(llega * Math.PI) * 1.5;
    const vuelta = vivo * (mira[0] * 0.42 + Math.sin(s * 0.7) * 0.08);
    const cabezaEn = por(
      lugar,
      mueve(mezcla(1.15, 0, llega), mezcla(0.02, 1.8, llega) + arco + bota * 1.15, mezcla(-0.1, 0, llega)),
      giraY(vuelta + (1 - llega) * -0.12),
      giraX(vivo * (-mira[1] * 0.16 - piensa * 0.12)),
      giraZ(vivo * (Math.sin(s * 1.35) * 0.035 + piensa * 0.14 * Math.sin(s * 3.2))),
    );
    const m = armaCaja(pon, cabeza, cabezaEn, kh);
    const parpadeo = s % 3.7 < 0.13 ? 0.12 : 1;
    const abre = suave(tramo(k, 0.8, 0.9));
    for (const i of [0, 1]) {
      const e = por(m.frente, mueve((i - 0.5) * 0.74 + mira[0] * 0.09 + piensa * 0.08, 0.78 + mira[1] * 0.06 + piensa * 0.09, 0.105));
      pon(ojos[i], alegre > 0.5 ? OCULTA : por(e, talla(abre, abre * parpadeo * (1 - piensa * 0.35), 1)));
      pon(risas[i], alegre > 0.5 ? por(e, mueve(0, -0.06, 0), talla(abre)) : OCULTA);
    }
    pon(boca, por(m.frente, mueve(mira[0] * 0.05, 0.5, 0.105), talla(abre * mezcla(1, 0.55, piensa), abre * mezcla(1, 0.6, piensa) * (1 + alegre * 0.5), 1)));
    pon(antena, por(m.tapa, mueve(0, 0.6, G / 2), giraX(RECTO), giraZ(vivo * Math.sin(s * 3.1 + 1) * 0.12), talla(suave(tramo(k, 0.72, 0.8)), cae(k, 0.72, 0.9), suave(tramo(k, 0.72, 0.8)))));
    for (const [i, { tira, mano }] of brazos.entries()) {
      const lado = i ? 1 : -1;
      const sale = muelle(tramo(k, 0.76, 1) * 1.4, 9, 0.42);
      const saluda = i ? 0.5 + 0.5 * Math.sin(s * 5.2) : 0;
      const baja = i ? mezcla(1.9, 1.05, vivo) - saluda * 0.35 * vivo - alegre * 0.4 : 2.05 + Math.sin(s * 3.1) * 0.08 - alegre * 1.3;
      const hombro = por(cuerpoEn, mueve(lado * 0.67, 0.78, 0), giraZ(-lado * baja));
      const punta = tira(pon, sale < 0.02 ? OCULTA : hombro, 1.05 * sale, lado * (i ? 0.75 : -0.35));
      pon(mano, sale < 0.02 ? OCULTA : por(punta, mueve(0, 0, 0.02), giraZ(i ? Math.sin(s * 5.2 + 0.6) * 0.3 : 0), talla(Math.min(1, sale))));
    }
  };
}

// ---------- 2. La página web: una tarjeta que se abre ----------
export function pagina(t: Taller, i: Imprenta): Modelo {
  const [W, H, F] = [4.3, 3.05, 2.1];
  // Lo que se ve de pie: la ventana del navegador.
  const fondo = t.nueva();
  t.hoja(redondeado(-W / 2, 0, W, H, 0.16), { color: "blanco", dorso: "azul", canto: "blanco", grosor: 0.05 });
  t.hoja([[-W / 2 + 0.02, H - 0.5], [W / 2 - 0.02, H - 0.5], ...redondeado(-W / 2 + 0.02, H - 0.52, W - 0.04, 0.5, 0.14).slice(6, 18)], { color: "azul", m: mueve(0, 0, 0.035), grosor: 0.02 });
  for (const [n, c] of (["rojo", "amarillo", "verde"] as Tinta[]).entries()) t.hoja(disco(-W / 2 + 0.3 + n * 0.25, H - 0.26, 0.085, 16), { color: c, m: mueve(0, 0, 0.06) });
  t.hoja(rect(-0.98, H - 0.4, 2.6, 0.28), { color: "blanco", m: mueve(0, 0, 0.055), grosor: 0.02, estampa: i.en("direccion", -0.98, H - 0.4, 2.6, 0.28) });
  t.hoja(rect(-W / 2 + 0.2, 0.12, W - 0.4, H - 0.78), { color: "celesteClaro", m: mueve(0, 0, 0.03), grosor: 0.02 });
  // La mitad que queda en la mesa.
  const suelo = t.nueva();
  t.hoja(rect(-W / 2, -F, W, F), { color: "blanco", dorso: "azul", canto: "blanco", grosor: 0.05 });
  for (const [x, y, w] of [[-1.85, -0.42, 1.1], [-1.85, -0.66, 0.8]] as const) t.hoja(rect(x, y, w, 0.12), { color: "celesteClaro", m: mueve(0, 0, 0.03), grosor: 0.02 });
  t.hoja(rect(-1.85, -1.75, 3.7, 0.16), { color: "amarilloClaro", m: mueve(0, 0, 0.03), grosor: 0.02 });
  const doblez = t.nueva();
  rayitas(t, -W / 2 + 0.1, W / 2 - 0.1, 0, 0.034);

  /** Un puente: va pegado atrás a la altura `h` y abajo a la distancia `d`. Al abrir la tarjeta se levanta solo. */
  type Puente = { frente: number; techo: number; h: number; d: number; x: number; w: number };
  const puentes: Puente[] = [];
  const puente = (x: number, w: number, h: number, d: number, color: Tinta, dibuja: (t: Taller) => void) => {
    const frente = t.nueva();
    t.hoja(rect(-w / 2, 0, w, h), { color, grosor: G });
    dibuja(t);
    const techo = t.nueva();
    t.hoja(rect(-w / 2, 0, w, d), { color, grosor: G, tono: 1.03 });
    puentes.push({ frente, techo, h, d, x, w });
  };
  // Una foto con cerro y sol, un botón, una fila de productos.
  puente(-0.82, 2.0, 1.62, 0.62, "celeste", (t) => {
    t.hoja(disco(0.52, 1.18, 0.26, 24), { color: "amarillo", m: mueve(0, 0, 0.035) });
    t.hoja([[-1, 0.02], [1, 0.02], [1, 0.5], [0.45, 0.86], [0.1, 0.55], [-0.42, 1.12], [-1, 0.5]], { color: "verde", m: mueve(0, 0, 0.07) });
    t.hoja([[-1, 0.02], [1, 0.02], [1, 0.26], [0.2, 0.42], [-0.5, 0.24], [-1, 0.36]], { color: "verdeHondo", m: mueve(0, 0, 0.105) });
  });
  puente(1.08, 1.35, 1.12, 0.86, "rojo", (t) => {
    t.hoja(rect(-0.5, 0.78, 1.0, 0.13), { color: "blanco", m: mueve(0, 0, 0.035) });
    t.hoja(rect(-0.5, 0.58, 0.72, 0.1), { color: "blanco", m: mueve(0, 0, 0.035) });
    t.hoja(redondeado(-0.5, 0.16, 1.0, 0.3, 0.06), { color: "amarillo", m: mueve(0, 0, 0.045), grosor: 0.05 });
  });
  for (const [n, c] of (["naranja", "verde", "celeste"] as Tinta[]).entries())
    puente(-1.52 + n * 0.86, 0.68, 0.56, 1.36, c, (t) => {
      t.hoja(n === 1 ? disco(0, 0.32, 0.16, 18) : n ? ([[-0.17, 0.17], [0.17, 0.17], [0, 0.48]] as Punto[]) : rect(-0.15, 0.17, 0.3, 0.3), { color: "blanco", m: mueve(0, 0, 0.035) });
      t.hoja(rect(-0.2, 0.06, 0.4, 0.06), { color: "blanco", m: mueve(0, 0, 0.03) });
    });
  const flecha = t.nueva();
  t.hoja([[0, 0], [0.42, -0.42], [0.23, -0.42], [0.34, -0.68], [0.21, -0.73], [0.11, -0.47], [0, -0.6]], { color: "noche", canto: "blanco", grosor: 0.06 });
  const globo = t.nueva();
  t.hoja([...redondeado(-0.52, 0, 1.04, 0.66, 0.2).slice(0, 18), [-0.52, 0.16], [-0.62, -0.18], [-0.2, 0]], { color: "verde", grosor: 0.05 });
  for (const x of [-0.24, 0, 0.24]) t.hoja(disco(x, 0.33, 0.075, 14), { color: "blanco", m: mueve(0, 0, 0.045) });

  return (pon, lugar, k, s, { salto }) => {
    const abre = cae(k, 0.05, 0.72) * (RECTO - 0.1);
    const vivo = suave(tramo(k, 0.86, 1));
    const aqui = por(lugar, mueve(0, 0.04, -0.35), giraY(vivo * Math.sin(s * 0.5) * 0.05 + 0.1));
    // El suelo mira hacia arriba; el fondo parte plano detrás y se para.
    const m = por(aqui, giraX(-RECTO + abre));
    pon(fondo, m);
    pon(suelo, por(aqui, giraX(-RECTO)));
    pon(doblez, por(aqui, giraX(-RECTO), k > 0.7 ? OCULTA : QUIETA));
    puentes.forEach((p, n) => {
      const late = n === 0 && salto > 0 ? 1 + Math.sin(salto * Math.PI) * 0.12 : 1;
      const frente = por(aqui, mueve(p.x, 0.03, p.d), giraX(-RECTO + abre));
      pon(p.frente, por(frente, talla(1, late, 1)));
      // El techo va siempre paralelo al suelo: de la espalda a lo alto del frente.
      pon(p.techo, por(aqui, mueve(p.x, 0.03 + p.h * late * Math.sin(abre), -p.h * late * Math.cos(abre)), giraX(RECTO)));
    });
    // El puntero llega al botón y lo aprieta.
    const ronda = (s * 0.42) % 1;
    const va = suave(tramo(ronda, 0.05, 0.32)) - suave(tramo(ronda, 0.72, 0.98));
    const clic = ronda > 0.42 && ronda < 0.52 ? 0.08 : 0;
    const sale = muelle(tramo(k, 0.78, 1) * 1.2, 8);
    pon(flecha, sale < 0.02 ? OCULTA : por(aqui, mueve(mezcla(2.0, 1.2, va), mezcla(0.95, 0.46, va), 1.42 - clic), giraX(-0.1), talla(sale)));
    pon(globo, sale < 0.02 ? OCULTA : por(aqui, mueve(1.42, 2.42 + Math.sin(s * 1.6) * 0.05 * vivo, 0.75), giraZ(Math.sin(s * 1.9) * 0.05 * vivo), talla(sale * 0.95)));
  };
}

// ---------- 3. La app: un teléfono del que salen los iconos ----------
export function telefono(t: Taller): Modelo {
  const [W, D, H] = [2.15, 3.95, 0.3];
  const cuerpo = caja(
    t,
    [W, H, D],
    "noche",
    {
      tapa(t) {
        t.hoja(redondeado(-W / 2 + 0.12, 0.12, W - 0.24, D - 0.24, 0.16), { color: "blanco", m: mueve(0, 0, 0.03) });
        t.hoja([[-W / 2 + 0.12, 1.62], [W / 2 - 0.12, 1.2], [W / 2 - 0.12, 0.3], [W / 2 - 0.28, 0.12], [-W / 2 + 0.28, 0.12], [-W / 2 + 0.12, 0.3]], { color: "celeste", m: mueve(0, 0, 0.05), grosor: 0.02 });
        t.hoja([[-W / 2 + 0.12, 0.98], [W / 2 - 0.12, 1.36], [W / 2 - 0.12, 0.3], [W / 2 - 0.28, 0.12], [-W / 2 + 0.28, 0.12], [-W / 2 + 0.12, 0.3]], { color: "azul", m: mueve(0, 0, 0.07), grosor: 0.02 });
      },
    },
    "noche",
  );
  type Signo = (t: Taller) => void;
  const z = mueve(0, 0, 0.055);
  const s1: Signo = (t) => t.hoja([[-0.15, -0.11], [-0.03, -0.2], [0, -0.11], [0.15, -0.11], [0.15, 0.13], [-0.15, 0.13]], { color: "blanco", m: z });
  const s2: Signo = (t) => t.hoja([[0, -0.17], [0.19, 0.02], [0.17, 0.13], [0.09, 0.16], [0, 0.09], [-0.09, 0.16], [-0.17, 0.13], [-0.19, 0.02]], { color: "blanco", m: z });
  const s3: Signo = (t) => {
    t.hoja(rect(-0.16, -0.16, 0.32, 0.32), { color: "blanco", m: z });
    t.hoja(rect(-0.16, 0.06, 0.32, 0.1), { color: "rojo", m: mueve(0, 0, 0.08) });
  };
  const s4: Signo = (t) => t.hoja([[0, -0.21], [0.15, 0.03], [0.1, 0.16], [0, 0.2], [-0.1, 0.16], [-0.15, 0.03]], { color: "blanco", m: z, huecos: [[...disco(0, 0.06, 0.055, 10)].reverse()] });
  const s5: Signo = (t) => t.hoja([[-0.16, 0.12], [0.16, 0.12], [0.13, -0.17], [-0.13, -0.17]], { color: "blanco", m: z });
  const s6: Signo = (t) => t.hoja([[-0.09, -0.15], [0.17, 0], [-0.09, 0.15]], { color: "blanco", m: z });
  /** De dónde salen en la pantalla y hasta dónde llegan, contando desde el borde de abajo del teléfono. */
  const FICHAS: [Punto, V3, Tinta, Signo][] = [
    [[-0.5, 3.1], [-1.25, 3.72, 0.75], "verde", s1],
    [[0.02, 3.2], [0.05, 3.85, 1.05], "rojo", s2],
    [[0.5, 3.1], [1.32, 3.62, 0.7], "amarillo", s3],
    [[-0.52, 2.3], [-1.42, 2.5, 1.05], "naranja", s4],
    [[0.5, 2.3], [1.45, 2.36, 0.95], "azul", s6],
    [[0, 2.55], [0.02, 2.62, 1.0], "celeste", s5],
  ];
  const fichas = FICHAS.map(([de, a, c, signo], n) => {
    const p = t.nueva();
    t.hoja(redondeado(-0.36, -0.36, 0.72, 0.72, 0.17), { color: c, grosor: 0.09 });
    t.base = escala(1.2);
    signo(t);
    return { p, de, a, n, tira: acordeon(t, 7, 0.2, 0.3, ["blanco", "celesteClaro"]) };
  });
  const aviso = t.nueva();
  t.hoja(redondeado(-0.92, -0.24, 1.84, 0.48, 0.12), { color: "blanco", grosor: 0.05 });
  t.hoja(disco(-0.64, 0, 0.13, 18), { color: "verde", m: mueve(0, 0, 0.04) });
  t.hoja(rect(-0.4, 0.04, 0.95, 0.08), { color: "azul", m: mueve(0, 0, 0.035) });
  t.hoja(rect(-0.4, -0.11, 0.66, 0.07), { color: "celeste", m: mueve(0, 0, 0.035) });
  const apoyo = t.nueva();
  t.hoja([[-0.5, 0], [0.5, 0], [0.34, 2.1], [-0.34, 2.1]], { color: "azul", dorso: "blanco" });
  return (pon, lugar, k, s, { mira, salto }) => {
    const para = cae(k, 0.52, 0.8);
    const vivo = suave(tramo(k, 0.88, 1));
    const brinca = salto > 0 && salto < 1 ? Math.sin(salto * Math.PI) * 0.5 : 0;
    // Acostado en la mesa con la pantalla hacia arriba; después se para sobre su borde.
    const eje = por(lugar, mueve(0, brinca, mezcla(D / 2 - 0.3, 0.5, para)), giraY(vivo * (Math.sin(s * 0.6) * 0.16 + mira[0] * 0.3)), giraX(para * (RECTO - 0.2)), mueve(0, 0, -D / 2));
    // La tapa abre desde atrás: al pararse, la pantalla queda de frente.
    const m = armaCaja(pon, cuerpo, eje, tramo(k, 0, 0.56));
    pon(apoyo, para < 0.05 ? OCULTA : por(eje, mueve(0, 0, -D / 2 + 0.2 + 2.1), giraX(-0.5 * para + Math.PI / 2 + RECTO)));
    for (const f of fichas) {
      const sale = muelle(tramo(k, 0.74 + f.n * 0.018, 1.02) * 1.5, 9, 0.4);
      const l = sale * (1 + vivo * 0.06 * Math.sin(s * 1.7 + f.n * 1.3));
      // En la tapa, «arriba» del teléfono es hacia el borde de atrás: está de cabeza.
      const [p, q]: V3[] = [[-f.de[0], D - f.de[1], 0.08], [-f.a[0], D - f.a[1], f.a[2]]];
      const en: V3 = [mezcla(p[0], q[0], l), mezcla(p[1], q[1], l), mezcla(p[2], q[2], l)];
      pon(f.p, k < 0.56 ? OCULTA : por(m.tapa, mueve(...en), giraZ(Math.PI + vivo * Math.sin(s * 1.3 + f.n) * 0.07), giraY(f.a[0] * 0.16 * sale), giraX(-(f.a[1] - 3) * 0.14 * sale), talla(mezcla(0.58, 1, entre(l)))));
      f.tira(pon, k < 0.74 ? OCULTA : por(m.tapa, hacia(p, en, [1, 0, 0])), Math.max(0.01, Math.hypot(...resta(en, p)) - 0.05));
    }
    const llega = muelle(tramo(k, 0.86, 1.05) * 1.4, 8);
    pon(aviso, llega < 0.02 ? OCULTA : por(m.tapa, mueve(0.18, D - 1.5, 0.25 + 0.95 * llega + Math.sin(s * 1.5) * 0.05), giraZ(Math.PI + Math.sin(s * 1.1) * 0.03), talla(llega)));
  };
}

// ---------- 4. Los Reels: un flipbook que no para ----------
export const CUADROS = 10;
export function flipbook(t: Taller, i: Imprenta): Modelo {
  const [W, H] = [2.15, 3.55];
  // Una carpa de cartulina: frente, espalda y la lengüeta que la cierra abajo.
  const frente = t.nueva();
  t.hoja(rect(-W / 2 - 0.12, -H - 0.12, W + 0.24, H + 0.12), { color: "rojo", dorso: "blanco", canto: "blanco", grosor: 0.05 });
  const espalda = t.nueva();
  t.hoja(rect(-W / 2 - 0.12, -H - 0.12, W + 0.24, H + 0.12), { color: "rojoHondo", dorso: "blanco", canto: "blanco", grosor: 0.05 });
  rayitas(t, -W / 2, W / 2, -0.03, -0.034);
  const piso = t.nueva();
  t.hoja(rect(-W / 2 - 0.12, 0, W + 0.24, 1.9), { color: "rojo", dorso: "blanco", canto: "blanco", grosor: 0.04 });
  rayitas(t, -W / 2, W / 2, 0.03, -0.03);
  const hojas = Array.from({ length: CUADROS }, (_, n) => {
    const p = t.nueva();
    t.hoja(rect(-W / 2, -H + 0.06, W, H - 0.16), { color: "blanco", grosor: 0.012, estampa: i.en(`cuadro${n}`, -W / 2, -H + 0.06, W, H - 0.16) });
    return p;
  });
  const taco = t.nueva();
  t.hoja(rect(-W / 2, -H + 0.04, W, H - 0.14), { color: "blanco", grosor: 0.12, canto: "celesteClaro" });
  const anillas = t.nueva();
  for (let n = 0; n < 9; n++) {
    const x = -W / 2 + 0.16 + n * ((W - 0.32) / 8);
    const aro = Array.from({ length: 9 }, (_, j): V3 => [x, Math.cos((j / 8) * TAU) * 0.16, Math.sin((j / 8) * TAU) * 0.2]);
    for (let j = 0; j < 8; j++) t.cara([aro[j], [aro[j][0] + 0.06, aro[j][1], aro[j][2]], [aro[j + 1][0] + 0.06, aro[j + 1][1], aro[j + 1][2]], aro[j + 1]], "azul");
  }
  const play = t.nueva();
  t.hoja(disco(0, 0, 0.42, 30), { color: "amarillo", grosor: 0.07 });
  t.hoja([[-0.13, -0.2], [0.24, 0], [-0.13, 0.2]], { color: "noche", m: mueve(0, 0, 0.055) });
  const corazones = [0, 1, 2].map((n) => {
    const p = t.nueva();
    t.hoja([[0, -0.27], [0.3, 0.03], [0.27, 0.2], [0.14, 0.25], [0, 0.14], [-0.14, 0.25], [-0.27, 0.2], [-0.3, 0.03]], { color: (["rojo", "naranja", "rojo"] as Tinta[])[n], grosor: 0.05 });
    return p;
  });
  return (pon, lugar, k, s, { mira, salto }) => {
    const ABRE = 0.36;
    const sube = cae(k, 0.08, 0.66);
    const vivo = suave(tramo(k, 0.86, 1));
    const cima = Math.cos(ABRE) * H * sube;
    const aqui = por(lugar, giraY(0.22 + vivo * (Math.sin(s * 0.55) * 0.07 + mira[0] * 0.2)));
    // Plana, la carpa está abierta en la mesa; al armarse, el lomo sube y las dos caras se paran.
    const lomo = por(aqui, mueve(0, cima + 0.09, mezcla(-0.4, 0, sube)));
    const inclina = mezcla(RECTO, ABRE, sube);
    const cara = por(lomo, giraX(-inclina));
    pon(frente, cara);
    const detras = por(lomo, giraY(Math.PI), giraX(-inclina));
    pon(espalda, detras);
    pon(piso, por(detras, mueve(0, -H - 0.12, 0), giraX(Math.PI), giraX(-(RECTO + ABRE) * suave(tramo(k, 0.2, 0.7)))));
    const llegan = suave(tramo(k, 0.5, 0.74));
    const sobre = por(cara, mueve(0, 0, 0.1 + (1 - llegan) * 3), giraZ((1 - llegan) * 0.7));
    const hay = k > 0.5;
    pon(taco, hay ? sobre : OCULTA);
    pon(anillas, k > 0.72 ? por(lomo, talla(1, suave(tramo(k, 0.72, 0.82)), 1)) : OCULTA);
    // Las hojas pasan de a una por encima del lomo; más rápido si se toca.
    const ritmo = 3.4;
    const n = Math.max(0, s * ritmo + salto * 6) * vivo;
    const [va, f] = [Math.floor(n), n - Math.floor(n)];
    hojas.forEach((p, j) => {
      const turno = (((j - va) % CUADROS) + CUADROS) % CUADROS;
      if (!hay || turno > 3) return pon(p, OCULTA);
      if (turno) return pon(p, por(sobre, mueve(0, 0, 0.075 - turno * 0.012)));
      const g = suave(f) * (TAU / 2 - ABRE * 2 + 0.2) + Math.sin(f * Math.PI) * 0.15;
      pon(p, por(lomo, giraX(-ABRE - g), mueve(0, 0, 0.18 - f * 0.05)));
    });
    const sale = muelle(tramo(k, 0.84, 1.02) * 1.4, 8);
    pon(play, sale < 0.02 ? OCULTA : por(aqui, mueve(-1.35, 0.6 + Math.sin(s * 1.8) * 0.04, 1.75), giraY(0.15), talla(sale * (1 + 0.06 * Math.sin(s * 4)))));
    corazones.forEach((p, j) => {
      const u = (s * 0.32 + j / 3) % 1;
      const e = Math.sin(u * Math.PI) * vivo;
      pon(p, e < 0.03 ? OCULTA : por(aqui, mueve(1.45 + Math.sin(u * 7 + j * 2) * 0.16, 1.0 + u * 2.4, 0.9 - j * 0.15), giraZ(Math.sin(u * 9 + j) * 0.3), talla(e * 0.95)));
    });
  };
}

// ---------- 5. El video: un teatro de papel ----------
export function teatro(t: Taller): Modelo {
  const [W, H, D] = [4.1, 2.75, 1.35];
  const cuerpo = caja(t, [W, H, D], "verde", {
    atras(t) {
      // El telón de fondo va por dentro: es lo que se ve en la función.
      t.hoja(rect(-W / 2 + 0.05, 0.05, W - 0.1, H - 0.1), { color: "celeste", m: mueve(0, 0, -0.04) });
    },
  });
  const cerros = [0, 1].map((n) => {
    const p = t.nueva();
    const cima: Punto[] = Array.from({ length: 9 }, (_, j) => [-W / 2 + 0.1 + (j / 8) * (W - 0.2), (n ? 0.62 : 1.02) + 0.24 * Math.sin(j * 1.7 + n * 2.2) + 0.12 * Math.cos(j * 2.9)]);
    t.hoja([[-W / 2 + 0.1, 0], [W / 2 - 0.1, 0], ...[...cima].reverse()], { color: n ? "verde" : "azul", grosor: 0.04 });
    return p;
  });
  const sol = t.nueva();
  t.hoja(disco(0, 0, 0.5, 30), { color: "amarillo", grosor: 0.05 });
  for (let j = 0; j < 12; j++) t.hoja([[-0.08, 0.56], [0.08, 0.56], [0, 0.78]], { color: "naranja", m: giraZ((j / 12) * TAU), grosor: 0.03 });
  // La boca del escenario, con su cenefa.
  const boca = t.nueva();
  const [mw, mh] = [W + 0.5, H + 0.55];
  t.hoja(redondeado(-mw / 2, 0, mw, mh, 0.12), { color: "blanco", dorso: "blanco", grosor: 0.07, huecos: [[...redondeado(-W / 2 + 0.28, 0.42, W - 0.56, H - 0.62, 0.22)].reverse()] });
  const CENEFA: Tinta[] = ["rojo", "amarillo", "azul", "verde", "naranja", "celeste"];
  for (let j = 0; j < 13; j++) t.hoja([[-0.15, 0], [0.15, 0], [0, -0.3]], { color: CENEFA[j % 6], m: mueve(-mw / 2 + 0.27 + j * ((mw - 0.54) / 12), mh - 0.14, 0.055) });
  t.hoja(rect(-mw / 2 + 0.1, mh - 0.18, mw - 0.2, 0.08), { color: "azul", m: mueve(0, 0, 0.075) });
  t.hoja(redondeado(-W / 2 + 0.28, 0.15, W - 0.56, 0.12, 0.05), { color: "celesteClaro", m: mueve(0, 0, 0.05), grosor: 0.03 });
  const PL = 7;
  const telones = [-1, 1].map((lado) => ({ lado, tablas: Array.from({ length: PL }, (_, j) => {
    const p = t.nueva();
    t.hoja(rect(0, 0, 0.36, H - 0.42), { color: j % 2 ? "rojo" : "rojoHondo", grosor: 0.015, tono: j % 2 ? 1 : 1.25 });
    return p;
  }) }));
  const avance = t.nueva();
  t.hoja(rect(0, -0.06, 1, 0.12), { color: "rojo", grosor: 0.04 });
  const perilla = t.nueva();
  t.hoja(disco(0, 0, 0.14, 20), { color: "amarillo", grosor: 0.07 });
  const play = t.nueva();
  t.hoja(disco(0, 0, 0.55, 34), { color: "amarillo", grosor: 0.08 });
  t.hoja([[-0.17, -0.27], [0.32, 0], [-0.17, 0.27]], { color: "noche", m: mueve(0, 0, 0.06) });
  const barco = t.nueva();
  t.hoja([[-0.42, 0.14], [0.42, 0.14], [0.27, -0.08], [-0.27, -0.08]], { color: "naranja", grosor: 0.05 });
  t.hoja([[-0.03, 0.14], [0.32, 0.18], [-0.03, 0.66]], { color: "blanco", grosor: 0.03 });
  t.hoja([[-0.08, 0.16], [-0.08, 0.52], [-0.3, 0.18]], { color: "rojo", grosor: 0.03 });
  return (pon, lugar, k, s, { mira, salto }) => {
    const vivo = suave(tramo(k, 0.86, 1));
    const aqui = por(lugar, mueve(0, salto > 0 && salto < 1 ? Math.sin(salto * Math.PI) * 0.35 : 0, -0.25), giraY(vivo * (Math.sin(s * 0.5) * 0.07 + mira[0] * 0.22) + 0.06));
    armaCaja(pon, cuerpo, aqui, tramo(k, 0.02, 0.6));
    // Por delante no lleva pared: ahí va la boca del escenario.
    pon(cuerpo.caras.frente, OCULTA);
    const alza = cae(k, 0.46, 0.72);
    pon(boca, por(aqui, mueve(0, 0.02, D / 2 + mezcla(0.6, 0.06, alza)), giraX((1 - alza) * RECTO), por(QUIETA, mueve(0, 0, 0.02))));
    const dentro = tramo(k, 0.5, 0.78);
    pon(sol, dentro < 0.02 ? OCULTA : por(aqui, mueve(0.8, mezcla(-0.4, 1.62, suave(tramo(k, 0.8, 0.98))) + vivo * Math.sin(s * 0.8) * 0.05, -D / 2 + 0.2), giraZ(s * 0.3)));
    cerros.forEach((p, n) => pon(p, por(aqui, mueve(0, 0.03, -D / 2 + 0.38 + n * 0.34), giraX((cae(k, 0.5 + n * 0.08, 0.74 + n * 0.08) - 1) * RECTO))));
    const nave = (s * 0.055) % 1;
    pon(barco, dentro < 0.9 ? OCULTA : por(aqui, mueve(mezcla(-1.5, 1.5, nave), 0.5 + Math.sin(s * 1.9) * 0.05, -D / 2 + 1.02), giraZ(Math.sin(s * 1.6) * 0.09), talla(vivo)));
    // Las cortinas se recogen a los lados.
    const abre = suave(tramo(k, 0.78, 0.98)) * (1 - 0.12 * Math.max(0, Math.sin(s * 0.7)));
    for (const { lado, tablas } of telones) {
      const llega = mezcla(1.88, 0.5, abre) / PL;
      const a = Math.acos(entre(llega / 0.36, 0, 1));
      let x = lado * (W / 2 - 0.14);
      tablas.forEach((p, j) => {
        const g = j % 2 ? -a : a;
        pon(p, k < 0.6 ? OCULTA : por(aqui, mueve(x, 0.36, D / 2 - 0.22 + (j % 2 ? -1 : 0) * Math.sin(a) * 0.36), giraY(lado > 0 ? Math.PI + g : -g), talla(1, cae(k, 0.6, 0.76), 1)));
        x -= lado * llega;
      });
    }
    const corre = (s * 0.055) % 1;
    const [x0, largo] = [-W / 2 + 0.28, W - 0.56];
    const enBoca = por(aqui, mueve(0, 0.02, D / 2 + 0.16));
    pon(avance, k < 0.8 ? OCULTA : por(enBoca, mueve(x0, 0.21, 0), talla(Math.max(0.02, largo * corre * vivo), 1, 1)));
    pon(perilla, k < 0.8 ? OCULTA : por(enBoca, mueve(x0 + largo * corre * vivo, 0.21, 0.04), talla(suave(tramo(k, 0.8, 0.9)))));
    const sale = muelle(tramo(k, 0.86, 1.02) * 1.4, 8);
    pon(play, sale < 0.02 ? OCULTA : por(enBoca, mueve(-W / 2 + 0.05, mh - 0.02, 0.25), giraZ(Math.sin(s * 1.4) * 0.08), talla(sale * (1 + 0.04 * Math.sin(s * 4)))));
  };
}

// ---------- 6. Lo que se te ocurra: una ampolleta de papel nido de abeja ----------
export function ampolleta(t: Taller): Modelo {
  const HOJAS = 30;
  const perfil: Punto[] = [[0, 0.55], [0.44, 0.55], [0.47, 0.78], [0.56, 1.02], [0.76, 1.28], [1.02, 1.56], [1.2, 1.9], [1.24, 2.24], [1.17, 2.58], [0.98, 2.88], [0.7, 3.1], [0.36, 3.22], [0, 3.26]];
  const C: Tinta[] = ["amarillo", "amarilloClaro", "amarillo", "naranjaClaro"];
  const hojas = Array.from({ length: HOJAS }, (_, n) => {
    const p = t.nueva();
    // Cada hoja lleva sus celdas marcadas, como el papel de las bolas de fiesta.
    t.hoja(perfil, { color: C[n % 4], grosor: 0.012, clase: "farol", canto: "amarilloClaro" });
    return p;
  });
  const rosca = t.nueva();
  tubo(t, 0.44, 0.44, 0.14, 0.24, "azul");
  for (let n = 0; n < 3; n++) {
    tubo(t, 0.44, 0.5, 0.24 + n * 0.12, 0.3 + n * 0.12, "celeste");
    tubo(t, 0.5, 0.44, 0.3 + n * 0.12, 0.36 + n * 0.12, "azul");
  }
  t.hoja(disco(0, 0, 0.44, 14), { color: "azulHondo", m: por(mueve(0, 0.14, 0), giraX(RECTO)), grosor: 0.02 });
  tubo(t, 0.2, 0.4, 0, 0.14, "noche");
  const plancha = t.nueva();
  t.hoja(rect(-1.9, -1.5, 3.8, 3), { color: "naranja", dorso: "blanco", canto: "blanco", grosor: 0.05 });
  const RAYOS = 11;
  const rayos = Array.from({ length: RAYOS }, (_, n) => {
    const p = t.nueva();
    t.hoja([[-0.09, 0], [0.09, 0], [0.05, n % 2 ? 0.42 : 0.62], [-0.05, n % 2 ? 0.42 : 0.62]], { color: n % 2 ? "rojo" : "naranja", grosor: 0.04 });
    return p;
  });
  const papeles = Array.from({ length: 7 }, (_, n) => {
    const p = t.nueva();
    const c = (["rojo", "azul", "verde", "celeste", "naranja", "blanco", "amarillo"] as Tinta[])[n];
    t.hoja(n % 3 === 0 ? ([[-0.17, -0.13], [0.17, -0.13], [0, 0.2]] as Punto[]) : n % 3 === 1 ? rect(-0.14, -0.14, 0.28, 0.28) : disco(0, 0, 0.15, 16), { color: c, grosor: 0.04 });
    return p;
  });
  return (pon, lugar, k, s, { mira, salto }) => {
    const para = cae(k, 0.2, 0.55);
    const abre = suave(tramo(k, 0.42, 0.9));
    const vivo = suave(tramo(k, 0.88, 1));
    const flota = vivo * (0.12 + Math.sin(s * 1.5) * 0.06) + (salto > 0 && salto < 1 ? Math.sin(salto * Math.PI) * 0.7 : 0);
    pon(plancha, por(lugar, mueve(0.05, 0.03, 0.1), giraY(0.08), giraX(-RECTO)));
    const eje = por(lugar, mueve(mezcla(-0.45, 0, para), 0.08 + flota, mezcla(1.5, 0, para)), giraY(vivo * (s * 0.35 + mira[0] * 0.5 + salto * 3)), giraX(-(1 - para) * RECTO), giraZ(vivo * Math.sin(s * 1.1) * 0.05));
    pon(rosca, por(eje, talla(mezcla(0.05, 1, suave(tramo(k, 0.3, 0.6))), 1, mezcla(0.05, 1, suave(tramo(k, 0.3, 0.6))))));
    hojas.forEach((p, n) => pon(p, por(eje, giraY(-(n / HOJAS) * TAU * abre - (1 - abre) * n * 0.004), mueve(0, 0, (1 - abre) * n * 0.004))));
    const centro = aplica(por(lugar, mueve(0, 0.08 + flota, 0)), [0, 2.1, 0]);
    const brilla = muelle(tramo(k, 0.84, 1.02) * 1.3, 8);
    rayos.forEach((p, n) => {
      const a = mezcla(-2.05, 2.05, n / (RAYOS - 1));
      const r = 1.55 + 0.1 * Math.sin(s * 3 + n * 1.1);
      pon(p, brilla < 0.02 ? OCULTA : por(mueve(...centro), giraX(-0.12), giraZ(-a), mueve(0, r * mezcla(0.7, 1, brilla), 0), talla(brilla)));
    });
    papeles.forEach((p, n) => {
      const a = s * 0.5 + (n / papeles.length) * TAU;
      pon(p, vivo < 0.02 ? OCULTA : por(mueve(centro[0] + Math.cos(a) * 2.05, centro[1] - 0.5 + Math.sin(a * 2 + n) * 0.5, centro[2] + Math.sin(a) * 1.5), giraY(s * 1.1 + n), giraX(s * 0.9 + n * 2), talla(vivo)));
    });
  };
}
