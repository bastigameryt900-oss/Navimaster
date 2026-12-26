import type { Mundo } from "@/lib/paleta";
import { dondeSeToco } from "@/lib/movimiento";
import { $, $$, alBajar, entre, guardado, quieto, raiz } from "./comun";
import { cerrar } from "./ajustes";
import { irA, irAPagina } from "./telon";

/** La cabecera se guarda al bajar y vuelve al subir; el anillo del logo rueda con la página. */
export function cabecera() {
  const cab = $(".cabecera")!;
  const ruedan = $$(".marca, .pie-marca, .cintas");
  const recorrido = $(".subir-recorrido");
  const enlaces = $$<HTMLAnchorElement>('.secciones a[href^="#"]');
  const secciones = enlaces.map((a) => document.getElementById(a.hash.slice(1)));
  let antes = scrollY;
  let bajado = 0;
  alBajar(({ y, alto }) => {
    const d = y - antes;
    antes = y;
    bajado = d > 0 ? Math.max(0, bajado) + d : Math.min(0, bajado) + d;
    raiz.toggleAttribute("data-bajado", y > 24);
    raiz.toggleAttribute("data-lejos", y > alto * 1.2);
    if (y < 140 || bajado < -40) raiz.removeAttribute("data-esconde");
    else if (bajado > 90 && !menu.open) raiz.setAttribute("data-esconde", "");
    if (!quieto()) for (const r of ruedan) r.style.setProperty("--rueda", `${(y * 0.09).toFixed(1)}deg`);
    recorrido?.style.setProperty("--recorrido", entre(y / (document.body.scrollHeight - alto || 1)).toFixed(3));
    let aqui = -1;
    secciones.forEach((s, i) => s && s.getBoundingClientRect().top < alto * 0.4 && (aqui = i));
    enlaces.forEach((a, i) => (i === aqui ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  });
  cab.addEventListener("focusin", () => raiz.removeAttribute("data-esconde"));

  const menu = $<HTMLDialogElement>("#menu")!;
  const boton = $(".abre-menu")!;
  const [abrir, cierra] = [boton.getAttribute("aria-label")!, boton.dataset.cierra!];
  const resto = $$("main, footer, .flotantes, .avisos");
  const poner = (abierto: boolean) => {
    boton.setAttribute("aria-expanded", String(abierto));
    boton.setAttribute("aria-label", abierto ? cierra : abrir);
    resto.forEach((r) => (r.inert = abierto));
    document.body.style.overflow = abierto ? "hidden" : "";
    if (abierto) menu.show();
    else cerrar(menu);
  };
  boton.addEventListener("click", () => poner(!menu.open));
  menu.addEventListener("click", (e) => (e.target as Element).closest("a, [data-abre]") && poner(false));
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !menu.open) return;
    poner(false);
    boton.focus();
  });
  matchMedia("(min-width: 1180px)").addEventListener("change", (e) => e.matches && menu.open && poner(false));
}

/** Todos los enlaces del sitio: cerca, la página se desliza; lejos o en otra página, pasa el telón. */
export function enlaces() {
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== "_self")) return;
    const idioma = a.dataset.idioma;
    if (idioma) guardado.poner("aurora-lang", idioma);
    const destino = new URL(a.href);
    if (destino.origin !== location.origin && destino.protocol !== location.protocol) return;
    if (destino.origin !== location.origin) return;
    const aqui = destino.pathname === location.pathname && destino.search === location.search;
    const desde = dondeSeToco();
    const mundo = (a.closest<HTMLElement>("[data-mundo]:not(section, html, article)")?.dataset.mundo ?? raiz.dataset.mundo ?? "azul") as Mundo;
    if (aqui && destino.hash) {
      const id = decodeURIComponent(destino.hash.slice(1));
      const el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      if (id !== "contenido" && location.hash !== destino.hash) history.pushState(null, "", destino.hash);
      const suyo = el.closest<HTMLElement>("section[data-mundo], article[data-mundo]")?.dataset.mundo as Mundo | undefined;
      void irA(id === "contenido" ? "contenido" : id, desde, a.dataset.mundo ? mundo : (suyo ?? mundo), "directo" in a.dataset || id === "contenido");
      return;
    }
    if (aqui) return;
    e.preventDefault();
    // Al cambiar de idioma se sigue en la misma sección.
    if (idioma && !destino.hash) destino.hash = seccionActual();
    void irAPagina(destino.href, desde, (a.dataset.mundo as Mundo) ?? raiz.dataset.mundo ?? "azul");
  });
  addEventListener("popstate", () => {
    const el = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (el) void irA(el.id, { x: innerWidth / 2, y: innerHeight / 2 }, "azul", true);
  });
}
function seccionActual() {
  let id = "";
  for (const s of $$("main > section[id], main article section[id]")) if (s.getBoundingClientRect().top < innerHeight * 0.4) id = s.id;
  return id === "inicio" ? "" : id;
}
