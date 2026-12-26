import { $, alBajar, conRaton, entre, quieto } from "./comun";
import { ciudad, luzDe, type Estado } from "./papel/ciudad";
import { enPantalla, mirar, perspectiva, porM4, type M4, type V3 } from "./papel/cuentas";
import { montar, pedir } from "./papel/escenas";

const FOV = (32 * Math.PI) / 180;
/** La orilla de abajo de la escena y el plano en que una unidad mide lo que dice. */
const [ABAJO, PLANO] = [-1.9, 5];

/** Valparaíso de papel: se despliega al llegar, sigue el puntero, salta al tocarlo y se pliega al bajar. */
export function portada() {
  const seccion = $("#inicio");
  const caja = $('[data-escena="ciudad"]', seccion ?? document);
  if (!seccion || !caja) return;
  const texto = $(".portada-texto", seccion)!;
  const ultimo = $(".acciones", texto)!;
  const e: Estado = { t: 0, pliega: 0, dia: 1, mira: [0, 0], toques: [], giro: 0 };
  const quiere = { x: 0, y: 0, giro: 0, v: 0 };
  let c: ReturnType<typeof ciudad> | null = null;
  let vista: M4 | null = null;
  /** Dónde termina el texto: la ciudad se hace del tamaño que cabe debajo. */
  let abajo = 0;

  const finDelTexto = () => ultimo.getBoundingClientRect().bottom - caja.getBoundingClientRect().top;

  const medidas = (ancho: number, alto: number) => {
    const alta = entre((9.9 * alto) / Math.max(120, alto - abajo - 14), 15, 32);
    const lejos = alta / 2 / Math.tan(FOV / 2);
    const centro = ABAJO + alta / 2;
    const ojo: V3 = [e.mira[0] * 0.7, centro + 1.8 + e.mira[1] * 0.35, PLANO + lejos];
    return { alta, ojo, m: porM4(perspectiva(FOV, ancho / alto, 4, lejos + 30), mirar(ojo, [e.mira[0] * 0.15, centro, PLANO])) };
  };
  /** Qué altura de la escena cae en ese píxel, a esa profundidad. */
  const alturaEn = (px: number, z: number, m: M4, alto: number) => {
    let [a, b] = [-5, 40];
    for (let i = 0; i < 24; i++) {
      const y = (a + b) / 2;
      if ((1 - enPantalla(m, [0, y, z])[1]) * 0.5 * alto > px) a = y;
      else b = y;
    }
    return a;
  };

  const vida = montar(
    caja,
    {
      corta(ancho, alto) {
        const r = texto.getBoundingClientRect();
        abajo = finDelTexto();
        const { alta, m } = medidas(ancho, alto);
        c = ciudad((alta * ancho) / alto, { medio: ((r.width / 2) * alta) / alto, abajo: alturaEn(abajo, PLANO, m, alto), techo: alturaEn(abajo + 18, 0.6, m, alto) });
        const [, y] = enPantalla(m, c.sol.en);
        seccion.style.setProperty("--sol", `${(((1 - y) / 2) * alto).toFixed(0)}px`);
        return c.figura;
      },
      cuadro({ t, dt, dia, ancho, alto }) {
        const k = 1 - Math.exp(-dt * 4.5);
        e.mira[0] += (quiere.x - e.mira[0]) * k;
        e.mira[1] += (quiere.y - e.mira[1]) * k;
        quiere.v += (26 * (quiere.giro - e.giro) - 5.2 * quiere.v) * dt;
        e.giro += quiere.v * dt;
        Object.assign(e, { t, dia, toques: e.toques.filter((q) => t - q.cuando < 2) });
        const { ojo, m } = medidas(ancho, alto);
        vista = m;
        return {
          matrices: c!.mover(e),
          cuadro: { vista: m, ojo, luz: luzDe(dia), caja: c!.caja, atrapa: { puntas: [[-40, -4, 0], [40, -4, 0], [40, 40, 0], [-40, 40, 0]], fuerza: 0.34 + 0.2 * (1 - dia) } },
          calma: t > 4 && !e.toques.length && Math.abs(quiere.v) < 0.01 && !conRaton.matches,
        };
      },
    },
    "grande",
    "4%",
  );
  // Si al llegar las letras el texto cambia de alto, el sol se acomoda.
  document.fonts?.ready.then(() => abajo && Math.abs(finDelTexto() - abajo) > 6 && vida?.otraVez());

  alBajar(({ y, alto }) => {
    if (quieto()) return;
    const antes = e.pliega;
    e.pliega = entre((y - alto * 0.12) / (seccion.offsetHeight * 0.8));
    if (antes !== e.pliega) pedir();
  });
  seccion.addEventListener("pointermove", (ev) => {
    if (ev.pointerType !== "mouse") return;
    quiere.x = entre((ev.clientX / innerWidth) * 2 - 1, -1, 1);
    quiere.y = -entre((ev.clientY / innerHeight) * 2 - 1, -1, 1);
  });
  // Un toque en una casa la hace saltar; en el sol, le da una vuelta.
  seccion.addEventListener("click", (ev) => {
    if (!c || !vista || quieto() || (ev.target as Element).closest("a, button")) return;
    const r = caja.getBoundingClientRect();
    const en = (p: V3) => {
      const [x, y] = enPantalla(vista!, p);
      return [((x + 1) / 2) * r.width + r.left - ev.clientX, ((1 - y) / 2) * r.height + r.top - ev.clientY];
    };
    const sol = en(c.sol.en);
    if (Math.hypot(...sol) < (c.sol.radio * r.height) / 19) return void quiere.giro++;
    const cerca = c.casas.map((q) => ({ q, d: Math.hypot(...en(q.en)) })).sort((a, b) => a.d - b.d);
    cerca.slice(0, 4).forEach(({ q, d }, i) => d < 130 && !e.toques.some((x) => x.pieza === q.pieza) && e.toques.push({ pieza: q.pieza, cuando: e.t + i * 0.09 }));
  });
}
