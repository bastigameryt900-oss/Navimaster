import { $, alVer, conRaton, entre, quieto } from "./comun";
import { luzDe } from "./papel/ciudad";
import { encomienda } from "./papel/encomienda";
import { montar, pedir } from "./papel/escenas";
import { camara, suelo, tras } from "./papel/solo";

/** Llega la encomienda, se abre sola y sale el teléfono. Si se toca, salta y da una vuelta. */
export function app() {
  const caja = $(".encomienda");
  if (!caja) return;
  const e = { llego: -1, salto: -1, mira: 0 };
  const mira = tras(0, 5);
  let c: ReturnType<typeof encomienda> | null = null;
  alVer([caja], () => ((e.llego = 0), pedir()), 0.45);
  montar(caja, {
    corta: () => (c ??= encomienda()).figura,
    imprime: () => c!.imprime(),
    cuadro({ t, dt, dia, ancho, alto }) {
      if (e.llego >= 0) e.llego += dt;
      if (e.salto >= 0) e.salto += dt;
      if (e.salto > 1) e.salto = -1;
      const { vista, ojo } = camara({ w: ancho, h: alto, alto: Math.max(6.9, (6.1 * alto) / ancho), medio: 2.72, baja: 0.26, giro: mira(e.mira, dt) * -0.06, x: 0.08 });
      return {
        matrices: c!.mover(dt ? Math.max(0, e.llego) : 60, t, e.salto < 0 ? 0 : entre(e.salto), mira(e.mira, 0.0001)),
        cuadro: { vista, ojo, luz: luzDe(dia), caja: c!.caja, atrapa: suelo() },
      };
    },
  });
  caja.addEventListener("click", () => {
    if (quieto() || e.llego < 3 || e.salto >= 0) return;
    e.salto = 0;
    pedir();
  });
  if (conRaton.matches)
    document.addEventListener(
      "pointermove",
      (ev) => {
        const b = caja.getBoundingClientRect();
        if (b.bottom > 0 && b.top < innerHeight) e.mira = entre((ev.clientX - b.left - b.width / 2) / (innerWidth * 0.5), -1, 1);
      },
      { passive: true },
    );
}
