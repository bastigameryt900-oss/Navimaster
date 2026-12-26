import type { Mundo } from "@/lib/paleta";
import { $, medir, quieto, raiz } from "./comun";

/**
 * Para ir lejos (a otra sección, idioma o página) pasa una hoja de papel por delante, con el color del destino.
 * Detrás se cambia; después la hoja sigue de largo. Cerca, la página solo se desliza.
 */
let caja: HTMLElement | null = null;
const PASAN = ["#fff", "var(--amarillo)", ""];
function preparar(mundo: Mundo) {
  caja?.remove();
  caja = Object.assign(document.createElement("span"), { className: "pasa", ariaHidden: "true" });
  for (const c of PASAN) {
    const i = document.createElement("i");
    i.style.setProperty("--c", c || (mundo === "amarillo" ? "var(--azul)" : `var(--${mundo})`));
    caja.append(i);
  }
  document.body.append(caja);
  return [...caja.children];
}
const PUESTA = "translateX(0) rotate(0deg)";
async function tapar(mundo: Mundo) {
  const hojas = preparar(mundo);
  await Promise.all(hojas.map((h, i) => h.animate([{ transform: "translateX(150vw) rotate(9deg)" }, { transform: PUESTA }], { duration: 430, delay: i * 70, easing: "cubic-bezier(.3, .55, .2, 1)", fill: "both" }).finished));
}
async function destapar(mundo: Mundo) {
  const hojas = caja ? [...caja.children] : preparar(mundo);
  for (const h of hojas) (h as HTMLElement).style.transform = PUESTA;
  delete raiz.dataset.telon;
  await Promise.all(hojas.map((h, i) => h.animate([{ transform: PUESTA }, { transform: "translateX(-155vw) rotate(-9deg)" }], { duration: 520, delay: (hojas.length - 1 - i) * 70, easing: "cubic-bezier(.6, 0, .8, .4)", fill: "both" }).finished));
  caja?.remove();
  caja = null;
}

let ocupado = false;
/** La altura de la página a la que hay que bajar para ver algo. */
export function alturaDe(el: HTMLElement) {
  const aire = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  return Math.max(0, Math.round(scrollY + el.getBoundingClientRect().top - aire));
}
/** Deja el foco donde se llegó, para seguir con el teclado o el lector de pantalla. */
function enfocar(el: HTMLElement) {
  const a = el.matches("section") ? ($("h1, h2", el) ?? el) : el;
  if (!a.matches("a, button, input, textarea, summary, [tabindex]")) a.tabIndex = -1;
  a.focus({ preventScroll: true });
}

export async function irA(id: string, mundo: Mundo, directo = false) {
  const el = document.getElementById(id);
  if (!el || ocupado) return;
  const y = alturaDe(el);
  if (el instanceof HTMLDetailsElement && !el.open) $("summary", el)?.click();
  const lejos = Math.abs(y - scrollY) > innerHeight * 1.6;
  if (quieto() || directo || !lejos) {
    scrollTo({ top: y, behavior: quieto() ? "instant" : "smooth" });
    return enfocar(el);
  }
  ocupado = true;
  try {
    await tapar(mundo);
    scrollTo({ top: y, behavior: "instant" });
    medir();
    enfocar(el);
    // Un respiro para que la sección cargue y se pinte detrás.
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 70)));
    if (Math.abs(alturaDe(el) - scrollY) > 4) scrollTo({ top: alturaDe(el), behavior: "instant" });
    await destapar(mundo);
  } finally {
    ocupado = false;
  }
}

/** A otra página del sitio: la hoja queda puesta y la página nueva la corre. */
export async function irAPagina(url: string, mundo: Mundo) {
  if (quieto() || ocupado) return location.assign(url);
  ocupado = true;
  await tapar(mundo);
  location.assign(url);
  setTimeout(() => (ocupado = false), 4000);
}

/** Al llegar con la hoja puesta (lo decide el guion de la cabecera), se corre. */
export function levantar() {
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    caja?.remove();
    caja = null;
    ocupado = false;
  });
  if (raiz.dataset.telon) void destapar((raiz.dataset.mundo ?? "azul") as Mundo);
}
