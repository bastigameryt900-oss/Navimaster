export const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
export const angosta = matchMedia("(max-width: 899px)"), quieta = matchMedia("(prefers-reduced-motion: reduce)"), conMouse = matchMedia("(hover: hover) and (pointer: fine)");
const tareas = new Set(); let andando = false, antes = 0;
/** Corre `f(t, dt)` en cada cuadro mientras devuelva verdadero; con `f.pide()` vuelve a empezar. */
export function cuadros(f) { const pide = () => { tareas.add(f); if (!andando) { andando = true; antes = performance.now(); requestAnimationFrame(pasa); } }; f.pide = pide; pide(); return pide; }
function pasa(ms) { const dt = Math.min(0.06, (ms - antes) / 1000); antes = ms; for (const f of [...tareas]) if (!f(ms / 1000, dt)) tareas.delete(f); andando = tareas.size > 0; if (andando) requestAnimationFrame(pasa); }
/** Avisa cuando algo entra y sale de la pantalla. */
export function mira(els, f, margen = "0px") { const o = new IntersectionObserver((l) => { for (const e of l) f(e.target, e.isIntersecting, o); }, { rootMargin: margen }); for (const e of els) o.observe(e); return o; }
