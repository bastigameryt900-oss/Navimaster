import { $, $$, alVer, conRaton, entre, espera, quieto } from "./comun";
import { luzDe } from "./papel/ciudad";
import { montar, pedir } from "./papel/escenas";
import type { Gesto } from "./papel/modelos";
import { robotEnVivo } from "./papel/robot";
import { camara, suelo, tras } from "./papel/solo";
import { papelitos } from "./papelitos";

/** El bot de muestra: el robot mira, piensa mientras escribe y se alegra al contestar o si lo saludan. */
export function bot() {
  const caja = $(".robot")!;
  const g: Gesto = { mira: [0, 0], salto: 0, alegre: 0, piensa: 0 };
  const quiere = { x: 0.3, y: 0, piensa: 0, alegreHasta: 0 };
  const [mx, my, mp] = [tras(0.3, 6), tras(0, 6), tras(0, 9)];
  const s = { t: 0, llego: -1, brinca: -1 };
  let r: ReturnType<typeof robotEnVivo> | null = null;
  alVer([caja], () => ((s.llego = 0), pedir()), 0.35);

  montar(caja, {
    corta: () => (r ??= robotEnVivo()).figura,
    cuadro({ t, dt, dia, ancho, alto }) {
      s.t = t;
      if (s.llego >= 0) s.llego += dt;
      if (!dt) s.llego = 9;
      g.mira = [mx(quiere.x, dt), my(quiere.y, dt)];
      g.piensa = mp(quiere.piensa, dt);
      g.alegre = t < quiere.alegreHasta ? 1 : 0;
      if (s.brinca >= 0) s.brinca += dt;
      g.salto = s.brinca >= 0 ? entre(s.brinca / 0.75) : 0;
      if (s.brinca > 0.8) s.brinca = -1;
      const { vista, ojo } = camara({ w: ancho, h: alto, alto: Math.max(5.7, (4.9 * alto) / ancho), medio: 2.22, baja: 0.26, giro: -0.1 + g.mira[0] * 0.05, x: 0.35 });
      return { matrices: r!.mover(s.llego < 0 ? 0 : s.llego, t, dt, g), cuadro: { vista, ojo, luz: luzDe(dia), caja: r!.caja, atrapa: suelo() } };
    },
  });

  if (conRaton.matches)
    document.addEventListener(
      "pointermove",
      (ev) => {
        const b = caja.getBoundingClientRect();
        if (b.bottom < 0 || b.top > innerHeight) return;
        quiere.x = entre((ev.clientX - b.left - b.width * 0.45) / (innerWidth * 0.36), -1, 1);
        quiere.y = -entre((ev.clientY - b.top - b.height * 0.38) / (innerHeight * 0.5), -1, 1);
      },
      { passive: true },
    );
  /** Mira hacia donde está la charla: al lado si hay sitio, o abajo en el teléfono. */
  const mirarCharla = () => {
    const alLado = innerWidth >= 900;
    [quiere.x, quiere.y] = alLado ? [0.9, 0.05] : [0.1, -0.9];
  };
  const alegrarse = () => {
    quiere.alegreHasta = s.t + 1.7;
    s.brinca = 0;
    pedir();
  };
  $(".robot-asa", caja)!.addEventListener("click", (e) => {
    alegrarse();
    papelitos(e.currentTarget as Element, 16);
  });
  charla({
    piensa(si) {
      quiere.piensa = si ? 1 : 0;
      if (si) mirarCharla();
      pedir();
    },
    contesta: alegrarse,
  });
}

/** La conversación de muestra: cada comando contesta con los datos reales del sitio, que ya vienen escritos en la página. */
function charla(cara: { piensa: (si: boolean) => void; contesta: () => void }) {
  const charla = $("[data-charla]")!;
  const hilo = $(".charla-hilo", charla)!;
  const frases = $("[data-frases]", charla)!.dataset;
  const boletos = $$<HTMLButtonElement>("[data-comando]", charla);
  const decir = (de: "bot" | "tu", que: Node | string) => {
    const m = Object.assign(document.createElement("div"), { className: "dicho nuevo" });
    m.dataset.de = de;
    const [quien, nota] = [document.createElement("b"), document.createElement("div")];
    quien.textContent = (de === "bot" ? frases.bot : frases.tu)!;
    nota.append(que);
    $$("li", nota).forEach((l, i) => l.style.setProperty("--i", String(i)));
    m.append(quien, nota);
    hilo.append(m);
    hilo.scrollTo({ top: hilo.scrollHeight, behavior: quieto() ? "instant" : "smooth" });
    return m;
  };
  charla.addEventListener("click", async (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>("[data-comando]");
    if (!b || b.disabled) return;
    boletos.forEach((x) => (x.disabled = true));
    decir("tu", `${frases.usaste} ${b.textContent}`);
    await espera(quieto() ? 0 : 420);
    cara.piensa(true);
    const puntos = Object.assign(document.createElement("span"), { className: "escribiendo" });
    puntos.setAttribute("role", "img");
    puntos.setAttribute("aria-label", frases.escribe!);
    puntos.append(...[0, 1, 2].map(() => document.createElement("i")));
    const pensando = decir("bot", puntos);
    await espera(quieto() ? 250 : 1350);
    cara.piensa(false);
    pensando.remove();
    decir("bot", $<HTMLTemplateElement>(`[data-respuesta="${b.dataset.comando}"]`, charla)!.content.cloneNode(true));
    cara.contesta();
    boletos.forEach((x) => (x.disabled = false));
    b.focus({ preventScroll: true });
  });
}
