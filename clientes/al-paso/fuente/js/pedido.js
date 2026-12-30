/* global DATOS */
import { $, $$, pesos, anota, calma } from "./util.js";

const CLAVE = "alpaso-pedido", VENCE = 12 * 3600e3, { productos, wa } = DATOS;
const estado = { items: {}, cuando: "coordinar", hora: "", nombre: "", nota: "" };

function recuerda() {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) || "null");
    if (!g || Date.now() - g.t > VENCE) return;
    for (const [id, n] of Object.entries(g.items || {})) if (productos[id] && n > 0) estado.items[id] = Math.min(50, Math.floor(n));
    for (const k of ["cuando", "hora", "nombre", "nota"]) if (typeof g[k] === "string") estado[k] = g[k];
  } catch { /* sin memoria se puede pedir igual */ }
}
function guarda() { try { localStorage.setItem(CLAVE, JSON.stringify({ ...estado, t: Date.now() })); } catch { /* nada */ } }

const lineas = () => Object.entries(estado.items).filter(([, n]) => n > 0);
const cuenta = () => lineas().reduce((s, [, n]) => s + n, 0);
const total = () => lineas().reduce((s, [id, n]) => s + n * productos[id].p, 0);

export function mensaje() {
  if (!cuenta()) return "¡Hola, Al Paso! Quisiera reservar/pedir.";
  const datos = [`Hora solicitada: ${estado.cuando === "hora" && estado.hora ? estado.hora : "a coordinar"}`];
  if (estado.nombre.trim()) datos.push(`A nombre de: ${estado.nombre.trim()}`);
  if (estado.nota.trim()) datos.push(`Observaciones: ${estado.nota.trim()}`);
  return [
    "¡Hola, Al Paso! Quisiera reservar/pedir:",
    lineas().map(([id, n]) => `• ${n} x ${productos[id].n} — ${pesos(n * productos[id].p)}${productos[id].nota ? ` (${productos[id].nota.toLowerCase()})` : ""}`).join("\n"),
    `Total estimado: ${pesos(total())}`,
    datos.join("\n"),
    "¿Me podrían confirmar la disponibilidad, por favor?",
  ].join("\n\n");
}

function pinta(nuevo) {
  const n = cuenta(), t = total(), caja = $("[data-lineas]");
  for (const c of $$("[data-cantidad]")) {
    const q = estado.items[c.dataset.cantidad] || 0, p = productos[c.dataset.cantidad];
    c.classList.toggle("tiene", q > 0);
    $("output", c).textContent = q;
    $("[data-suma]", c).setAttribute("aria-label", q ? `Agregar otro: ${p.n}. Llevas ${q}` : `Agregar ${p.n}, ${pesos(p.p)}`);
  }
  // Las líneas se actualizan en su lugar: así el foco y el teclado no se pierden.
  const viejas = Object.fromEntries($$("[data-linea]", caja).map((l) => [l.dataset.linea, l]));
  for (const [id, q] of lineas()) {
    let l = viejas[id];
    if (!l) {
      const p = productos[id];
      l = document.createElement("li");
      l.className = "linea" + (nuevo ? " nueva" : ""); l.dataset.linea = id;
      l.innerHTML = `<div><b></b><small></small></div><span class="linea__monto"></span><div class="linea__pasos"><button type="button" data-resta="${id}"><svg class="icono" aria-hidden="true"><use href="#i-menos"/></svg></button><output></output><button type="button" data-suma="${id}" data-quieto><svg class="icono" aria-hidden="true"><use href="#i-mas"/></svg></button></div>`;
      $("b", l).textContent = p.n;
      $("small", l).textContent = pesos(p.p) + " c/u" + (p.nota ? `. ${p.nota}` : "");
      const [menos, mas] = $$("button", l); menos.setAttribute("aria-label", `Quitar ${p.n}`); mas.setAttribute("aria-label", `Agregar otro: ${p.n}`);
      caja.append(l);
    }
    $("output", l).textContent = q; $(".linea__monto", l).textContent = pesos(q * productos[id].p);
    delete viejas[id];
  }
  for (const l of Object.values(viejas)) {
    if (l.contains(document.activeElement)) ((l.nextElementSibling || l.previousElementSibling)?.querySelector("button") || $("#pedido")).focus({ preventScroll: true });
    l.remove();
  }
  for (const e of $$("[data-total]")) e.textContent = pesos(t);
  for (const e of $$("[data-cuenta]")) { if (e.textContent !== String(n) && nuevo && !calma()) { e.classList.remove("salto-n"); void e.offsetWidth; e.classList.add("salto-n"); } e.textContent = n; }
  $(".barra__pedido .cuenta").hidden = !n;
  $("[data-vacio]").hidden = n > 0;
  for (const s of ["[data-total-fila]", "[data-datos]", "[data-nota]", "[data-vaciar]", "[data-barrita]"]) $(s).hidden = !n;
  document.body.classList.toggle("con-barrita", n > 0);
  $("[data-enviar-texto]").textContent = n ? "Enviar pedido por WhatsApp" : "Escribir por WhatsApp";
  $("[data-enviar]").href = `https://wa.me/${wa}?text=${encodeURIComponent(mensaje())}`;
}

export function suma(ids, desde) {
  for (const id of ids) estado.items[id] = Math.min(50, (estado.items[id] || 0) + 1);
  pinta(true); guarda();
  anota(`${ids.map((id) => productos[id].n).join(" y ")}: agregado. Total ${pesos(total())}.`);
  document.dispatchEvent(new CustomEvent("pedido:suma", { detail: { ids, desde } }));
}
function resta(id) {
  const n = (estado.items[id] || 0) - 1;
  if (n > 0) estado.items[id] = n; else delete estado.items[id];
  pinta(false); guarda();
  anota(`${productos[id].n}: ${n > 0 ? "quedan " + n : "quitado"}. Total ${pesos(total())}.`);
}

export function iniciaPedido() {
  recuerda();
  const f = $("[data-datos]"), hora = $("[data-hora]");
  f.elements.cuando.value = estado.cuando; f.elements.hora.value = estado.hora; f.elements.nombre.value = estado.nombre; f.elements.nota.value = estado.nota;
  hora.hidden = estado.cuando !== "hora";
  const cambia = () => {
    estado.cuando = f.elements.cuando.value; estado.hora = f.elements.hora.value; estado.nombre = f.elements.nombre.value; estado.nota = f.elements.nota.value;
    hora.hidden = estado.cuando !== "hora";
    pinta(false); guarda();
  };
  f.addEventListener("input", cambia); f.addEventListener("change", cambia);
  f.addEventListener("submit", (e) => e.preventDefault());
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-suma],[data-resta],[data-combo],[data-vaciar]");
    if (!b) return;
    if (b.dataset.suma) suma([b.dataset.suma], b);
    else if (b.dataset.resta) resta(b.dataset.resta);
    else if (b.dataset.combo) suma(b.dataset.combo.split(","), b);
    else { estado.items = {}; pinta(false); guarda(); anota("Pedido vacío."); $("#pedido").focus({ preventScroll: true }); }
  });
  for (const a of $$("[data-ir-pedido]")) a.addEventListener("click", () => setTimeout(() => $("#pedido").focus({ preventScroll: true }), 30));
  pinta(false);
}
