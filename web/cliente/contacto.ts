import { $, conRaton, entre, quieto, recorrer } from "./comun";
import { luzDe } from "./papel/ciudad";
import { montar, pedir } from "./papel/escenas";
import { puerto, type EstadoPuerto } from "./papel/puerto";
import { camara } from "./papel/solo";

/** El final: un puerto de papel. Al llegar abajo sale el sol; el mar se agita con el puntero y los botes saltan si se tocan. */
export function contacto() {
  const caja = $(".puerto");
  if (!caja) return;
  const e: EstadoPuerto = { s: 0, sale: 0, dia: 1, puntero: 99, toques: [] };
  let quiere = 99;
  let llega = 0;
  let p: ReturnType<typeof puerto> | null = null;
  let [alto, ancho] = [7.2, 20];
  const medio = () => alto * 0.405;
  montar(
    caja,
    {
      corta(w, h) {
        alto = w < 700 ? 8 : 7.2;
        ancho = (alto * w) / h;
        return (p = puerto(ancho)).figura;
      },
      cuadro({ t, dt, dia, ancho: w, alto: h }) {
        const k = dt ? 1 - Math.exp(-dt * 3) : 1;
        e.sale += (llega - e.sale) * k;
        e.puntero += (quiere - e.puntero) * (dt ? 1 - Math.exp(-dt * 6) : 1);
        Object.assign(e, { s: t, dia, toques: e.toques.filter((q) => t - q.cuando < 1) });
        const { vista, ojo } = camara({ w, h, alto, medio: medio(), baja: 0.1 });
        return { matrices: p!.mover(e), cuadro: { vista, ojo, luz: luzDe(dia), caja: p!.caja, blanda: 0.7, atrapa: { puntas: [[-40, -4, -4.2], [40, -4, -4.2], [40, 30, -4.2], [-40, 30, -4.2]], fuerza: 0.3 } } };
      },
    },
    "grande",
    "10%",
  );
  recorrer(
    caja,
    ({ top, alto: h, pantalla }) => [top - pantalla * 0.75, top + h - pantalla * 1.02],
    (x) => {
      llega = quieto() ? 1 : x;
      pedir();
    },
  );
  const enMar = (ev: MouseEvent): [number, number] => {
    const r = caja.getBoundingClientRect();
    return [((ev.clientX - r.left) / r.width - 0.5) * ancho, medio() + (0.5 - (ev.clientY - r.top) / r.height) * alto];
  };
  if (conRaton.matches) {
    caja.addEventListener("pointermove", (ev) => ([quiere] = enMar(ev)), { passive: true });
    caja.addEventListener("pointerleave", () => (quiere = entre(quiere, -1, 1) * 99));
  }
  caja.addEventListener("click", (ev) => {
    const bote = p?.cual(...enMar(ev)) ?? -1;
    if (bote < 0 || quieto() || e.toques.some((q) => q.bote === bote)) return;
    e.toques.push({ bote, cuando: e.s });
    pedir();
  });
}
