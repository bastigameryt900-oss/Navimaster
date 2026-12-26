import { A, BOLA, gajosDelLogo, TRAZO_GAJO } from "@/lib/logo";
import { COLORES, NOCHE } from "@/lib/paleta";
import { azarDe, entre, giraX, giraY, giraZ, mezcla, mueve, muelle, por, suave, TAU, tramo, type Afin, type Punto, type V3 } from "./cuentas";
import { acordeon, hacia, OCULTA } from "./modelos";
import type { Caja } from "./pincel";
import { terminar } from "./solo";
import { disco, rect, redondeado, Taller, type Tinta } from "./taller";

/** La caja: ancho, alto y fondo. */
const [W, H, D] = [3.5, 1.72, 2.3];
const G = 0.05;
const RECTO = Math.PI / 2;
const talla = (k: number): Afin => [Math.max(1e-4, k), 0, 0, 0, 0, Math.max(1e-4, k), 0, 0, 0, 0, Math.max(1e-4, k), 0];
const [LADO_ETIQUETA, ANCHO, ALTO] = [512, 1024, 1024];

/** Lo que va impreso: la etiqueta con el logo y la portada de la app en la pantalla. */
function impresos() {
  const lienzo = Object.assign(document.createElement("canvas"), { width: ANCHO, height: ALTO });
  const c = lienzo.getContext("2d")!;
  c.fillStyle = "#fbfbff";
  c.fillRect(0, 0, ANCHO, ALTO);
  c.lineJoin = c.lineCap = "round";
  const logo = (x: number, y: number, lado: number, color: string) => {
    c.save();
    c.translate(x, y);
    c.scale(lado / 100, lado / 100);
    for (const g of gajosDelLogo()) {
      c.fillStyle = c.strokeStyle = COLORES[g.color];
      c.lineWidth = TRAZO_GAJO;
      const p = new Path2D(g.d);
      c.fill(p);
      c.stroke(p);
    }
    c.strokeStyle = color;
    c.lineWidth = A.trazo;
    c.stroke(new Path2D(A.d));
    c.fillStyle = COLORES.amarillo;
    c.beginPath();
    c.arc(BOLA.x, BOLA.y, BOLA.r, 0, 7);
    c.fill();
    c.restore();
  };
  logo(36, 36, LADO_ETIQUETA - 72, NOCHE);
  // La pantalla: el título, el botón y las tres tarjetas de los servicios.
  const x0 = LADO_ETIQUETA;
  c.fillStyle = COLORES.azul;
  c.fillRect(x0, 0, 512, 1024);
  c.fillStyle = COLORES.amarillo;
  c.beginPath();
  c.moveTo(x0, 1024);
  for (let i = 0; i <= 64; i++) c.lineTo(x0 + i * 8, 560 + Math.sin((i / 64) * TAU * 1.5) * 22);
  c.lineTo(x0 + 512, 1024);
  c.fill();
  // El anillo lleva los seis colores: va sobre blanco para que no se pierda ninguno.
  c.fillStyle = "#fff";
  c.beginPath();
  c.arc(x0 + 256, 288, 196, 0, 7);
  c.fill();
  logo(x0 + 78, 110, 356, NOCHE);
  const ficha = (x: number, y: number, w: number, h: number, color: string, r = 26) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x0 + x, y, w, h, r);
    c.fill();
  };
  ficha(48, 520, 416, 96, "#fff", 34);
  ficha(84, 556, 220, 24, NOCHE, 12);
  ficha(388, 542, 52, 52, COLORES.verde, 26);
  for (const [i, color] of [COLORES.rojo, COLORES.verde, COLORES.celeste].entries()) {
    ficha(48, 654 + i * 116, 416, 96, "#fff", 28);
    ficha(66, 672 + i * 116, 60, 60, color, 18);
    ficha(150, 682 + i * 116, 200 - i * 26, 18, NOCHE, 9);
    ficha(150, 710 + i * 116, 128 + i * 20, 14, COLORES.celeste, 7);
  }
  return lienzo;
}
/** Un trozo de la hoja impresa, puesto sobre un rectángulo. */
const trozo =
  (u: [number, number, number, number], r: [number, number, number, number]) =>
  ([x, y]: Punto): Punto => [(u[0] + ((x - r[0]) / r[2]) * u[2]) / ANCHO, 1 - (u[1] + (1 - (y - r[1]) / r[3]) * u[3]) / ALTO];

const caida = (t: number) => (t < 0.45 ? 8 * (1 - (t / 0.45) ** 2) : t < 0.86 ? 0.8 * Math.sin(((t - 0.45) / 0.41) * Math.PI) : t < 1.08 ? 0.18 * Math.sin(((t - 0.86) / 0.22) * Math.PI) : 0);
/** Cuándo se abre, contando desde que cae. */
export const ABRE = 1.65;

/** Llega una encomienda: cae, se remece, se abre de golpe y sale un teléfono con la app. */
export function encomienda() {
  const t = new Taller();
  const a = azarDe(7);
  const base = t.nueva();
  t.hoja(rect(-W / 2, -D / 2, W, D), { color: "blanco", grosor: G, m: giraX(RECTO) });
  // Las cuatro paredes: azules por fuera, blancas por dentro.
  const pared = (ancho: number, encima?: () => void) => {
    const p = t.nueva();
    t.hoja(rect(-ancho / 2, 0, ancho, H), { color: "azul", dorso: "celesteClaro", canto: "blanco", grosor: G });
    encima?.();
    return p;
  };
  const cinta = (ancho: number) => {
    t.hoja(rect(-0.17, 0, 0.34, H), { color: "amarillo", m: mueve(0, 0, 0.035), grosor: 0.012 });
    return ancho;
  };
  const LADO = 1.06;
  const frente = pared(W, () => {
    t.hoja(rect(-LADO / 2, 0.2, LADO, LADO), { color: "blanco", m: por(mueve(-0.86, 0, 0.045), giraZ(-0.05)), grosor: 0.02, estampa: trozo([0, 0, 512, 512], [-LADO / 2, 0.2, LADO, LADO]) });
    // «Este lado hacia arriba»: dos flechas y la línea del suelo.
    for (const x of [0.62, 1.1]) t.hoja([[x - 0.07, 0.42], [x + 0.07, 0.42], [x + 0.07, 0.86], [x + 0.19, 0.86], [x, 1.14], [x - 0.19, 0.86], [x - 0.07, 0.86]], { color: "blanco", m: mueve(0, 0, 0.035), grosor: 0.012 });
    t.hoja(rect(0.38, 0.28, 0.96, 0.07), { color: "blanco", m: mueve(0, 0, 0.035), grosor: 0.012 });
  });
  const atras = pared(W);
  const [der, izq] = [pared(D, () => cinta(D)), pared(D, () => cinta(D))];
  // Las tapas. La de atrás lleva la cinta que las tenía cerradas.
  const tapa = (ancho: number, largo: number, encima?: () => void) => {
    const p = t.nueva();
    const s = 0.05;
    t.hoja([[-ancho / 2, 0], [ancho / 2, 0], [ancho / 2 - s, largo], [-ancho / 2 + s, largo]], { color: "azul", dorso: "celesteClaro", canto: "blanco", grosor: G });
    encima?.();
    return p;
  };
  const corta = D / 2 - 0.02;
  const tapas = [
    { p: tapa(D, W * 0.32), gira: RECTO, lejos: W / 2, tarda: 0.1, alto: 0, hasta: 112 },
    { p: tapa(D, W * 0.32), gira: -RECTO, lejos: W / 2, tarda: 0.13, alto: 0, hasta: 108 },
    { p: tapa(W, corta), gira: 0, lejos: D / 2, tarda: 0, alto: G, hasta: 98 },
    { p: tapa(W, corta, () => t.hoja(rect(-W / 2, corta - 0.17, W, 0.34), { color: "amarillo", m: mueve(0, 0, 0.035), grosor: 0.012 })), gira: Math.PI, lejos: D / 2, tarda: 0.04, alto: G, hasta: 62 },
  ];
  // El papel que protege lo de adentro.
  const relleno = Array.from({ length: 12 }, (_, i) => {
    const p = t.nueva();
    const [w, h] = [a.de(0.34, 0.5), a.de(0.5, 0.85)];
    t.hoja([[-w * 0.7, -0.5], [w * 0.7, -0.5], [w, h * 0.5], [w * 0.25, h], [-w * 0.3, h * 0.72], [-w, h * 0.9]], { color: (["blanco", "celesteClaro", "amarilloClaro"] as Tinta[])[i % 3], grosor: 0.02 });
    const ang = (i / 12) * TAU;
    return { p, x: Math.cos(ang) * W * 0.36, z: Math.sin(ang) * D * 0.31, ang, tarda: a.de(0, 0.18), tuerce: a.de(-0.35, 0.35) };
  });
  // El teléfono.
  const [TW, TH] = [2.02, 4.05];
  const fono = t.nueva();
  t.hoja(redondeado(-TW / 2, 0, TW, TH, 0.28, 7), { color: "noche", grosor: 0.24, canto: "azulHondo" });
  const m = 0.1;
  t.hoja(redondeado(-TW / 2 + m, m, TW - m * 2, TH - m * 2, 0.2, 7), { color: "blanco", m: mueve(0, 0, 0.13), grosor: 0.02, estampa: trozo([512, 0, 512, 1024], [-TW / 2 + m, m, TW - m * 2, TH - m * 2]) });
  t.hoja(redondeado(-0.27, TH - 0.33, 0.54, 0.13, 0.065, 5), { color: "noche", m: mueve(0, 0, 0.155), grosor: 0.02 });
  // Lo que se puede hacer con la app: un resorte y un recorte para cada cosa.
  type Dibujo = () => void;
  const z = mueve(0, 0, 0.055);
  const globo: Dibujo = () => {
    t.hoja([[-0.24, -0.12], [-0.12, -0.12], [-0.17, -0.27], [0.03, -0.12], [0.24, -0.12], [0.24, 0.2], [-0.24, 0.2]], { color: "blanco", m: z });
    for (const x of [-0.12, 0, 0.12]) t.hoja(disco(x, 0.04, 0.035, 10), { color: "verde", m: mueve(0, 0, 0.08), grosor: 0.01 });
  };
  const precio: Dibujo = () => t.hoja([[-0.25, 0.02], [0, 0.25], [0.24, 0.24], [0.25, 0], [0.02, -0.25]], { color: "blanco", m: z, huecos: [[...disco(0.13, 0.12, 0.05, 12)].reverse()] });
  const corazon: Dibujo = () => t.hoja([[0, -0.24], [0.25, 0.02], [0.24, 0.16], [0.13, 0.22], [0, 0.12], [-0.13, 0.22], [-0.24, 0.16], [-0.25, 0.02]], { color: "blanco", m: z });
  const campana: Dibujo = () => {
    t.hoja([[-0.23, -0.12], [0.23, -0.12], [0.16, -0.02], [0.13, 0.15], [0, 0.24], [-0.13, 0.15], [-0.16, -0.02]], { color: "blanco", m: z });
    t.hoja(disco(0, -0.18, 0.055, 12), { color: "blanco", m: z });
  };
  const FICHAS: { color: Tinta; dibujo: Dibujo; de: V3; a: V3 }[] = [
    { color: "verde", dibujo: globo, de: [-0.7, 3.0, 0], a: [-1.78, 3.75, 0.5] },
    { color: "rojo", dibujo: corazon, de: [0.75, 3.2, 0], a: [1.76, 4.0, 0.35] },
    { color: "amarillo", dibujo: precio, de: [0.8, 2.3, 0], a: [1.95, 2.66, 0.7] },
    { color: "celeste", dibujo: campana, de: [-0.8, 2.2, 0], a: [-1.98, 2.4, 0.75] },
  ];
  const fichas = FICHAS.map((f, i) => {
    const p = t.nueva();
    t.hoja(redondeado(-0.42, -0.42, 0.84, 0.84, 0.2, 6), { color: f.color, grosor: 0.09 });
    f.dibujo();
    return { ...f, i, p, tira: acordeon(t, 8, 0.2, 0.28, ["blanco", "celesteClaro"]) };
  });
  // Papelitos que saltan al abrirse y quedan en el suelo.
  const papeles = Array.from({ length: 26 }, (_, i) => {
    const p = t.nueva();
    const c = (["rojo", "azul", "verde", "celeste", "blanco", "amarillo"] as Tinta[])[i % 6];
    t.hoja(i % 3 === 0 ? disco(0, 0, 0.1, 12) : i % 3 === 1 ? rect(-0.09, -0.09, 0.18, 0.18) : [[-0.12, -0.09], [0.12, -0.09], [0, 0.13]], { color: c, grosor: 0.02 });
    const ang = a.de(0, TAU);
    return { p, vx: Math.cos(ang) * a.de(1.1, 2.7), vz: Math.sin(ang) * a.de(0.5, 1.6) + 0.5, vy: a.de(6.2, 10.5), g: a.de(3, 9), f: a.de(0, 6) };
  });
  const { figura, matrices, pon } = terminar(t);
  const caja: Caja = { centro: [0, 2.6, 0], mide: [8.4, 7, 6] };

  return {
    figura,
    caja,
    imprime: impresos,
    /** `llego` son los segundos desde que cayó; `salto` va de 0 a 1 cuando lo tocan, y `mira` sigue al puntero. */
    mover(llego: number, s: number, salto: number, mira: number) {
      const y = caida(llego);
      const nervios = tramo(llego, 1.08, 1.2) * (1 - tramo(llego, ABRE - 0.06, ABRE + 0.1));
      const lugar = por(mueve(0, y + Math.abs(Math.sin(llego * 26)) * 0.07 * nervios, 0), giraY(-0.34 + mira * 0.05), giraZ(Math.sin(llego * 34) * 0.035 * nervios + (y > 1 ? -0.12 * (y / 8) : 0)));
      pon(base, por(lugar, mueve(0, G / 2, 0)));
      const lado = (gira: number, lejos: number) => por(lugar, giraY(gira), mueve(0, 0, lejos - G / 2));
      pon(frente, lado(0, D / 2));
      pon(atras, lado(Math.PI, D / 2));
      pon(der, lado(RECTO, W / 2));
      pon(izq, lado(-RECTO, W / 2));
      const abierto = (tarda: number) => muelle(Math.max(0, llego - ABRE - tarda) * 1.05, 9.5, 0.42);
      for (const x of tapas) {
        const k = abierto(x.tarda);
        const late = Math.sin(s * 1.7 + x.gira) * 0.02 * tramo(llego, ABRE + 1, ABRE + 2);
        pon(x.p, por(lado(x.gira, x.lejos), mueve(0, H + x.alto * (1 - entre(k)), 0), giraX(mezcla(-RECTO, (x.hasta / 180) * Math.PI, k) + late)));
      }
      const u = Math.max(0, llego - ABRE - 0.12);
      for (const r of relleno) {
        const k = muelle(Math.max(0, u - r.tarda) * 1.1, 8, 0.45);
        pon(r.p, por(lugar, mueve(r.x, mezcla(0.5, H - 0.16, k), r.z), giraY(RECTO - r.ang), giraX(0.42 * k + Math.sin(s * 1.3 + r.ang) * 0.02), giraZ(r.tuerce)));
      }
      // Sale girando, se pasa un poco y se queda flotando.
      const sube = muelle(u * 0.82, 6.2, 0.5);
      const brinco = salto > 0 && salto < 1 ? Math.sin(salto * Math.PI) : 0;
      const flota = tramo(u, 0.8, 2);
      const eje = por(
        lugar,
        mueve(0, mezcla(0.1, 0.92, sube) + brinco * 0.75 + Math.sin(s * 1.35) * 0.07 * flota, 0),
        giraY((1 - suave(tramo(u, 0, 1.05))) * -TAU + 0.22 + Math.sin(s * 0.8) * 0.13 * flota + mira * 0.3 + suave(salto > 0 && salto < 1 ? salto : 0) * TAU),
        giraX(-0.06),
        giraZ(Math.sin(s * 0.95) * 0.03 * flota),
        // Es más alto que la caja: adentro va chico y crece al salir.
        talla(mezcla(0.34, 1, suave(tramo(u, 0.02, 0.34)))),
      );
      pon(fono, u <= 0 ? OCULTA : eje);
      for (const f of fichas) {
        const k = muelle(Math.max(0, u - 0.85 - f.i * 0.1) * 1.05, 9, 0.38) * (1 + brinco * 0.12);
        if (k < 0.02) {
          pon(f.p, OCULTA);
          f.tira(() => 0, OCULTA, 1);
          for (let n = 0; n < 8; n++) pon(f.p + 1 + n, OCULTA);
          continue;
        }
        const q: V3 = [mezcla(f.de[0], f.a[0], k), mezcla(f.de[1], f.a[1], k) + Math.sin(s * 1.6 + f.i * 1.7) * 0.06 * flota, mezcla(f.de[2], f.a[2], k)];
        pon(f.p, por(eje, mueve(...q), giraZ(Math.sin(s * 1.2 + f.i) * 0.07 * flota), giraY(f.a[0] * 0.09)));
        f.tira(pon, por(eje, hacia(f.de, q, [0, 0, 1])), Math.max(0.05, Math.hypot(q[0] - f.de[0], q[1] - f.de[1], q[2] - f.de[2]) - 0.06));
      }
      const w = llego - ABRE;
      for (const p of papeles) {
        if (w <= 0) {
          pon(p.p, OCULTA);
          continue;
        }
        const g = 11;
        const cae = (p.vy + Math.sqrt(p.vy * p.vy + 2 * g * (H - 0.03))) / g;
        const v = Math.min(w, cae);
        const alto = H + p.vy * v - (g / 2) * v * v;
        const quieto = v >= cae;
        const piso = 1 + 0.25 * Math.min(1, v);
        const q = por(mueve(p.vx * v * piso, Math.max(0.03, alto), p.vz * v * piso + 0.4), quieto ? por(giraX(-RECTO), giraZ(p.f)) : por(giraX(v * p.g + p.f), giraY(v * p.g * 0.7)));
        pon(p.p, por(q, talla(Math.min(1, w * 8))));
      }
      return matrices;
    },
  };
}
