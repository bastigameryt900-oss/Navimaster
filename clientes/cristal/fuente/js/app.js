import info from "../../medios/3d/patio.json";
import { $, $$, mira, quieta } from "./util.js";
import { carga } from "./cargar.js";
import { iniciaCamino, mando } from "./camino.js";
import { abreServicio, areas, comparador, consejos, historia, luces, pasos, servicios, titulos, visor, zonas } from "./partes.js";

const raiz = document.documentElement;

// ---------- barra, menú y muelle ----------
const barra = $("[data-barra]"), muelle = $("[data-muelle]"), menu = $("#menu"), boton = $(".barra__menu");
let y0 = scrollY;
const alMover = () => { const y = scrollY, baja = y > y0; if (Math.abs(y - y0) > 6) { barra.classList.toggle("sube", baja && y > innerHeight * 0.7); y0 = y; } muelle.classList.toggle("baja", y < innerHeight * 0.45 || cerca); };
const tapan = new Set(); let cerca = false;
mira([$("#ficha"), $(".pie")], (e, si) => { tapan[si ? "add" : "delete"](e); cerca = tapan.size > 0; alMover(); }); addEventListener("scroll", alMover, { passive: true }); alMover();
const abre = () => { menu.showModal(); raiz.classList.add("con-menu"); boton.setAttribute("aria-expanded", "true"); }, cierra = () => menu.open && menu.close();
$$("nav a", menu).forEach((a, i) => a.style.setProperty("--n", i));
boton.addEventListener("click", abre); $(".menu__cierra").addEventListener("click", cierra); menu.addEventListener("close", () => { raiz.classList.remove("con-menu"); boton.setAttribute("aria-expanded", "false"); });
const enlaces = $$(".barra__nav a, .muelle a[href^='#']");
mira($$("main > .seccion"), (s, si) => { if (si) for (const a of enlaces) { const es = a.hash === "#" + s.id || (s.id === "cierre" && a.hash === "#cotiza"); a.classList.toggle("aqui", es && !a.classList.contains("muelle__cotiza")); if (es) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); } }, "-50% 0px -50% 0px");

// ---------- de una parte a otra: la ola del logo tapa la pantalla y al bajar ya estás allá ----------
const salto = $(".salto"), nombre = $(".salto__nombre"); let saltando = false;
const COLORES = { inicio: ["#0e5bff", "#22c7f2"], nosotros: ["#22c7f2", "#ecfaff"], piscinas: ["#0b4fd1", "#22c7f2"], trabajos: ["#48661f", "#22c7f2"], jardines: ["#0f7a44", "#a6e34f"], proceso: ["#ff7a2f", "#ffc83d"], porque: ["#ff5d7d", "#ff7a2f"], zonas: ["#0b4fd1", "#7fe3ff"], consejos: ["#22c7f2", "#a6e34f"], preguntas: ["#ff5d7d", "#7b5cff"], cotiza: ["#06224a", "#ff7a2f"] };
const NOMBRES = { inicio: "Cristal Group", nosotros: "Nosotros", piscinas: "Piscinas", trabajos: "Trabajos", jardines: "Jardines", proceso: "Cómo trabajamos", porque: "Por qué elegirnos", zonas: "Zonas", consejos: "Consejos", preguntas: "Preguntas", cotiza: "Cotiza aquí" };
const lugar = (el) => Math.max(0, el.getBoundingClientRect().top + scrollY - (el.id === "ficha" ? 90 : 0));
const llega = (el, hash) => { scrollTo({ top: lugar(el), behavior: "instant" }); mando.salta?.(); if (hash) history.pushState(null, "", hash); const t = el.querySelector("h1, h2") || el; t.tabIndex = -1; t.focus({ preventScroll: true }); };
async function ve(el, hash) {
  if (saltando) return;
  const lejos = Math.abs(lugar(el) - scrollY) > innerHeight * 1.25, id = hash.slice(1);
  if (quieta.matches) return llega(el, hash);
  if (!lejos || !salto.animate) { scrollTo({ top: lugar(el), behavior: "smooth" }); history.pushState(null, "", hash); return; }
  saltando = true; const [a, b] = COLORES[id] || COLORES.inicio; salto.style.setProperty("--s1", a); salto.style.setProperty("--s2", b); nombre.textContent = NOMBRES[id] || ""; salto.style.visibility = "visible";
  const pasa = (de, hasta, dura, curva) => salto.animate([{ transform: `translateY(${de}%)` }, { transform: `translateY(${hasta}%)` }], { duration: dura, easing: curva, fill: "forwards" }).finished;
  nombre.animate([{ transform: "translateY(60%) rotate(3deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, delay: 190, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
  await pasa(125, 0, 620, "cubic-bezier(.6,0,.25,1)"); llega(el, hash); await new Promise((s) => setTimeout(s, 130));
  await pasa(0, -125, 720, "cubic-bezier(.7,0,.2,1)"); salto.style.visibility = ""; salto.getAnimations().forEach((x) => x.cancel()); saltando = false;
}
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href^='#']"); if (!a || a.classList.contains("salta") || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const el = document.getElementById(a.hash.slice(1)); if (!el) return; e.preventDefault(); cierra();
  if (a.dataset.abre) abreServicio(a.dataset.abre);
  if (a.dataset.pide) pide(a.dataset.pide); if (a.dataset.comuna) comuna(a.dataset.comuna);
  ve(el, a.hash);
});
addEventListener("popstate", () => { const el = location.hash ? document.getElementById(location.hash.slice(1)) : document.body; if (el) { scrollTo({ top: location.hash ? lugar(el) : 0, behavior: "instant" }); mando.salta?.(); } });

// ---------- formulario ----------
const ficha = $("#ficha"), nota = $(".ficha__nota");
const pide = (s) => { for (const c of $$("[name=servicio]", ficha)) if (c.value === s) c.checked = true; }, comuna = (c) => { for (const r of $$("[name=comuna]", ficha)) r.checked = r.value === c; quita("comuna"); };
const campo = (n) => $(`[data-campo=${n}]`, ficha), quita = (n) => { campo(n).classList.remove("mal"); $("input", campo(n)).removeAttribute("aria-invalid"); };
ficha.addEventListener("input", (e) => { const c = e.target.closest("[data-campo]"); if (c) quita(c.dataset.campo); });
ficha.addEventListener("submit", (e) => {
  e.preventDefault();
  const d = new FormData(ficha), n = String(d.get("nombre") || "").trim(), c = d.get("comuna"), s = d.getAll("servicio"), t = String(d.get("detalle") || "").trim();
  const malos = [["nombre", !n], ["comuna", !c]].filter(([k, mal]) => { campo(k).classList.toggle("mal", mal); if (mal) $("input", campo(k)).setAttribute("aria-invalid", "true"); return mal; });
  if (malos.length) { $("input", campo(malos[0][0])).focus(); return; }
  const texto = ["¡Hola Cristal Group! Quiero cotizar 👋", "", `• Nombre: ${n}`, `• Comuna: ${c}`, ...(s.length ? [`• Servicio: ${s.join(", ")}`] : []), ...(t ? [`• Detalle: ${t}`] : [])].join("\n");
  const url = `https://wa.me/${DATOS.wa}?text=${encodeURIComponent(texto)}`;
  nota.textContent = `¡Listo! Si WhatsApp no se abrió, escríbenos al ${DATOS.telefono}.`;
  // Como un enlace cualquiera: así lo abren también los navegadores que bloquean ventanas nuevas y los de Instagram y Facebook.
  const a = Object.assign(document.createElement("a"), { href: url, target: "_blank", rel: "noopener" }); document.body.append(a); a.click(); a.remove();
});

// ---------- todo lo demás ----------
titulos(); servicios(); pasos(); areas(); historia(); comparador(); zonas(); luces(); visor(); consejos();

const lienzo = $("#mundo");
const plan = (motivo) => { raiz.classList.add("sin-3d"); import("./estampas.js").then((m) => m.iniciaEstampas(lienzo)); if (PRUEBA) console.warn("sin 3D:", motivo); };
if (PRUEBA && new URLSearchParams(location.search).has("plano")) plan("a pedido");
else iniciaCamino(lienzo, carga, info).then(() => { lienzo.classList.add("vive"); raiz.classList.add("en-3d"); }, plan);
