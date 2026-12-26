import { avion } from "../cliente/papel/avion";
import { ciudad, luzDe } from "../cliente/papel/ciudad";
import { mirar, mueve, perspectiva, porM4, type V3 } from "../cliente/papel/cuentas";
import { encomienda } from "../cliente/papel/encomienda";
import { imprenta } from "../cliente/papel/imprenta";
import { HACEN, mesa } from "../cliente/papel/mesa";
import { OCULTA, type Cual, type Gesto } from "../cliente/papel/modelos";
import { prepararPincel, type Cuadro } from "../cliente/papel/pincel";
import { puerto } from "../cliente/papel/puerto";
import { robotEnVivo } from "../cliente/papel/robot";
import { camara, suelo, terminar } from "../cliente/papel/solo";
import { Taller, type Figura } from "../cliente/papel/taller";

/** Una pose de cada escena, para las imágenes que quedan donde el 3D no puede dibujarse. La usa web/fotos/fotos.mjs. */
type Pose = { figura: Figura; matrices: Float32Array; cuadro: Cuadro; estampa?: TexImageSource | null };
const QUIETO: Gesto = { mira: [0.1, 0], salto: 0, alegre: 0, piensa: 0 };
const luz = luzDe(1);
/** Para verlos chicos: cuánto se deja ver de cada modelo, a qué altura se mira, el giro y hacia qué lado. */
const DE_CERCA: Record<Cual, [number, number, number, number]> = { bots: [4.6, 2.05, -0.2, 0], web: [5.3, 1.6, -0.2, 0.18], apps: [5.5, 2.2, -0.2, 0.1], reels: [5.2, 1.85, -0.14, 0.25], video: [5.7, 1.75, -0.16, 0], medida: [4.9, 2.05, 0, 0] };

const POSES: Record<string, (w: number, h: number) => Pose> = {
  ciudad(w, h) {
    const alto = 12.6;
    const ancho = (alto * w) / h;
    const c = ciudad(ancho, { medio: 3, abajo: 9.4, techo: 9.2 });
    const lejos = alto / 2 / Math.tan((16 * Math.PI) / 180);
    const ojo: V3 = [0, 6.4, 5 + lejos];
    return {
      figura: c.figura,
      matrices: c.mover({ t: 30, pliega: 0, dia: 1, mira: [0, 0], toques: [], giro: 0 }),
      cuadro: { vista: porM4(perspectiva((32 * Math.PI) / 180, w / h, 4, lejos + 30), mirar(ojo, [0, 4.4, 5])), ojo, luz, caja: c.caja, atrapa: { puntas: [[-40, -4, 0], [40, -4, 0], [40, 40, 0], [-40, 40, 0]], fuerza: 0.34 } },
    };
  },
  robot(w, h) {
    const r = robotEnVivo();
    const { vista, ojo } = camara({ w, h, alto: 5.7, medio: 2.22, baja: 0.26, giro: -0.1, x: 0.1 });
    return { figura: r.figura, matrices: r.mover(9, 3, 0, QUIETO), cuadro: { vista, ojo, luz, caja: r.caja, atrapa: suelo() } };
  },
  avion(w, h) {
    const a = avion();
    const e = { llego: 20, p: 3.1, s: 0, dt: 1 / 60, ancho: (7 * w) / h, alto: 7, centro: [-1.95, -0.35] as [number, number] };
    a.imprime();
    // Vuela un rato, para que deje su estela.
    let matrices = a.mover(e);
    for (let i = 0; i < 200; i++) {
      e.p = Math.min(3.62, e.p + 0.0042);
      e.s += e.dt;
      matrices = a.mover(e);
    }
    const { vista, ojo } = camara({ w, h, alto: 7, medio: 0, baja: 0 });
    return { figura: a.figura, matrices, estampa: a.repinta(e) ?? a.imprime(), cuadro: { vista, ojo, luz, caja: a.caja(e), blanda: 0.5, atrapa: { puntas: [[-9, -9, 0], [9, -9, 0], [9, 9, 0], [-9, 9, 0]], fuerza: 0.4 } } };
  },
  encomienda(w, h) {
    const c = encomienda();
    const { vista, ojo } = camara({ w, h, alto: 6.9, medio: 2.72, baja: 0.26, x: 0.08 });
    return { figura: c.figura, matrices: c.mover(60, 3, 0, 0), estampa: c.imprime(), cuadro: { vista, ojo, luz, caja: c.caja, atrapa: suelo() } };
  },
  puerto(w, h) {
    const alto = 7.2;
    const p = puerto((alto * w) / h);
    const { vista, ojo } = camara({ w, h, alto, medio: alto * 0.405, baja: 0.1 });
    return { figura: p.figura, matrices: p.mover({ s: 5, sale: 1, dia: 1, puntero: 99, toques: [] }), cuadro: { vista, ojo, luz, caja: p.caja, blanda: 0.7, atrapa: { puntas: [[-40, -4, -4.2], [40, -4, -4.2], [40, 30, -4.2], [-40, 30, -4.2]], fuerza: 0.3 } } };
  },
};
/** El servicio armado sobre su mesa de corte. */
const enMesa = (cual: Cual, w: number, h: number): Pose => {
  const m = mesa([cual], 9.6, 8);
  const e = { p: 0, s: 3, dia: 1, gesto: QUIETO };
  const { vista, ojo } = m.camara(e, w, h, [0, 0], 0.94);
  return { figura: m.figura, matrices: m.mover(e), estampa: m.estampa, cuadro: { vista, ojo, luz, caja: m.caja, atrapa: suelo(-0.16, 0.5) } };
};
/** El servicio solo, para su estampilla. */
const solo = (cual: Cual, w: number, h: number): Pose => {
  const t = new Taller();
  const tinta = imprenta();
  const hace = HACEN[cual](t, tinta);
  const { figura, matrices, pon } = terminar(t);
  for (let i = 0; i < figura.piezas; i++) pon(i, OCULTA);
  hace(pon, mueve(0, 0, 0), 1, 3, QUIETO);
  const [alto, medio, giro, x] = DE_CERCA[cual];
  const { vista, ojo } = camara({ w, h, alto, medio, baja: 0.2, giro, x });
  return { figura, matrices, estampa: tinta.lienzo, cuadro: { vista, ojo, luz, caja: { centro: [0, 2, 0], mide: [7, 6, 6] }, atrapa: suelo(-0.01, 0.4) } };
};

declare global {
  interface Window {
    retratar(nombre: string, w: number, h: number): string;
  }
}
window.retratar = (nombre, w, h) => {
  const lienzo = document.createElement("canvas");
  const pincel = prepararPincel(lienzo, 4096)!;
  pincel.medir(w, h, 1);
  const [que, cual] = nombre.split("-") as [string, Cual];
  const p = que === "modelo" ? enMesa(cual, w, h) : que === "sello" ? solo(cual, w, h) : POSES[que](w, h);
  pincel.pinta(pincel.subir(p.figura), p.matrices, p.cuadro, p.estampa ? pincel.estampar(p.estampa) : null);
  return lienzo.toDataURL();
};
