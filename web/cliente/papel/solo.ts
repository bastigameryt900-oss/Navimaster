import { mirar, perspectiva, porM4, type M4, type Punto, type V3 } from "./cuentas";
import { matricesPara, type Cuadro } from "./pincel";
import type { Taller } from "./taller";

export const FOV = (24 * Math.PI) / 180;
/** Recibe la sombra de lo que está de pie sobre la hoja de la sección. */
export const suelo = (y = -0.01, fuerza = 0.42): Cuadro["atrapa"] => ({ puntas: [[-40, y, 30], [40, y, 30], [40, y, -30], [-40, y, -30]], fuerza });

/**
 * Una cámara que mira a `medio` de altura y deja ver `alto` unidades. `baja` es cuánto mira desde arriba, `giro` hacia
 * qué lado, y `corre` lleva el centro a otra parte de la caja (de -1 a 1).
 */
export function camara({ w, h, alto, medio, baja = 0.3, giro = 0, corre = [0, 0], x = 0, z = 0, fondo = 30 }: { w: number; h: number; alto: number; medio: number; baja?: number; giro?: number; corre?: Punto; x?: number; z?: number; fondo?: number }): { vista: M4; ojo: V3 } {
  const lejos = alto / 2 / Math.tan(FOV / 2);
  const a: V3 = [x, medio, z];
  const ojo: V3 = [a[0] + Math.sin(giro) * Math.cos(baja) * lejos, a[1] + Math.sin(baja) * lejos, a[2] + Math.cos(giro) * Math.cos(baja) * lejos];
  return { vista: porM4(perspectiva(FOV, w / h, 2, lejos + fondo, [-corre[0], -corre[1]]), mirar(ojo, a)), ojo };
}

/** Cierra el taller: la figura lista y la función que coloca cada pieza. */
export function terminar(t: Taller) {
  const figura = t.lista();
  const matrices = matricesPara(figura.piezas);
  return { figura, matrices, pon: (i: number, m: number[]) => matrices.set(m, i * 12) };
}

/** Persigue un valor sin saltos: cada vez se acerca un poco, igual de rápido en cualquier equipo. */
export function tras(valor = 0, prisa = 6) {
  let x = valor;
  return (meta: number, dt: number) => (x += (meta - x) * (dt ? 1 - Math.exp(-dt * prisa) : 1));
}
