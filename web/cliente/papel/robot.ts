import { giraY, giraZ, muelle, mueve, por, tramo, type Afin, type Punto } from "./cuentas";
import { OCULTA, robot, type Gesto } from "./modelos";
import type { Caja } from "./pincel";
import { terminar } from "./solo";
import { disco, redondeado, Taller } from "./taller";

const grande = (k: number): Afin => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0];
/** Cae desde arriba y bota dos veces antes de quedarse quieto. */
const caida = (t: number) => (t < 0.5 ? 9 * (1 - (t / 0.5) ** 2) : t < 0.95 ? 1.05 * Math.sin(((t - 0.5) / 0.45) * Math.PI) : t < 1.2 ? 0.26 * Math.sin(((t - 0.95) / 0.25) * Math.PI) : 0);

/** El robot de la charla: llega de un salto, sigue el puntero, y cuando piensa le sale un globo con tres puntos. */
export function robotEnVivo() {
  const t = new Taller();
  const mueveEl = robot(t);
  const globo = t.nueva();
  const r = redondeado(-0.86, -0.46, 1.72, 0.92, 0.3, 6);
  t.hoja([...r.slice(0, 21), [-0.8, -0.3], [-1.16, -0.74], [-0.5, -0.46]] as Punto[], { color: "blanco", grosor: 0.06 });
  const puntos = (["rojo", "amarillo", "azul"] as const).map((color) => {
    const p = t.nueva();
    t.hoja(disco(0, 0, 0.15, 20), { color, grosor: 0.05 });
    return p;
  });
  const { figura, matrices, pon } = terminar(t);
  const caja: Caja = { centro: [0.2, 2.2, 0], mide: [7, 5.6, 4.6] };
  let habla = 0;
  return {
    figura,
    caja,
    /** `llego` son los segundos desde que apareció; `piensa` y lo demás vienen en el gesto. */
    mover(llego: number, s: number, dt: number, g: Gesto) {
      const y = caida(llego);
      mueveEl(pon, por(mueve(0, y, 0), giraY(-0.16)), 1, s, g);
      habla = dt ? Math.min(1, Math.max(0, habla + (g.piensa > 0.5 ? dt * 4 : -dt * 5))) : Number(g.piensa > 0.5);
      const sale = muelle(habla * 1.1, 8, 0.5) * tramo(habla, 0, 0.3);
      const en = por(mueve(1.72, 3.75 + Math.sin(s * 2.1) * 0.05, 0.75), giraZ(Math.sin(s * 1.7) * 0.04), grande(Math.max(1e-4, sale)));
      pon(globo, sale < 0.02 ? OCULTA : en);
      puntos.forEach((p, i) => pon(p, sale < 0.02 ? OCULTA : por(en, mueve((i - 1) * 0.46, Math.max(0, Math.sin(s * 7 - i * 0.9)) * 0.16 - 0.03, 0.06))));
      return matrices;
    },
  };
}
