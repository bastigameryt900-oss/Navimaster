"use client";

import { vibrar } from "./nativo";
import { COLORES, FILA, type Color } from "./paleta";

/** Muelles calculados a partir de su física (amortiguación y frecuencia); los mismos valores están en globals.css. */
const VIVO =
  "linear(0, 0.147, 0.467, 0.805, 1.063, 1.203, 1.232, 1.187, 1.109, 1.032, 0.977, 0.95, 0.947, 0.959, 0.978, 0.995, 1.007, 1.012, 1.012, 1.009, 1.004, 1, 0.998, 0.997, 0.997, 0.998, 1)";
const GELATINA =
  "linear(0, 0.319, 0.912, 1.324, 1.383, 1.194, 0.966, 0.847, 0.865, 0.955, 1.036, 1.064, 1.043, 1.005, 0.979, 0.976, 0.988, 1.002, 1.01, 1.009, 1.003, 0.998, 0.996, 0.997, 1, 1.001, 1)";

/** Lo pide el sistema o, en la web, se eligió en Personalizar. */
export const sinMovimiento = () => document.documentElement.dataset.motion === "reduced" || matchMedia("(prefers-reduced-motion: reduce)").matches;

function muelle(curva: string) {
  return CSS.supports("transition-timing-function", "linear(0, 1)") ? curva : "cubic-bezier(.34, 1.56, .64, 1)";
}

const INTERACTIVO = "button, a[href], .pulsa";

let dedo = { x: 0, y: 0, cuando: -Infinity };
/** De dónde sale lo que empieza con un toque: del dedo o, con teclado, del botón que tiene el foco. */
export function dondeSeToco() {
  if (performance.now() - dedo.cuando < 1500) return { x: dedo.x, y: dedo.y };
  const r = document.activeElement?.closest(INTERACTIVO)?.getBoundingClientRect();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: innerWidth / 2, y: innerHeight };
}

const aRgb = (c: Color) => `rgb(${[1, 3, 5].map((i) => parseInt(COLORES[c].slice(i, i + 2), 16)).join(", ")})`;
/** Luminosidad de un color, como la mide WCAG. */
function luminosidad(rgb: string) {
  const [r, g, b] = (rgb.match(/[\d.]+/g) ?? []).map((v) => (+v <= 10 ? +v / 3295 : ((+v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Los gajos que pueden pasar por detrás de un texto sin que deje de leerse: al menos los tres mejores. */
function gajosPara(texto: string, fondo: string) {
  const t = luminosidad(texto);
  return FILA.filter((c, i) => FILA.indexOf(c) === i && aRgb(c) !== fondo)
    .map((c) => {
      const l = luminosidad(aRgb(c));
      return { c, contraste: (Math.max(l, t) + 0.05) / (Math.min(l, t) + 0.05) };
    })
    .sort((a, b) => b.contraste - a.contraste)
    .filter(({ contraste }, i) => i < 3 || contraste > 4.2)
    .map(({ c }) => COLORES[c]);
}

/**
 * La ola: dentro del botón se levantan gajos de colores, primero donde está el dedo y
 * luego los de los lados, y pasan de largo. El texto queda siempre por delante.
 */
function ola(el: HTMLElement, x: number) {
  const r = el.getBoundingClientRect();
  const n = Math.min(9, Math.max(3, Math.round(r.width / 30)));
  const estilo = getComputedStyle(el);
  const colores = gajosPara(estilo.color, estilo.backgroundColor);
  const capa = el.ownerDocument.createElement("span");
  capa.className = "ola-dentro";
  capa.ariaHidden = "true";
  const desde = Math.min(n - 1, Math.max(0, Math.floor(((x - r.left) / r.width) * n)));
  const primero = Math.floor(Math.random() * colores.length);
  const pasos: Promise<unknown>[] = [];
  for (let i = 0; i < n; i++) {
    const gajo = el.ownerDocument.createElement("i");
    const inclina = n > 1 ? (0.5 - i / (n - 1)) * 26 : 0;
    Object.assign(gajo.style, { left: `${(i / n) * 100}%`, width: `calc(${100 / n}% + 1px)`, background: colores[(primero + i) % colores.length] });
    capa.append(gajo);
    const paso = gajo.animate(
      sinMovimiento()
        ? [{ opacity: 0.55 }, { opacity: 0 }]
        : [
            { transform: `translateY(118%) skewX(${inclina}deg)`, easing: "cubic-bezier(.16,.9,.3,1)" },
            { transform: `translateY(0) skewX(${inclina}deg)`, offset: 0.42 },
            { transform: `translateY(0) skewX(${inclina}deg)`, offset: 0.56, easing: "cubic-bezier(.6,0,.85,.3)" },
            { transform: `translateY(-118%) skewX(${inclina}deg)` },
          ],
      { duration: 520, delay: Math.abs(i - desde) * 34, fill: "both" },
    );
    pasos.push(paso.finished);
  }
  el.prepend(capa);
  Promise.allSettled(pasos).then(() => capa.remove());
}

/**
 * Física de pulsación para TODOS los botones y enlaces de la app, con un solo
 * oyente: se hunden hacia el dedo, por dentro les pasa la ola justo desde donde
 * se tocan, rebotan al soltar y despiertan la animación propia de su icono
 * (`data-tocado`).
 *
 * - `data-mueve="selector"`: hunde un ancestro (la tarjeta entera, no solo el enlace).
 * - clase `ola`: los gajos pasan por dentro del elemento.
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
    if (el.classList.contains("ola")) ola(el, x);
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
    dedo = { x: e.clientX, y: e.clientY, cuando: performance.now() };
    const el = (e.target as Element | null)?.closest<HTMLElement>(INTERACTIVO);
    if (!el || el.matches(':disabled, [aria-disabled="true"], [data-quieto]')) return;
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

  function clic(e: MouseEvent) {
    const boton = (e.target as Element | null)?.closest(".boton");
    if (boton && !sinMovimiento()) chispas(boton);
    teclado(e);
  }

  /** Con teclado no hay puntero: la ola sale del centro. */
  function teclado(e: MouseEvent) {
    // Tocar una casilla también dispara un clic sin puntero: ese ya se animó.
    if (e.detail !== 0 || e.timeStamp - ultimoToque < 1000) return;
    const el = (e.target as Element | null)?.closest<HTMLElement>(INTERACTIVO);
    if (!el || el.matches("[data-quieto]")) return;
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
  doc.addEventListener("click", clic);
  doc.addEventListener("pointermove", atraer, { passive: true });
  return () => {
    doc.removeEventListener("pointerdown", pulsar);
    doc.removeEventListener("pointerup", soltar);
    doc.removeEventListener("pointercancel", soltar);
    doc.removeEventListener("click", clic);
    doc.removeEventListener("pointermove", atraer);
  };
}

/** Al soltar un botón, unos gajos saltan de su borde hacia fuera. */
function chispas(el: Element) {
  const r = el.getBoundingClientRect();
  const capa = document.createElement("div");
  capa.className = "confeti chispas";
  capa.ariaHidden = "true";
  Object.assign(capa.style, { left: `${r.left + r.width / 2}px`, top: `${r.top + r.height / 2}px` });
  const cuantos = Math.min(14, Math.max(8, Math.round(r.width / 22)));
  for (let i = 0; i < cuantos; i++) {
    const rumbo = ((i + 0.5) / cuantos) * Math.PI * 2;
    // Del borde del botón, que es un rectángulo, y no de un círculo.
    const [dx, dy] = [Math.sin(rumbo), -Math.cos(rumbo)];
    const borde = Math.min(r.width / 2 / Math.max(0.001, Math.abs(dx)), r.height / 2 / Math.max(0.001, Math.abs(dy)));
    const lejos = 20 + Math.random() * 26;
    const giro = (Math.atan2(dx * r.height, -dy * r.width) * 180) / Math.PI;
    const gajo = document.createElement("i");
    gajo.style.background = COLORES[FILA[(i * 5) % FILA.length]];
    capa.append(gajo);
    const vuelta = Math.random() < 0.5 ? -1 : 1;
    const en = (d: number, cae: number, g: number) => `translate(${dx * (borde + d)}px, ${dy * (borde + d) + cae}px) rotate(${giro + g * vuelta}deg)`;
    gajo.animate(
      [
        { transform: `${en(-8, 0, 0)} scale(.3)`, easing: "cubic-bezier(.15,.6,.45,1)" },
        { transform: `${en(lejos, 0, 40)} scale(1)`, offset: 0.45, easing: "cubic-bezier(.45,0,.9,.6)" },
        { transform: `${en(lejos + 8, 16, 150)} scale(0)` },
      ],
      { duration: 480 + Math.random() * 160, fill: "both" },
    );
  }
  document.body.append(capa);
  setTimeout(() => capa.remove(), 660);
}

/** Confeti de gajos: salen de un punto, giran y caen. */
export function confeti(desde: Element, cuantos = 14) {
  if (sinMovimiento()) return;
  const r = desde.getBoundingClientRect();
  const capa = document.createElement("div");
  capa.className = "confeti";
  capa.ariaHidden = "true";
  Object.assign(capa.style, { left: `${r.left + r.width / 2}px`, top: `${r.top + r.height / 2}px` });
  for (let i = 0; i < cuantos; i++) {
    const gajo = document.createElement("i");
    gajo.style.background = COLORES[FILA[i % FILA.length]];
    const rumbo = (i / cuantos) * Math.PI * 2 + Math.random() * 0.4;
    const lejos = 46 + Math.random() * 58;
    const [x, y] = [Math.sin(rumbo) * lejos, -Math.cos(rumbo) * lejos];
    const giro = (rumbo * 180) / Math.PI;
    capa.append(gajo);
    gajo.animate(
      [
        { transform: `rotate(${giro}deg) scale(.2)`, opacity: 1, easing: "cubic-bezier(.1,.8,.3,1)" },
        { transform: `translate(${x}px, ${y}px) rotate(${giro + 40}deg) scale(1)`, opacity: 1, offset: 0.5, easing: "cubic-bezier(.5,0,.9,.6)" },
        { transform: `translate(${x * 1.25}px, ${y * 1.1 + 74}px) rotate(${giro + 190}deg) scale(.5)`, opacity: 0 },
      ],
      { duration: 820 + Math.random() * 320, fill: "forwards" },
    );
  }
  document.body.append(capa);
  setTimeout(() => capa.remove(), 1200);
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
    ficha.className = "vuelo gajo";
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
  confeti(destino, 12);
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
