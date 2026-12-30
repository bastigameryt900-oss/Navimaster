import { $, $$, calma, conCuadros, entre, pide, suave } from "./util.js";

export function iniciaBarra() {
  const b = $("[data-barra]"), boton = $(".barra__menu");
  const abre = (si) => { b.classList.toggle("abierta", si); boton.setAttribute("aria-expanded", String(si)); $("use", boton).setAttribute("href", si ? "#i-equis" : "#i-menu"); };
  boton.addEventListener("click", () => abre(!b.classList.contains("abierta")));
  b.addEventListener("keydown", (e) => { if (e.key === "Escape" && b.classList.contains("abierta")) { abre(false); boton.focus(); } });
  for (const a of $$(".menu a")) a.addEventListener("click", () => abre(false));
  document.addEventListener("pointerdown", (e) => { if (!b.contains(e.target)) abre(false); });
  conCuadros(() => { b.classList.toggle("fija", b.getBoundingClientRect().top <= 0 && scrollY > 6); return false; });
}

/** --p va de 0 a 1 mientras cada parte entra en la pantalla. */
export function iniciaEntradas() {
  const partes = [["[data-ver]", .95, .35], ["[data-cierre]", .8, .05], ["[data-parada] .calle", 1.0, .45]].flatMap(([s, a, b]) => $$(s).map((e) => ({ e, a, b, p: -1 })));
  const columnas = $$("[data-muro] ul"), muro = $("[data-muro]");
  conCuadros(() => {
    if (calma()) return false;
    const h = innerHeight;
    for (const x of partes) {
      const r = x.e.getBoundingClientRect(), p = suave(entre((h * x.a - r.top) / (h * (x.a - x.b)), 0, 1));
      if (r.top > h * 1.6 && x.p === 0) continue;
      if (Math.abs(p - x.p) > .0008) { x.p = p; x.e.style.setProperty("--p", p.toFixed(4)); }
    }
    const r = muro.getBoundingClientRect();
    if (r.top < h && r.bottom > 0) {
      const ancha = innerWidth >= 900, p = entre((h - r.top) / (h + r.height), 0, 1) - .5, f = ancha ? [90, -60, 130, -20] : [26, -26, 26, -26];
      columnas.forEach((c, i) => (c.style.transform = `translate3d(0,${(p * -f[i]).toFixed(1)}px,0)`));
    }
    return false;
  });
  // La barra de abajo se esconde cuando el pedido ya está a la vista
  const barrita = $("[data-barrita]");
  new IntersectionObserver((e) => barrita.classList.toggle("fuera", e[e.length - 1].isIntersecting), { rootMargin: "0px 0px -30% 0px" }).observe($("#pedido"));
}

/** En la portada, las manos se adelantan con el mouse y al bajar. */
export function iniciaEscena() {
  const e = $("[data-escena]"), m1 = $(".persona__mano--churrasco", e), m2 = $(".persona__mano--completo", e), lata = $(".helada", e), cuerpo = $(".persona__cuerpo", e);
  let mx = 0, my = 0, x = 0, y = 0;
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) $(".ventanilla").addEventListener("pointermove", (ev) => { mx = ev.clientX / innerWidth - .5; my = ev.clientY / innerHeight - .5; pide(); }, { passive: true });
  conCuadros(() => {
    if (calma()) return false;
    const r = e.getBoundingClientRect();
    if (r.bottom < 0) return false;
    const baja = entre((scrollY) / innerHeight, 0, 1);
    x += (mx - x) * .09; y += (my - y) * .09;
    m1.style.transform = `translate3d(${(x * 9).toFixed(2)}px,${(y * 7 + baja * 5).toFixed(2)}px,0) scale(${(1 + baja * .05).toFixed(4)})`;
    m2.style.transform = `translate3d(${(x * 11).toFixed(2)}px,${(y * 8 + baja * 6).toFixed(2)}px,0) scale(${(1 + baja * .06).toFixed(4)})`;
    cuerpo.style.transform = `translate3d(${(x * -5).toFixed(2)}px,0,0)`;
    lata.style.transform = `translate3d(${(x * 20).toFixed(2)}px,0,0)`;
    return Math.abs(mx - x) + Math.abs(my - y) > .002;
  });
}

/** Lo que se agrega vuela hasta el pedido. */
export function iniciaVuelo() {
  document.addEventListener("pedido:suma", ({ detail: { desde } }) => {
    if (!desde) return;
    desde.classList.add("va"); clearTimeout(desde._va); desde._va = setTimeout(() => desde.classList.remove("va"), 1100);
    if (calma() || desde.closest(".linea") || !desde.animate) return;
    const origen = desde.closest(".prod")?.querySelector(".plato") || desde.closest(".coca__compra,.combos") && $(".lata") || null;
    const foto = origen ? $(".plato__foto, img", origen) : { "completo-italiano": $(".persona__mano--completo img"), "churrasco-italiano": $(".persona__mano--churrasco img"), bebida: $(".helada img") }[desde.dataset.suma] || $(`#${desde.dataset.suma || "churrasco-italiano"} .plato__foto`) || $(".bandeja img");
    if (!foto) return;
    const papel = $("[data-papel]").getBoundingClientRect(), barrita = $("[data-barrita]"), arriba = $(".barra__pedido");
    const visible = papel.top < innerHeight - 80 && papel.bottom > 60 && papel.width;
    const d = visible ? { left: papel.left + papel.width / 2, top: Math.max(papel.top, 60) + 60 } : (() => { const q = (barrita.offsetParent !== null || getComputedStyle(barrita).display !== "none" ? $(".barrita__n") : arriba).getBoundingClientRect(); return { left: q.left + q.width / 2, top: q.top + q.height / 2 }; })();
    const o = foto.getBoundingClientRect(), lado = Math.min(o.width, o.height, 210) || 90, ox = o.left + o.width / 2, oy = entre(o.top + o.height / 2, 60, innerHeight - 60);
    const v = document.createElement("div"); v.className = "volando"; v.style.width = v.style.height = lado + "px";
    const i = foto.cloneNode(); i.removeAttribute("class"); i.removeAttribute("loading"); i.alt = ""; i.style.cssText = `width:100%;height:100%;object-fit:${foto.closest(".plato") && !foto.closest(".plato--coca") ? "cover;border-radius:50%" : "contain"}`;
    v.append(i); document.body.append(v);
    const X = ox - lado / 2, Y = oy - lado / 2, fx = d.left - lado / 2, fy = d.top - lado / 2, alto = Math.min(Y, fy) - 90;
    const pasos = Array.from({ length: 13 }, (_, k) => { const t = k / 12, u = 1 - t, py = u * u * Y + 2 * u * t * alto + t * t * fy; return { transform: `translate3d(${X + (fx - X) * t}px,${py}px,0) rotate(${t * 300}deg) scale(${1 - t * .82})`, opacity: t > .92 ? .2 : 1 }; });
    v.animate(pasos, { duration: 720, easing: "cubic-bezier(.45,.05,.65,1)" }).onfinish = () => v.remove();
  });
}

/** Sabor que te deja sin palabras: cada cosa que agregas le da un mordisco al titular. */
export function iniciaMordida() {
  const m = $("[data-mordida]");
  if (!CSS.supports("mask-composite", "intersect")) return;
  let n = 0, vuelve = 0;
  const muerde = (k) => {
    clearTimeout(vuelve);
    n = Math.min(k, 3); m.dataset.n = n;
    if (!calma() && m.animate) m.animate([{ transform: "none" }, { transform: "translateX(-.05em) rotate(-1.4deg)" }, { transform: "translateX(.02em) rotate(.5deg)" }, { transform: "none" }], { duration: 260, easing: "ease-out" });
    if (n > 1) vuelve = setTimeout(() => { n = 1; m.dataset.n = 1; }, 4200);
  };
  setTimeout(() => muerde(1), calma() ? 0 : 1500);
  document.addEventListener("pedido:suma", () => { if (m.getBoundingClientRect().bottom > 0) muerde(n + 1); });
}
