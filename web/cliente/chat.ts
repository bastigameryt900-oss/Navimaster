import { gajosQuietos, type Encaje } from "@/lib/escena/anillo";
import { confeti } from "@/lib/movimiento";
import { $, $$, entre, espera, quieto } from "./comun";
import { gajosEn, montar, muelle, pedir, perseguir, TAU, vivas, type Ola } from "./gl/escenario";
import { gestos } from "./portada";

/** El robot sobre su anillo: sigue el ratón, parpadea, piensa mientras escribe y se alegra al contestar o si lo saludan. */
export function robot() {
  const caja = $('[data-escena="robot"]');
  if (!caja) return;
  const s = { giro: 0, olas: [] as Ola[], piensa: 0, alegre: 0, salto: -99, vuelta: 0 };
  const m = { x: 0, y: 0 };
  const sigue = { x: perseguir(0, 60, 11), y: perseguir(0, 60, 11), piensa: perseguir(0, 90, 15), alegre: perseguir(0, 120, 12), vuelta: perseguir(0, 46, 8), mano: perseguir(0, 90, 10) };
  const gajos = gajosQuietos();
  let encaje: Encaje = { x: 0, y: 0, ancho: 1 };
  new ResizeObserver(() => {
    const [w, h] = [caja.clientWidth, caja.clientHeight];
    const ancho = Math.min(w * 0.92, h * 0.98, 620);
    encaje = { x: w / 2, y: h * 0.74, ancho };
    pedir();
  }).observe(caja);

  montar(caja, {
    cuadro(t, dt, ahora) {
      const sin = quieto();
      const seg = ahora / 1000;
      if (!sin) s.giro += dt * (0.12 + sigue.piensa(s.piensa, 0) * 1.5);
      s.olas = vivas(s.olas, ahora);
      gajosEn(gajos, s.giro, s.olas, ahora, (i) => muelle(t - 0.05 - i * 0.022, 12, 0.56));
      const u = (ahora - s.salto) / 1000;
      const salto = u > 0 && u < 0.62 ? Math.sin((u / 0.62) * Math.PI) : 0;
      const cae = u >= 0.62 && u < 0.86 ? Math.sin(((u - 0.62) / 0.24) * Math.PI) : 0;
      const [x, y] = [sigue.x(m.x, dt), sigue.y(m.y, dt)];
      const piensa = sigue.piensa(s.piensa, dt || 1);
      const alegre = entre(sigue.alegre(s.alegre, dt || 1));
      const g = gestos("bots", sin ? 1 : seg, alegre * 0.9 + piensa * 0.5, { x: entre(x * 1.25, -1, 1), y: entre(y, -1, 1) });
      const nace = muelle(t - 0.45, 8, 0.45);
      return {
        momento: { giro: s.giro, gajos, a: 0, bola: -50, altura: 0.44 + y * 0.03, lado: x * 0.08 },
        encaje,
        poses: [
          {
            cual: "bots",
            sitio: [0, -0.7 + 1.62 * Math.min(1.15, nace) + (sin ? 0 : Math.sin(seg * 1.9) * 0.05) + salto * 0.85, 0],
            giro: [y * 0.24 - piensa * 0.13 - salto * 0.2, x * 0.62 + (sin ? 0 : Math.sin(seg * 0.7) * 0.1) + sigue.vuelta(s.vuelta, dt || 1), (sin ? 0 : Math.sin(seg * 1.3) * 0.035) + piensa * 0.12 * Math.sin(seg * 3)],
            escala: 0.56 * nace,
            estira: 1 + salto * 0.12 - cae * 0.2,
            partes: g.partes,
            ojos: { ...g.ojos!, alegre, piensa },
          },
        ],
        tranquilo: t > 3 && !s.olas.length && !salto && !cae && Math.abs(m.x - x) < 0.02,
      };
    },
  });
  document.addEventListener(
    "pointermove",
    (ev) => {
      const r = caja.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      m.x = entre((ev.clientX - r.left - r.width / 2) / (innerWidth * 0.42), -1, 1);
      m.y = entre((ev.clientY - r.top - r.height * 0.5) / (innerHeight * 0.6), -1, 1);
    },
    { passive: true },
  );
  const alegrarse = (ms = 1900) => {
    s.alegre = 1;
    s.salto = performance.now();
    s.olas.push([0, performance.now() + 380, 1]);
    pedir();
    clearTimeout(vuelve);
    vuelve = window.setTimeout(() => {
      s.alegre = 0;
      pedir();
    }, ms);
  };
  let vuelve = 0;
  $(".robot-asa", caja)!.addEventListener("click", (e) => {
    s.vuelta += TAU;
    alegrarse();
    confeti(e.currentTarget as Element, 16);
  });
  const hilo = conversacion({
    piensa: (si) => {
      s.piensa = si ? 1 : 0;
      pedir();
    },
    contesta: () => alegrarse(1500),
  });
  return hilo;
}

/** La conversación de muestra: cada comando contesta con los datos reales del sitio, que ya vienen escritos en la página. */
function conversacion(cara: { piensa: (si: boolean) => void; contesta: () => void }) {
  const chat = $("[data-chat]");
  if (!chat) return;
  const hilo = $(".discord-hilo", chat)!;
  const frases = $("[data-frases]", chat)!.dataset;
  const botones = $$<HTMLButtonElement>("[data-comando]", chat);
  const decir = (de: "bot" | "tu", que: Node | string) => {
    const m = Object.assign(document.createElement("div"), { className: "mensaje nuevo" });
    m.dataset.de = de;
    const [quien, globo] = [document.createElement("b"), document.createElement("div")];
    quien.textContent = (de === "bot" ? frases.bot : frases.tu)!;
    globo.append(que);
    $$("li", globo).forEach((l, i) => l.style.setProperty("--i", String(i)));
    m.append(quien, globo);
    hilo.append(m);
    hilo.scrollTo({ top: hilo.scrollHeight, behavior: quieto() ? "instant" : "smooth" });
    return m;
  };
  chat.addEventListener("click", async (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>("[data-comando]");
    if (!b || b.disabled) return;
    botones.forEach((x) => (x.disabled = true));
    decir("tu", `${frases.usaste} ${b.textContent}`);
    await espera(quieto() ? 0 : 420);
    cara.piensa(true);
    const puntos = Object.assign(document.createElement("span"), { className: "escribiendo" });
    puntos.setAttribute("role", "img");
    puntos.setAttribute("aria-label", frases.escribe!);
    puntos.append(...[0, 1, 2].map(() => document.createElement("i")));
    const pensando = decir("bot", puntos);
    await espera(quieto() ? 250 : 1250);
    cara.piensa(false);
    pensando.remove();
    decir("bot", $<HTMLTemplateElement>(`[data-respuesta="${b.dataset.comando}"]`, chat)!.content.cloneNode(true));
    cara.contesta();
    botones.forEach((x) => (x.disabled = false));
    b.focus({ preventScroll: true });
  });
}
