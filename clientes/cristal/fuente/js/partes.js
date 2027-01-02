// Lo que pasa en cada parte de la página: títulos que entran, listas de servicios, historia de la piscina, comparador, zonas y fotos en grande.
import { $, $$, angosta, conMouse, cuadros, mira, quieta } from "./util.js";
import { entre, mezcla } from "./gl.js";
import { mando } from "./camino.js";
import { marcoFotos } from "./fotos.js";

// ---------- títulos ----------
/** Cada palabra queda en su propia caja para entrar por separado. Lo pintado con agua o pasto va entero. */
function enPalabras(el) {
  let n = 0;
  const caja = (hijo) => { const a = document.createElement("span"), b = document.createElement("span"); a.className = "palabra"; a.style.setProperty("--n", n++); b.append(hijo); a.append(b); return a; };
  const anda = (padre) => {
    for (const h of [...padre.childNodes]) {
      if (h.nodeType === 3) h.replaceWith(...h.data.split(/(\s+)/).filter(Boolean).map((p) => (/^\s+$/.test(p) ? document.createTextNode(" ") : caja(p))));
      else if (h.matches?.(".t-agua, .t-pasto")) { const hueco = document.createComment(""); h.replaceWith(hueco); hueco.replaceWith(caja(h)); } else if (h.nodeType === 1) anda(h);
    }
  };
  anda(el); return n;
}
export function titulos() {
  if (quieta.matches) return;
  const l = $$(".titulo, .gigante, .grande, .titular--cierre, .paso h3").filter((e) => e.getBoundingClientRect().top > innerHeight * 0.9);
  for (const e of l) { enPalabras(e); e.classList.add("por-ver"); }
  mira(l, (e, si, o) => { if (si) { e.classList.remove("por-ver"); o.unobserve(e); } }, "0px 0px -12% 0px");
  for (const e of $$("[data-palabras]")) {
    enPalabras(e); const p = $$(".palabra", e);
    const f = cuadros(() => { const r = e.getBoundingClientRect(), h = innerHeight; if (r.bottom < -h || r.top > h * 2) return false; const q = entre((h * 0.86 - r.top) / (r.height + h * 0.34)) * p.length; p.forEach((x, i) => (x.style.opacity = entre(q - i, 0.13, 1).toFixed(2))); return false; });
    addEventListener("scroll", f, { passive: true }); addEventListener("resize", f);
  }
}

// ---------- piscinas y jardines ----------
/** Cuánto hay que deslizar el carrusel para que le toque a cada tarjeta: la primera al empezar y la última al final, aunque quepan varias a la vez. */
function lugares(l, cada) {
  const max = l.scrollWidth - l.clientWidth, s = cada.map((c) => c.offsetLeft - cada[0].offsetLeft), k = s.findIndex((v) => v >= max - 1);
  if (k > 0) for (let i = k; i < s.length; i++) s[i] = s[k - 1] + ((max - s[k - 1]) * (i - k + 1)) / (s.length - k);
  return s;
}
const cual = (l, cada) => lugares(l, cada).reduce((m, v, i, s) => (Math.abs(v - l.scrollLeft) < Math.abs(s[m] - l.scrollLeft) ? i : m), 0);

/** Una lista de servicios. En pantallas anchas se abre de a uno y avanza sola hasta que alguien elige; en el teléfono se desliza. */
export function servicios() {
  for (const lista of $$("[data-servicios]")) {
    const seccion = lista.closest("[data-vista]"), cada = $$(".servicio", lista), botones = cada.map((c) => $("button", c)); let ahora = 0, solo = !quieta.matches, quien = 0, fija = false;
    const pon = (i) => {
      if (i !== ahora) { cada[ahora].classList.remove("activo"); cada[i].classList.add("activo"); ahora = i; seccion.dataset.vista = cada[i].dataset.de; }
      botones.forEach((b, k) => b.setAttribute("aria-expanded", String(angosta.matches || k === i)));
    };
    const centra = (i, suave = true) => { fija = true; lista.scrollTo({ left: lugares(lista, cada)[i], behavior: suave && !quieta.matches ? "smooth" : "instant" }); }; // La elegida queda fija hasta que alguien vuelva a deslizar.
    const para = () => { solo = false; lista.classList.remove("solo"); };
    botones.forEach((b, i) => b.addEventListener("click", () => { para(); pon(i); if (angosta.matches) centra(i); }));
    for (const e of ["pointerdown", "wheel", "keydown"]) lista.addEventListener(e, () => { fija = false; }, { passive: true });
    lista.addEventListener("scroll", () => {
      if (!angosta.matches || fija) return; cancelAnimationFrame(quien);
      quien = requestAnimationFrame(() => pon(cual(lista, cada)));
    }, { passive: true });
    lista.addEventListener("animationend", (e) => { if (e.animationName === "turno" && solo && !angosta.matches) pon((ahora + 1) % cada.length); });
    lista.addEventListener("focusin", para);
    mira([lista], (_, si) => lista.classList.toggle("solo", si && solo), "-30% 0px -30% 0px");
    angosta.addEventListener("change", () => { lista.scrollLeft = 0; pon(0); }); pon(0);
    lista.abre = (vista) => { const i = cada.findIndex((c) => c.dataset.de === vista); if (i < 0) return; para(); pon(i); if (angosta.matches) centra(i, false); };
  }
}
/** Abre un servicio por su nombre: lo usan los enlaces del pie. */
export const abreServicio = (vista) => $$("[data-servicios]").forEach((l) => l.abre(vista));

/** En el teléfono los pasos se deslizan y el patio los sigue. */
export function pasos() {
  const l = $("[data-pasos]"), seccion = l.closest("section"), cada = $$(".paso", l); let quien = 0;
  const pon = () => { if (!angosta.matches) { seccion.removeAttribute("data-vista"); return; } seccion.dataset.vista = cada[cual(l, cada)].dataset.vista; };
  l.addEventListener("scroll", () => { cancelAnimationFrame(quien); quien = requestAnimationFrame(pon); }, { passive: true }); angosta.addEventListener("change", pon); pon();
}

/** Pasar por un área la muestra en el patio. */
export function areas() {
  const t = $("[data-areas]"); if (!t || !conMouse.matches) return; const base = t.dataset.vista;
  for (const a of $$("[data-mira]", t)) { const ve = () => { t.dataset.vista = a.dataset.mira; }, sale = () => { t.dataset.vista = base; }; a.addEventListener("pointerenter", ve); a.addEventListener("pointerleave", sale); a.addEventListener("focus", ve); a.addEventListener("blur", sale); }
}

// ---------- trabajos ----------
const fotoDe = (ruta) => { const n = ruta.split("/").pop().split("?")[0]; return [ruta, ruta.replace(n, "z/" + n.replace(/(?:-\d+)?\.webp$/, ".jpg"))]; };
export function historia() {
  const h = $("[data-historia]"), lienzo = $(".historia__foto", h), cada = $$(".historia__pasos li", h), tarjetas = $$(".tarjeta", h), fotos = cada.map((c) => fotoDe($("figure a", c).getAttribute("href")));
  let marco = null, ve = false;
  const empieza = () => { if (marco || angosta.matches || quieta.matches) return; marco = marcoFotos(lienzo, { borde: 1, fuerza: 0.035 }); if (!marco) return; h.classList.add("vive"); fotos.forEach((f) => marco.pide(...f)); };
  const f = cuadros((t) => {
    if (!ve || !marco || angosta.matches || document.hidden) return false;
    const a = innerHeight, m = a * 0.5; let i = 0, u = 0;
    for (let k = 1; k < cada.length; k++) { const y = cada[k].getBoundingClientRect().top, p = entre((m + a * 0.32 - y) / (a * 0.64)); if (p > 0) { i = k - 1; u = p; } }
    marco.pinta(fotos[i], fotos[Math.min(i + 1, fotos.length - 1)], u, 0, t);
    for (const x of tarjetas) x.style.opacity = entre((x.getBoundingClientRect().bottom - a * 0.42) / (a * 0.26)).toFixed(3); // Se despide antes de pasar sobre el patio.
    return true;
  });
  mira([h], (_, si) => { ve = si; if (si) { empieza(); f(); } }, "60% 0px 60% 0px"); angosta.addEventListener("change", () => { empieza(); f(); });
}
export function comparador() {
  const c = $("[data-comparador] .comparador__marco"), r = $("input", c), lienzo = $("canvas", c), [despues, antes] = $$("img", c).map((i) => fotoDe(i.getAttribute("src")));
  let marco = null, ve = false, x = 0.5, meta = 0.5, listo = false, tocado = false;
  const f = cuadros((t) => {
    if (!ve || document.hidden) return false;
    x = quieta.matches ? meta : mezcla(x, meta, 0.2); c.style.setProperty("--x", (x * 100).toFixed(2) + "%");
    if (marco && marco.pinta(antes, despues, x, 1, t) && !listo) { listo = true; c.classList.add("vive"); }
    return !!marco || Math.abs(x - meta) > 0.001;
  });
  r.addEventListener("input", () => { tocado = true; meta = r.value / 100; f(); });
  mira([c], (_, si) => { ve = si; if (si) { if (!marco && !quieta.matches) marco = marcoFotos(lienzo, { fuerza: 0.018 }); f(); } }, "10% 0px 10% 0px");
  // La primera vez la barra se mueve sola para mostrar que se puede deslizar.
  mira([c], (_, si, o) => { if (!si) return; o.disconnect(); if (quieta.matches || tocado) return; const va = [0.82, 0.24, 0.5]; va.forEach((v, i) => setTimeout(() => { if (!tocado) { meta = v; f(); } }, 250 + i * 620)); }, "-28% 0px -28% 0px");
}

// ---------- zonas ----------
export function zonas() {
  const b = $$("[data-pueblo]"), orden = ["concon", "quillota", "villa-alemana"];
  for (const x of b) x.addEventListener("click", () => { for (const y of b) { const si = x === y; y.setAttribute("aria-pressed", String(si)); y.closest(".comuna").classList.toggle("activa", si); } mando.viaja?.(orden.indexOf(x.dataset.pueblo)); mando.pueblo = orden.indexOf(x.dataset.pueblo); });
}

export function luces() {
  const b = $(".luces"), t = $("span", b);
  b.addEventListener("click", () => { const si = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(si)); t.textContent = si ? "Apaga las luces" : "Enciende las luces"; mando.luces = si ? 1 : 0; });
}

// ---------- foto en grande ----------
export function visor() {
  const d = $(".visor"), i = $("img", d), p = $("figcaption", d);
  for (const a of $$("[data-grande]")) a.addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); const chica = $("img", a); i.src = a.href; i.alt = chica.alt; const w = +chica.getAttribute("width"), h = +chica.getAttribute("height"); i.width = w; i.height = h; i.style.width = `min(94vw, ${((82 * w) / h).toFixed(1)}vh, ${Math.max(w, 700)}px)`; p.textContent = a.dataset.grande; d.showModal(); });
  $("button", d).addEventListener("click", () => d.close()); d.addEventListener("click", (e) => { if (e.target === d || e.target.tagName === "FIGURE") d.close(); });
}

// ---------- consejos ----------
export const consejos = () => mira($$(".consejo"), (e, si) => e.classList.toggle("se-mueve", si));
