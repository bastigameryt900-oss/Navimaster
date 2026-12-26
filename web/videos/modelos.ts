import { avion, type EstadoAvion } from "../cliente/papel/avion";
import { ciudad, luzDe } from "../cliente/papel/ciudad";
import { giraX, mezcla, mirar, mueve, perspectiva, por, porM4, suave, tramo, type V3 } from "../cliente/papel/cuentas";
import { imprenta } from "../cliente/papel/imprenta";
import { HACEN } from "../cliente/papel/mesa";
import { OCULTA, type Cual, type Gesto } from "../cliente/papel/modelos";
import type { Cuadro, Luz } from "../cliente/papel/pincel";
import { puerto } from "../cliente/papel/puerto";
import { camara, suelo, terminar } from "../cliente/papel/solo";
import { rect, Taller, type Figura, type Tinta } from "../cliente/papel/taller";
import { ALTO, ANCHO } from "./papeles";

/** Los modelos de papel del sitio, puestos en escena para la película: qué piezas llevan y cómo están en cada cuadro. */
export type Modelo = { figura: Figura; estampa?: TexImageSource; pinta(f: number): { matrices: Float32Array; cuadro: Cuadro; estampa?: TexImageSource | null } };
export const CALMA: Gesto = { mira: [0, 0], salto: 0, alegre: 0, piensa: 0 };
const [w, h] = [ANCHO, ALTO];
/** A qué altura de la escena cae el píxel `y`: el centro de la cámara se corre hasta ahí. */
const alCentro = (y: number): [number, number] => [0, 1 - y / (h / 2)];

/** Para llenar el disco: cuánto alto cabe en la pantalla entera, a qué altura se mira, el giro y hacia qué lado. */
const ENCUADRE: Record<Cual, [number, number, number, number]> = { bots: [12.2, 2.0, -0.2, 0], web: [13.4, 1.62, -0.2, 0.12], apps: [13.4, 2.2, -0.2, 0.04], reels: [15.2, 1.98, -0.14, 0.16], video: [15.2, 1.75, -0.16, 0], medida: [12.6, 2.05, 0, 0] };

/** Un servicio que se arma desde su hoja plana mientras la cámara baja a mirarlo de frente. */
export function servicio(cual: Cual, como: (f: number) => { k: number; gesto?: Partial<Gesto>; dia?: number; cerca?: number }, y = 590): Modelo {
  const t = new Taller();
  const tinta = imprenta();
  const hace = HACEN[cual](t, tinta);
  const { figura, matrices, pon } = terminar(t);
  const [alto, medio, giro, x] = ENCUADRE[cual];
  return {
    figura,
    estampa: tinta.lienzo,
    pinta(f) {
      const { k, gesto, dia = 1, cerca = 1 } = como(f);
      for (let i = 0; i < figura.piezas; i++) pon(i, OCULTA);
      const s = f / 30;
      if (f > 6) hace(pon, mueve(0, 0.02, 0), k, s, { ...CALMA, ...gesto });
      const baja = suave(tramo(f, 12, 92));
      const { vista, ojo } = camara({ w, h, alto: (alto * mezcla(1.16, 1, baja)) / cerca, medio: mezcla(0.4, medio, baja), baja: mezcla(1.18, 0.27, baja), giro: mezcla(0.24, giro, baja) + Math.sin(s * 0.42) * 0.06 * baja, x: x * baja, corre: alCentro(y) });
      return { matrices, cuadro: { vista, ojo, luz: luzDe(dia), caja: { centro: [0, 2, 0], mide: [7.6, 6, 6.4] }, atrapa: suelo(-0.01, 0.4) } };
    },
  };
}

/** Valparaíso, que se levanta detrás de la banda de abajo. */
export function valparaiso(como: (f: number) => { t: number; dia: number }): Modelo {
  const FOV = (32 * Math.PI) / 180;
  const alta = 18.2;
  const lejos = alta / 2 / Math.tan(FOV / 2);
  // La orilla de la escena queda a la altura de la banda.
  const centro = -1.9 + alta / 2 - (alta * 236) / h;
  const c = ciudad((alta * w) / h, { medio: 4.4, abajo: 8.2, techo: 8.9 });
  return {
    figura: c.figura,
    pinta(f) {
      const { t, dia } = como(f);
      const mira: [number, number] = [Math.sin(t * 0.5) * 0.5, Math.sin(t * 0.37) * 0.3];
      const ojo: V3 = [mira[0] * 1.1, centro + 1.9 + mira[1] * 0.5, 5 + lejos];
      return {
        matrices: c.mover({ t, pliega: 0, dia, mira, toques: [], giro: 0 }),
        cuadro: { vista: porM4(perspectiva(FOV, w / h, 4, lejos + 30), mirar(ojo, [mira[0] * 0.2, centro, 5])), ojo, luz: luzDe(dia), caja: c.caja, atrapa: { puntas: [[-40, -9, 0], [40, -9, 0], [40, 40, 0], [-40, 40, 0]], fuerza: 0.34 + 0.2 * (1 - dia) } },
      };
    },
  };
}

/** El puerto de la despedida: sale el sol y los barcos parten. */
export function despedida(): Modelo {
  const alto = 14.2;
  const p = puerto((alto * w) / h);
  return {
    figura: p.figura,
    pinta(f) {
      const s = f / 30;
      const { vista, ojo } = camara({ w, h, alto, medio: 2.7, baja: 0.1, corre: alCentro(664), giro: Math.sin(s * 0.4) * 0.02 });
      return { matrices: p.mover({ s: 1 + s * 1.5, sale: suave(tramo(f, 2, 62)), dia: 1, puntero: 99, toques: [] }), cuadro: { vista, ojo, luz: luzDe(1), caja: p.caja, blanda: 0.7, atrapa: { puntas: [[-40, -9, -4.2], [40, -9, -4.2], [40, 30, -4.2], [-40, 30, -4.2]], fuerza: 0.3 } } };
    },
  };
}

/** Los seis servicios en dos repisas, que se arman uno detrás de otro. */
export function vitrina(empieza: number): Modelo {
  const FILAS: Cual[][] = [["bots", "web", "apps"], ["reels", "video", "medida"]];
  const REPISA: [number, number][] = [[5.55, -2.2], [0, 1.4]];
  const t = new Taller();
  const tinta = imprenta();
  const mueble = t.nueva();
  const LARGO = 17;
  const repisa = (y: number, z0: number, z1: number, abajo: number, color: Tinta, canto: Tinta) => {
    t.hoja(rect(-LARGO / 2, -z1, LARGO, z1 - z0), { color, grosor: 0.08, m: por(mueve(0, y - 0.05, 0), giraX(-Math.PI / 2)) });
    t.hoja(rect(-LARGO / 2, abajo, LARGO, y - abajo - 0.1), { color: canto, grosor: 0.08, m: mueve(0, 0, z1 - 0.06) });
  };
  repisa(REPISA[0][0], -5, 0.2, -0.05, "celeste", "azulHondo");
  repisa(0, 0.2, 4, -6, "amarillo", "naranja");
  // Las banderitas que adornan el canto de arriba.
  const COLOR: Tinta[] = ["rojo", "amarillo", "verde", "naranja", "celeste", "blanco"];
  for (let i = 0; i < 24; i++) t.hoja([[-0.3, 0], [0.3, 0], [0, -0.62]], { color: COLOR[i % 6], grosor: 0.03, m: mueve(-LARGO / 2 + 0.36 + i * 0.71, REPISA[0][0] - 0.12, 0.24) });
  const modelos = FILAS.flatMap((g, fila) => g.map((c, i) => ({ hace: HACEN[c](t, tinta), x: (i - 1) * 4.95, fila, turno: fila * 3 + i, k: { bots: 1, web: 0.86, apps: 0.92, reels: 0.98, video: 0.84, medida: 1 }[c as "bots"] })));
  const { figura, matrices, pon } = terminar(t);
  return {
    figura,
    estampa: tinta.lienzo,
    pinta(f) {
      for (let i = 0; i < figura.piezas; i++) pon(i, OCULTA);
      pon(mueble, mueve(0));
      const s = f / 30;
      for (const m of modelos) {
        const en = empieza + m.turno * 5;
        const k = tramo(f, en, en + 52);
        if (f <= en) continue;
        const [y, z] = REPISA[m.fila];
        m.hace(pon, [m.k, 0, 0, m.x, 0, m.k, 0, y + 0.02, 0, 0, m.k, z], k, s + m.turno, { ...CALMA, alegre: 1 });
      }
      const { vista, ojo } = camara({ w, h, alto: 27.4, medio: 4.6, baja: 0.2, giro: Math.sin(s * 0.5) * 0.05, corre: alCentro(566), fondo: 40 });
      return { matrices, cuadro: { vista, ojo, luz: luzDe(1), caja: { centro: [0, 4.4, -0.6], mide: [18, 15, 11] }, blanda: 0.8 } };
    },
  };
}

/** El lápiz va después de los dieciséis gajos de la hoja. */
const LAPIZ = 16;
/** De frente a la luz el papel se ve un poco más claro que de pie. */
const deFrente = (l: Luz): Luz => ({ ...l, sol: l.sol.map((x) => x * 1.22) as V3, cielo: l.cielo.map((x) => x * 1.12) as V3 });
/**
 * La hoja que se vuelve avión. Lo que hace depende de lo que hizo antes (el lápiz persigue el trazo, el avión toma
 * vuelo): para llegar a un cuadro se recorren todos los anteriores, sin dibujarlos.
 */
export function vuelo(paso: (f: number) => number, y: number, alto: (f: number) => number = () => 8.9): Modelo {
  let a = avion();
  const figura = a.figura;
  const estampa = a.imprime();
  let e: EstadoAvion;
  let van = Infinity;
  const empezar = () => {
    a = avion();
    van = -1;
    e = { llego: 0, p: paso(0), s: 0, dt: 0, ancho: 5, alto: 9, centro: [-0.06, 0] };
  };
  /** Lo que se ve de la mesa: la hoja no se mueve de su lugar aunque la cámara se aleje. */
  const mide = (f: number) => {
    const ve = alto(f);
    const corre = (1 - y / (h / 2)) * (alto(0) / 2);
    return { ve, cambia: { ancho: (ve * w) / h, alto: ve, centro: [-0.06, corre] as [number, number] } };
  };
  return {
    figura,
    estampa,
    pinta(f) {
      const n = Math.max(0, Math.round(f));
      if (n < van || van === Infinity) empezar();
      let matrices = a.mover({ ...e, dt: 1e-6 });
      while (van < n) {
        van++;
        Object.assign(e, mide(van).cambia, { llego: Math.max(0, van - 4) / 30, p: paso(van), s: van / 30, dt: 1 / 30 });
        matrices = a.mover(e);
      }
      const { ve } = mide(n);
      // Cuando la cámara se aleja con el avión, el lápiz rueda fuera de la mesa.
      const cae = (ve - alto(0)) / 5.6;
      if (cae > 0) for (const [i, d] of [[3, 3.5], [7, -9]]) matrices[LAPIZ * 12 + i] += d * cae ** 1.5;
      const { vista, ojo } = camara({ w, h, alto: ve, medio: 0, baja: 0 });
      return { matrices, estampa: a.repinta(e), cuadro: { vista, ojo, luz: deFrente(luzDe(1)), caja: a.caja({ ...e, alto: ve * 0.8 }), blanda: 0.5, atrapa: { puntas: [[-ve, -ve, 0], [ve, -ve, 0], [ve, ve, 0], [-ve, ve, 0]], fuerza: 0.4 } } };
    },
  };
}
