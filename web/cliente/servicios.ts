import { $, $$, alBajar, alVer, conRaton, entre, quieto } from "./comun";
import { luzDe } from "./papel/ciudad";
import type { V3 } from "./papel/cuentas";
import { montar, pedir } from "./papel/escenas";
import { mesa, type EstadoMesa } from "./papel/mesa";
import type { Cual, Gesto } from "./papel/modelos";
import type { Cuadro } from "./papel/pincel";

const nuevoGesto = (): Gesto => ({ mira: [0, 0], salto: 0, alegre: 0, piensa: 0 });
/** Recibe la sombra de la plancha sobre el papel verde de la sección. */
const ATRAPA: Cuadro["atrapa"] = { puntas: [[-40, -0.16, 30], [40, -0.16, 30], [40, -0.16, -30], [-40, -0.16, -30]], fuerza: 0.42 };

/**
 * Los servicios se arman sobre una mesa de corte. Con sitio, es una sola mesa que se queda quieta mientras pasan
 * las fichas, y al bajar cada hoja se dobla, se desarma y deja su lugar a la que sigue. En el teléfono cada
 * servicio tiene su mesa y se arma solo al llegar.
 */
export function servicios() {
  const taller = $(".taller")!;
  const articulos = $$(".servicio", taller);
  const cuales = articulos.map((a) => a.dataset.cual as Cual);
  const lenguetas = $$(".lenguetas a", taller);

  // La ficha se queda a media pantalla: para eso hay que saber cuánto mide.
  const mide = new ResizeObserver((xs) => {
    for (const { target } of xs) (target.parentElement as HTMLElement).style.setProperty("--alta", `${(target as HTMLElement).offsetHeight}px`);
  });
  $$(".ficha", taller).forEach((f) => mide.observe(f));
  alVer($$(".precio", taller), (p) => p.classList.add("visto"), 0.6);

  /** Un salto: el modelo se despega de la mesa y vuelve a caer. */
  const saltar = (g: Gesto & { desde?: number }) => {
    if (quieto()) return;
    g.desde = 0;
    pedir();
  };
  const avanzar = (g: Gesto & { desde?: number }, dt: number) => {
    if (g.desde === undefined) return;
    g.desde += dt;
    g.salto = entre(g.desde / 0.75);
    g.alegre = g.desde < 1.5 ? 1 : 0;
    if (g.desde > 1.5) [g.desde, g.salto] = [undefined, 0];
  };

  // ---------- La mesa grande ----------
  let meta = -0.7;
  let aqui = -1;
  const e: EstadoMesa = { p: -0.7, s: 0, dia: 1, gesto: nuevoGesto() };
  const quiere = { x: 0, y: 0 };
  let grande: ReturnType<typeof mesa> | null = null;
  const caja = $(".taller-mesa", taller)!;
  alBajar(({ alto }) => {
    if (!caja.offsetParent && !caja.offsetHeight) return;
    const r = articulos.map((a) => a.getBoundingClientRect());
    if (r[0].top > alto * 2 || r.at(-1)!.bottom < -alto) return;
    // En el centro de cada artículo su modelo está armado; en la frontera, se cambia.
    const medio = alto / 2;
    let p = -0.7;
    r.forEach((x, i) => {
      if (medio >= x.top) p = i + entre((medio - x.top) / x.height) - 0.5;
    });
    if (medio < r[0].top) p = -0.5 - entre((r[0].top - medio) / (alto * 0.5)) * 0.2;
    // El primero ya viene armándose al llegar y el último se queda armado.
    meta = Math.min(p, cuales.length - 1);
    const cual = Math.max(0, Math.round(meta));
    if (cual !== aqui) {
      aqui = cual;
      lenguetas.forEach((l, i) => (i === aqui ? l.setAttribute("aria-current", "true") : l.removeAttribute("aria-current")));
    }
    pedir();
  });
  montar(
    caja,
    {
      corta: () => (grande ??= mesa(cuales)).figura,
      imprime: () => grande!.estampa,
      cuadro({ t, dt, real, dia, ancho, alto }) {
        const k = dt ? 1 - Math.exp(-real * 6.5) : 1;
        e.p += (meta - e.p) * k;
        for (const i of [0, 1] as const) e.gesto.mira[i] += ([quiere.x, quiere.y][i] - e.gesto.mira[i]) * (dt ? 1 - Math.exp(-dt * 5) : 1);
        avanzar(e.gesto, dt);
        [e.s, e.dia] = [t, dia];
        // El modelo queda en el medio de lo que la ficha deja libre.
        const libre = entre(1 - Math.min(576, ancho * 0.41) / ancho - Math.max(0.044, (ancho - 1320) / 2 / ancho), 0.4, 0.75);
        const { vista, ojo } = grande!.camara(e, ancho, alto, [libre - 1, -0.02], 0.84);
        return { matrices: grande!.mover(e), cuadro: { vista, ojo, luz: luzDe(dia), caja: grande!.caja, atrapa: ATRAPA } };
      },
    },
    "grande",
    "6%",
  );
  caja.addEventListener("click", () => saltar(e.gesto));
  if (conRaton.matches)
    taller.addEventListener("pointermove", (ev) => {
      quiere.x = entre((ev.clientX / innerWidth) * 2.4 - 0.9, -1, 1);
      quiere.y = -entre((ev.clientY / innerHeight) * 2 - 1, -1, 1);
    });

  // ---------- Una mesa por servicio ----------
  for (const a of articulos) mesita($(".servicio-mesa", a)!, a.dataset.cual as Cual, saltar, avanzar);
}

function mesita(caja: HTMLElement, cual: Cual, saltar: (g: Gesto) => void, avanzar: (g: Gesto, dt: number) => void) {
  let m: ReturnType<typeof mesa> | null = null;
  const e: EstadoMesa = { p: -0.46, s: 0, dia: 1, gesto: nuevoGesto() };
  let seVe = false;
  new IntersectionObserver(
    ([x]) => {
      if (x.intersectionRatio > 0.5) seVe = true;
      else if (!x.isIntersecting) [seVe, e.p] = [false, -0.46];
      pedir();
    },
    { threshold: [0, 0.52] },
  ).observe(caja);
  montar(
    caja,
    {
      corta: () => (m ??= mesa([cual], 9.6, 8)).figura,
      imprime: () => m!.estampa,
      cuadro({ t, dt, dia, ancho, alto }) {
        if (!dt) e.p = 0;
        else if (seVe) e.p = Math.min(0, e.p + dt * 0.115);
        avanzar(e.gesto, dt);
        [e.s, e.dia] = [t, dia];
        const { vista, ojo } = m!.camara(e, ancho, alto, [0, 0], 0.94);
        return { matrices: m!.mover(e), cuadro: { vista, ojo, luz: luzDe(dia), caja: m!.caja, atrapa: ATRAPA }, calma: e.p === 0 && !e.gesto.salto };
      },
    },
    "chica",
    "18%",
  );
  caja.addEventListener("click", () => saltar(e.gesto));
}
export type { V3 };
