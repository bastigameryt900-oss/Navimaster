/* global DATOS */
import { $, $$, pesos } from "./util.js";
import { suma } from "./pedido.js";

const { productos } = DATOS;
const S = "churrasco-italiano", C = "completo-italiano", B = "bebida";

/** Qué alcanza con esa plata, según los precios de la carta. Primero lo que trae bebida para todos. */
export function alcanza(plata) {
  const s = productos[S].p, c = productos[C].p, b = productos[B].p, con = [], sin = [];
  for (let gente = 1; gente <= 8; gente++) for (const [lista, beb] of [[con, gente], [sin, 0]]) {
    for (let k = gente; k >= 0; k--) {
      const t = k * s + (gente - k) * c + beb * b;
      if (t <= plata) { lista.push({ gente, t, items: { [S]: k, [C]: gente - k, [B]: beb } }); break; }
    }
  }
  const mas = (x, y) => y.t - x.t;
  return [...con.sort(mas), ...sin.sort(mas)].slice(0, 3).sort((x, y) => x.gente - y.gente || x.t - y.t);
}

const uno = { [S]: "Churrasco Italiano", [C]: "Completo Italiano", [B]: "Bebida" };
const plural = { [S]: "Churrascos Italianos", [C]: "Completos Italianos", [B]: "Bebidas" };

export function iniciaLucas() {
  const caja = $("[data-ideas]"), billetes = $$("[data-billete]");
  for (const x of billetes) x.addEventListener("click", () => {
    const ya = x.getAttribute("aria-pressed") === "true";
    for (const y of billetes) y.setAttribute("aria-pressed", String(!ya && y === x));
    caja.replaceChildren(); caja.hidden = ya;
    if (ya) return;
    const plata = +x.dataset.billete;
    for (const i of alcanza(plata)) {
      const d = document.createElement("div"), q = Object.entries(i.items).filter(([, n]) => n), sobra = plata - i.t;
      d.className = "idea";
      d.innerHTML = "<b></b><p></p><small></small><button type=\"button\">Agregar</button>";
      $("b", d).textContent = `Para ${i.gente}: ${pesos(i.t)}`;
      $("p", d).textContent = q.map(([id, n]) => `${n} ${n > 1 ? plural[id] : uno[id]}`).join(" + ").replace(/(\d) /g, "$1\u00a0");
      $("small", d).textContent = sobra ? `Te sobran ${pesos(sobra)}` : "Justo, sin vuelto";
      const b = $("button", d); b.setAttribute("aria-label", `Agregar para ${i.gente}, ${pesos(i.t)}`);
      b.addEventListener("click", () => suma(q.flatMap(([id, n]) => Array(n).fill(id)), b));
      caja.append(d);
    }
  });
}
