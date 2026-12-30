export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const pesos = (n) => "$" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
export const entre = (x, a, b) => Math.min(b, Math.max(a, x));
export const suave = (t) => t * t * (3 - 2 * t);
const quieto = matchMedia("(prefers-reduced-motion: reduce)");
export const calma = () => quieto.matches;
export const anota = (t) => { const a = $("[data-aviso]"); a.textContent = ""; requestAnimationFrame(() => (a.textContent = t)); };

/** Una sola vuelta de cuadros para todo lo que se mueve con la página. Cada función devuelve true si quiere seguir. */
const tareas = new Set();
let pedida = 0;
function vuelta(t) {
  pedida = 0;
  let sigue = false;
  for (const f of tareas) sigue = f(t) || sigue;
  if (sigue) pide();
}
export function pide() { if (!pedida) pedida = requestAnimationFrame(vuelta); }
export function conCuadros(f) { tareas.add(f); pide(); }
addEventListener("scroll", pide, { passive: true });
addEventListener("resize", pide);
