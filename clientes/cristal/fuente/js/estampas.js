// Si el navegador no puede dibujar en 3D, el patio se muestra con imágenes ya listas: una por parte de la página.
import { $, $$, angosta } from "./util.js";

const de = (v) => (ESTAMPAS.includes(v) ? v : ESTAMPAS.find((e) => v.startsWith(e.split("-")[0])) || "inicio");
export function iniciaEstampas(lienzo) {
  // En el teléfono, una en cada hueco.
  for (const el of $$("[data-vista]")) { const h = $$(".hueco", el).find((x) => x.closest("[data-vista]") === el); if (!h) continue; const i = new Image(); i.className = "hueco__foto"; i.alt = ""; i.loading = "lazy"; i.src = `estampas/${de(el.dataset.vista)}-m.webp`; h.append(i); }
  // En pantallas anchas, una fija detrás de los textos que cambia al bajar.
  const caja = document.createElement("div"); caja.className = "estampas"; caja.setAttribute("aria-hidden", "true"); lienzo.replaceWith(caja);
  const vistas = $$("[data-vista]"); let ahora = "";
  const pon = () => {
    if (angosta.matches) return;
    const f = innerHeight * 0.5; let el = vistas[0];
    for (const v of vistas) { const r = v.getBoundingClientRect(); if (r.height && r.top + (v.hasAttribute("data-tarde") ? innerHeight * 0.72 : 0) <= f) el = v; }
    const k = de(el.dataset.vista); if (k === ahora) return; ahora = k;
    const i = new Image(); i.alt = ""; i.src = `estampas/${k}-d.webp`;
    i.decode().catch(() => {}).then(() => { if (k !== ahora) return; caja.append(i); requestAnimationFrame(() => requestAnimationFrame(() => { i.classList.add("ya"); for (const o of [...caja.children]) if (o !== i) { o.classList.remove("ya"); setTimeout(() => o.remove(), 700); } })); });
  };
  addEventListener("scroll", pon, { passive: true }); addEventListener("resize", pon); new MutationObserver(pon).observe($("main"), { subtree: true, attributeFilter: ["data-vista"] }); pon();
}
