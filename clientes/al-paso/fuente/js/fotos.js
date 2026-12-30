/* global DATOS */
import { $, $$, calma } from "./util.js";

const { fotos } = DATOS;

export function iniciaFotos() {
  const v = $("[data-visor]"), img = $("[data-visor-img]"), titulo = $("[data-visor-titulo]"), cuenta = $("[data-visor-cuenta]");
  const botones = $$("[data-foto]");
  let k = 0, x0 = null;
  // La versión grande sale del mismo srcset de la foto chica.
  const grande = (i) => { const m = $(`[data-foto="${i}"] img`); return (m.srcset.split(",").pop() || m.src).trim().split(" ")[0]; };
  function ve(i, de = 0) {
    k = (i + fotos.length) % fotos.length;
    img.src = grande(k); img.alt = fotos[k].alt; titulo.textContent = fotos[k].t; cuenta.textContent = `${k + 1} de ${fotos.length}`;
    if (de && !calma()) { img.style.setProperty("--de", `${de * 46}px`); img.style.animation = "none"; void img.offsetWidth; img.style.animation = "pasa .32s cubic-bezier(.2,.7,.2,1)"; }
    for (const s of [1, -1]) new Image().src = grande((k + s + fotos.length) % fotos.length);
  }
  for (const b of botones) b.addEventListener("click", () => { ve(+b.dataset.foto); if (v.showModal) v.showModal(); else open(grande(k), "_blank", "noopener"); });
  $("[data-antes]").addEventListener("click", () => ve(k - 1, -1));
  $("[data-despues]").addEventListener("click", () => ve(k + 1, 1));
  $("[data-cerrar]").addEventListener("click", () => v.close());
  v.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") ve(k + 1, 1); if (e.key === "ArrowLeft") ve(k - 1, -1); });
  v.addEventListener("click", (e) => { if (e.target.classList.contains("visor__dentro") || e.target === v) v.close(); });
  v.addEventListener("close", () => $(`[data-foto="${k}"]`)?.focus());
  img.addEventListener("pointerdown", (e) => { x0 = e.isPrimary ? e.clientX : null; });
  v.addEventListener("pointerup", (e) => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 45) ve(k + (d < 0 ? 1 : -1), d < 0 ? 1 : -1); });
  img.draggable = false;
}
