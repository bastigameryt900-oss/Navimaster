"use client";

import { vibrar } from "./nativo";

/** Muelles calculados a partir de su física (amortiguación y frecuencia); los mismos valores están en animaciones.css. */
const VIVO =
  "linear(0, 0.147, 0.467, 0.805, 1.063, 1.203, 1.232, 1.187, 1.109, 1.032, 0.977, 0.95, 0.947, 0.959, 0.978, 0.995, 1.007, 1.012, 1.012, 1.009, 1.004, 1, 0.998, 0.997, 0.997, 0.998, 1)";
const GELATINA =
  "linear(0, 0.319, 0.912, 1.324, 1.383, 1.194, 0.966, 0.847, 0.865, 0.955, 1.036, 1.064, 1.043, 1.005, 0.979, 0.976, 0.988, 1.002, 1.01, 1.009, 1.003, 0.998, 0.996, 0.997, 1, 1.001, 1)";

export const sinMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function muelle(curva: string) {
  return CSS.supports("transition-timing-function", "linear(0, 1)") ? curva : "cubic-bezier(.34, 1.56, .64, 1)";
}

const INTERACTIVO = 'button, a[href], summary, .pulsa';

/**
 * Física de pulsación para TODOS los botones y enlaces de la app, con un solo
 * oyente: se hunden hacia el dedo, por dentro les amanece un sol justo donde se
 * tocan, rebotan al soltar y despiertan la animación propia de su icono
 * (`data-tocado`).
 *
 * - `data-mueve="selector"`: hunde un ancestro (la tarjeta entera, no solo el enlace).
 * - clase `amanece`: el sol sale dentro del elemento.
 */
export function instalarPulsacion(doc: Document) {
  let hundido: { el: HTMLElement; anim: Animation; escala: number } | null = null;
  let ultimoToque = -Infinity;
  const temporizadores = new WeakMap<HTMLElement, number>();

  function tocar(el: HTMLElement, x: number) {
    el.removeAttribute("data-tocado");
    void el.offsetWidth; // Reinicia la animación del icono si se toca muy seguido.
    el.setAttribute("data-tocado", "");
    clearTimeout(temporizadores.get(el));
    temporizadores.set(el, window.setTimeout(() => el.removeAttribute("data-tocado"), 900));

    if (!el.classList.contains("amanece")) return;
    const r = el.getBoundingClientRect();
    const sol = doc.createElement("span");
    sol.className = "sol-dentro";
    sol.ariaHidden = "true";
    // Un círculo lo bastante grande para cubrir el botón entero desde donde se toca.
    const px = Math.min(Math.max(x - r.left, 0), r.width);
    const radio = Math.hypot(Math.max(px, r.width - px), r.height) + 4;
    Object.assign(sol.style, { width: `${radio * 2}px`, height: `${radio * 2}px`, left: `${px - radio}px`, top: `${r.height - radio}px` });
    el.prepend(sol);
    const bajo = `translateY(${radio + 2}px) scale(.35)`;
    sol
      .animate(
        sinMovimiento()
          ? [{ opacity: 0.6 }, { opacity: 0 }]
          : [
              { transform: bajo, easing: "cubic-bezier(.2,.8,.25,1)" },
              { transform: "none", offset: 0.42, easing: "linear" },
              { transform: "none", offset: 0.6, easing: "cubic-bezier(.6,0,.8,.3)" },
              { transform: `translateY(${radio * 2}px)` },
            ],
        { duration: 720 },
      )
      .finished.catch(() => {})
      .finally(() => sol.remove());
  }

  function soltar() {
    if (!hundido) return;
    const { el, anim, escala } = hundido;
    hundido = null;
    const desde = getComputedStyle(el).scale;
    el.animate([{ scale: desde === "none" ? 1 : desde }, { scale: 1 }], {
      duration: escala < 0.93 ? 900 : 760,
      easing: muelle(escala < 0.93 ? GELATINA : VIVO),
    });
    anim.cancel();
  }

  function pulsar(e: PointerEvent) {
    if (e.button !== 0) return;
    const el = (e.target as Element | null)?.closest<HTMLElement>(INTERACTIVO);
    if (!el || el.matches(':disabled, [aria-disabled="true"]')) return;
    soltar();
    ultimoToque = e.timeStamp;
    tocar(el, e.clientX);
    vibrar("suave");
    if (sinMovimiento()) return;
    const cuerpo = (el.dataset.mueve && el.closest<HTMLElement>(el.dataset.mueve)) || el;
    const { width, height } = cuerpo.getBoundingClientRect();
    // Lo pequeño se hunde más que lo grande: se mueve siempre una distancia parecida.
    const escala = 1 - Math.min(0.15, Math.max(0.022, 9 / Math.max(width, height)));
    const anim = cuerpo.animate({ scale: escala }, { duration: 110, easing: "ease-out", fill: "forwards" });
    hundido = { el: cuerpo, anim, escala };
  }

  /** Con teclado no hay puntero: el sol sale del centro. */
  function teclado(e: MouseEvent) {
    // Tocar una casilla también dispara un clic sin puntero: ese ya se animó.
    if (e.detail !== 0 || e.timeStamp - ultimoToque < 1000) return;
    const el = (e.target as Element | null)?.closest<HTMLElement>(INTERACTIVO);
    if (!el) return;
    const r = el.getBoundingClientRect();
    tocar(el, r.left + r.width / 2);
    if (!sinMovimiento()) el.animate([{ scale: 0.95 }, { scale: 1 }], { duration: 760, easing: muelle(VIVO) });
  }

  // Con ratón, los botones principales se dejan atraer por el cursor.
  const raton = matchMedia("(hover: hover) and (pointer: fine)");
  let atraido: HTMLElement | null = null;
  function atraer(e: PointerEvent) {
    if (!raton.matches || sinMovimiento()) return;
    const el = (e.target as Element | null)?.closest<HTMLElement>(".boton") ?? null;
    if (atraido && atraido !== el) atraido.style.translate = "";
    atraido = el;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - r.left - r.width / 2) / r.width;
    const dy = (e.clientY - r.top - r.height / 2) / r.height;
    el.style.translate = `${dx * 10}px ${dy * 8}px`;
  }

  doc.addEventListener("pointerdown", pulsar);
  doc.addEventListener("pointerup", soltar);
  doc.addEventListener("pointercancel", soltar);
  doc.addEventListener("click", teclado);
  doc.addEventListener("pointermove", atraer, { passive: true });
  return () => {
    doc.removeEventListener("pointerdown", pulsar);
    doc.removeEventListener("pointerup", soltar);
    doc.removeEventListener("pointercancel", soltar);
    doc.removeEventListener("click", teclado);
    doc.removeEventListener("pointermove", atraer);
  };
}

/** Rayos de sol que salen de un punto. */
export function chispas(desde: Element, cuantas = 14) {
  if (sinMovimiento()) return;
  const r = desde.getBoundingClientRect();
  const capa = document.createElement("div");
  capa.className = "chispas";
  capa.ariaHidden = "true";
  Object.assign(capa.style, { left: `${r.left + r.width / 2}px`, top: `${r.top + r.height / 2}px` });
  for (let i = 0; i < cuantas; i++) {
    const rayo = document.createElement("i");
    const giro = (i / cuantas) * 360 + Math.random() * 14;
    const lejos = 34 + Math.random() * 46;
    if (i % 3 === 0) rayo.style.background = "var(--texto)";
    capa.append(rayo);
    rayo.animate(
      [
        { transform: `rotate(${giro}deg) translateY(-8px) scaleY(.3)`, opacity: 1 },
        { transform: `rotate(${giro}deg) translateY(-${lejos * 0.75}px) scaleY(1.5)`, opacity: 1, offset: 0.45 },
        { transform: `rotate(${giro + 10}deg) translateY(-${lejos}px) scaleY(.1)`, opacity: 0 },
      ],
      { duration: 620 + Math.random() * 260, easing: "cubic-bezier(.15,.8,.35,1)", fill: "forwards" },
    );
  }
  document.body.append(capa);
  setTimeout(() => capa.remove(), 950);
}

/** Lleva la imagen del servicio volando en arco hasta la pestaña Cotizar. */
export async function volarACotizar(origen: HTMLElement | null, foto?: string) {
  const destino = [...document.querySelectorAll<HTMLElement>("[data-cotizar]")].find((el) => el.offsetParent !== null || el.getClientRects().length > 0);
  if (!destino) return;
  if (origen && foto && !sinMovimiento()) {
    const a = origen.getBoundingClientRect();
    const b = destino.getBoundingClientRect();
    const lado = Math.min(132, a.width, a.height);
    const x0 = a.left + a.width / 2;
    const y0 = Math.min(Math.max(a.top + a.height / 2, lado / 2), innerHeight - lado / 2);
    const x1 = b.left + b.width / 2;
    const y1 = b.top + b.height / 2;
    const cima = Math.max(20, Math.min(y0, y1) - 130);
    const ficha = new Image();
    ficha.src = foto;
    ficha.alt = "";
    ficha.className = "vuelo";
    Object.assign(ficha.style, {
      width: `${lado}px`,
      height: `${lado}px`,
      offsetPath: `path("M ${x0} ${y0} Q ${(x0 + x1) / 2} ${cima} ${x1} ${y1}")`,
    });
    document.body.append(ficha);
    await ficha
      .animate(
        [
          { offsetDistance: "0%", scale: 1, rotate: "0deg", opacity: 1 },
          { offsetDistance: "100%", scale: 0.16, rotate: "38deg", opacity: 0.85 },
        ],
        { duration: 680, easing: "cubic-bezier(.45,-.15,.6,1)" },
      )
      .finished.catch(() => {});
    ficha.remove();
  }
  vibrar("exito");
  if (sinMovimiento()) return;
  chispas(destino, 12);
  destino.animate(
    [
      { transform: "none" },
      { transform: "translateY(5px) scale(1.22, .78)", offset: 0.14 },
      { transform: "translateY(-9px) rotate(-11deg) scale(.94, 1.08)", offset: 0.36 },
      { transform: "rotate(8deg)", offset: 0.58 },
      { transform: "rotate(-4deg)", offset: 0.78 },
      { transform: "none" },
    ],
    { duration: 760, easing: "ease-out" },
  );
}
