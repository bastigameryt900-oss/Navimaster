/* Kenpo Karate Power Evolution: la grilla, el paso entre zonas, los horarios y el visor. */
(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const raiz = document.documentElement, RUTAS = raiz.dataset.modo === "rutas", BASE = raiz.dataset.raiz;
  const D = JSON.parse($("#datos").textContent), calma = matchMedia("(prefers-reduced-motion:reduce)");
  const contenido = $("#contenido"), paso = $("#paso"), hoja = $(".hoja", paso);
  const LLEGA = "cubic-bezier(.2,.9,.25,1)", IDA = "cubic-bezier(.7,0,.25,1)";
  const espera = ms => new Promise(ok => setTimeout(ok, ms)), cuadro = () => new Promise(ok => requestAnimationFrame(ok));
  const entre = (a, x, b) => Math.max(a, Math.min(b, x));

  /* ---------- letra que se estira como el cinturón ----------
     Cada palabra se mide una vez en cinco anchos; después solo se despeja el ancho que llena su parche. */
  const PASOS = [50, 75, 100, 125, 150], medidas = new Map();
  const regla = document.body.appendChild(Object.assign(document.createElement("div"), { className: "regla" })), testigo = regla.appendChild(document.createElement("span"));
  testigo.textContent = "Kenpo Evolution";
  function medir(textos) {
    textos = [...new Set(textos)].filter(t => t && !medidas.has(t)); if (!textos.length) return;
    regla.replaceChildren(testigo, ...textos.flatMap(t => PASOS.map(w => { const s = document.createElement("span"); s.textContent = t; s.style.fontVariationSettings = `"wght" 900,"wdth" ${w}`; return s; })));
    const an = [...regla.children].slice(1).map(s => s.getBoundingClientRect().width / 100);
    textos.forEach((t, k) => medidas.set(t, an.slice(k * 5, k * 5 + 5)));
  }
  function ajustar(amb = document) {
    const l = $$(".ajusta", amb).map(e => { const caja = e.parentElement; return { e, t: e.textContent.trim(), W: caja.clientWidth - 1, F: parseFloat(getComputedStyle(caja).fontSize) }; }).filter(x => x.W > 0);
    medir(l.map(x => x.t));
    for (const { e, t, W, F } of l) {
      const a = medidas.get(t); if (!a) continue;
      const pide = W / F; let f = F, w;
      if (pide <= a[0]) { w = 50; f = W / a[0]; }
      else if (pide >= a[4]) { w = 150; f = Math.min(F * 1.3, W / a[4]); }
      else { const k = a.findIndex(x => x > pide) - 1; w = PASOS[k] + 25 * (pide - a[k]) / (a[k + 1] - a[k]); }
      e.style.fontSize = f.toFixed(2) + "px"; e.style.fontVariationSettings = `"wght" 900,"wdth" ${w.toFixed(1)}`;
    }
  }
  let pedido = 0;
  addEventListener("resize", () => { cancelAnimationFrame(pedido); pedido = requestAnimationFrame(() => ajustar()); });
  // Un testigo cambia de ancho justo cuando el navegador empieza a usar la letra de verdad: ahí se mide de nuevo.
  let ancho = testigo.offsetWidth;
  new ResizeObserver(() => { if (testigo.offsetWidth === ancho) return; ancho = testigo.offsetWidth; medidas.clear(); ajustar(); }).observe(testigo);

  /* ---------- videos de la grilla: solo cuando se ven ---------- */
  const ahorra = calma.matches || navigator.connection?.saveData;
  const ojo = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: si }) => {
    if (!si) return v.pause();
    if (!v.src) { v.muted = true; v.src = v.dataset.srcM && v.clientWidth * devicePixelRatio < 1000 ? v.dataset.srcM : v.dataset.src; v.addEventListener("playing", () => requestAnimationFrame(() => v.classList.add("va")), { once: true }); }
    v.play().catch(() => {});
  }), { rootMargin: "60px" });

  /* ---------- próxima clase, siempre en hora de Chile ---------- */
  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"], min = h => +h.slice(0, 2) * 60 + +h.slice(3);
  function proxima() {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Santiago", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const hoy = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), m = +p.hour * 60 + +p.minute;
    for (let k = 0; k < 8; k++) {
      const dia = (hoy + k) % 7, s = D.sedes.find(x => x.dias.includes(dia));
      if (s && (k || m < min(s.a))) return { s, dia, k, curso: !k && m >= min(s.de), falta: k * 1440 + min(s.de) - m };
    }
  }
  const cuantos = (n, u) => `${n} ${u}${n === 1 ? "" : "s"}`;
  function horario(amb) {
    const { s, dia, k, curso, falta } = proxima();
    $$("[data-proxima]", amb).forEach(e => {
      $(".ajusta", e).textContent = curso ? "Ahora" : k === 0 ? "Hoy" : k === 1 ? "Mañana" : DIAS[dia];
      $(".hora", e).textContent = curso ? `Hasta ${s.a}` : s.de; $(".donde", e).textContent = s.n;
    });
    $$("[data-semana]", amb).forEach(e => { e.style.setProperty("--dia", (dia + 6) % 7); $$("li", e).forEach(li => li.classList.toggle("toca", +li.dataset.d === dia)); });
    $$("[data-prox-tit]", amb).forEach(e => e.textContent = curso ? "Clase en curso" : "Próxima clase");
    const d = Math.floor(falta / 1440), h = Math.floor(falta % 1440 / 60), m = falta % 60;
    $$("[data-falta]", amb).forEach(e => e.textContent = curso ? `Empezó a las ${s.de}.` : d ? `Faltan ${cuantos(d, "día")}${h ? ` y ${cuantos(h, "hora")}` : ""}.` : h ? `Faltan ${cuantos(h, "hora")}${m ? ` y ${cuantos(m, "minuto")}` : ""}.` : `Empieza en ${cuantos(m, "minuto")}.`);
  }
  setInterval(() => { horario(contenido); ajustar(contenido); }, 30000);

  /* ---------- cinturones colgados: se mecen al pasar el dedo o al bajar la página ---------- */
  const colgados = [];
  function colgar(c) {
    const b = $$("i", c).map((e, k) => ({ e, k, a: 0, w: 0 })), pieza = c.closest(".pieza"); let anda = false, t0 = 0, ux = null;
    const mece = t => {
      const dt = Math.min(.032, (t - t0) / 1000 || .016); t0 = t; let e = 0;
      for (const x of b) { x.w += (-70 * x.a - 2.2 * x.w) * dt; x.a += x.w * dt; e = Math.max(e, Math.abs(x.a), Math.abs(x.w) / 9); x.e.style.transform = `rotate(${x.a.toFixed(3)}deg)`; }
      if (e > .04 && c.isConnected) requestAnimationFrame(mece); else anda = false;
    };
    const dale = f => { b.forEach(f); if (!anda) { anda = true; t0 = performance.now(); requestAnimationFrame(mece); } };
    const roza = x => {
      const r = c.getBoundingClientRect(), px = x - r.left;
      if (ux !== null && px !== ux) dale(q => { const cx = (q.k + .5) * r.width / 8; if ((cx - ux) * (cx - px) <= 0 || Math.abs(cx - px) < 12) q.w = entre(-190, q.w + (px - ux) * 11, 190); });
      ux = px;
    };
    pieza.addEventListener("pointermove", e => e.pointerType === "mouse" && roza(e.clientX));
    pieza.addEventListener("touchmove", e => roza(e.touches[0].clientX), { passive: true });
    for (const n of ["pointerleave", "touchend"]) pieza.addEventListener(n, () => ux = null);
    colgados.push({ c, dale });
  }
  const mecer = () => { for (const { c, dale } of colgados) if (c.isConnected) dale(q => q.w += 46 * Math.sin(1 + q.k * 1.7)); };
  let antes = 0;
  addEventListener("scroll", () => {
    const v = entre(-60, scrollY - antes, 60); antes = scrollY;
    if (!calma.matches && Math.abs(v) > 2) for (const { c, dale } of colgados) if (c.isConnected) dale(q => q.w += v * (.12 + .1 * Math.sin(q.k * 2.4)));
  }, { passive: true });

  /* ---------- amarrar y soltar un cinturón ---------- */
  function amarrar(c, d = 0) {
    const [iz, de, pi, pd, nu] = ["iz", "de", "pi", "pd", "nu"].map(k => $("." + k, c)), o = (duration, delay, easing = "ease-in-out") => ({ duration, delay: d + delay, easing, fill: "backwards" });
    const cae = s => [{ transform: `rotate(${84 * s}deg) scale(.6,.2)`, opacity: 0 }, { transform: `rotate(${50 * s}deg) scale(.9,.7)`, opacity: 1, offset: .1 }, { transform: `rotate(${-16 * s}deg)`, offset: .38 }, { transform: `rotate(${8 * s}deg)`, offset: .62 }, { transform: `rotate(${-3 * s}deg)`, offset: .82 }, { transform: "none" }];
    return [
      iz.animate([{ transform: "translateX(-102%)" }, { transform: "none" }], o(330, 0, LLEGA)), de.animate([{ transform: "translateX(102%)" }, { transform: "none" }], o(330, 0, LLEGA)),
      nu.animate([{ transform: "scale(.15) rotate(-80deg)", opacity: 0 }, { transform: "scale(1.16) rotate(7deg)", opacity: 1, offset: .5 }, { transform: "scale(.96) rotate(-2deg)", offset: .76 }, { transform: "none" }], o(370, 230)),
      pi.animate(cae(1), o(860, 270)), pd.animate(cae(-1), o(860, 285)),
    ];
  }
  function soltar(c, d = 0) {
    const o = (duration, delay, easing = "ease-in") => ({ duration, delay: d + delay, easing, fill: "both" });
    return [
      $(".pi", c).animate([{ transform: "none", opacity: 1 }, { transform: "rotate(60deg) scale(.7,.3)", opacity: 0 }], o(170, 0)), $(".pd", c).animate([{ transform: "none", opacity: 1 }, { transform: "rotate(-60deg) scale(.7,.3)", opacity: 0 }], o(170, 0)),
      $(".nu", c).animate([{ transform: "none", opacity: 1 }, { transform: "scale(1.12) rotate(-8deg)", opacity: 1, offset: .35 }, { transform: "scale(.2) rotate(80deg)", opacity: 0 }], o(200, 40)),
      $(".iz", c).animate([{ transform: "none" }, { transform: "translateX(-102%)" }], o(230, 150)), $(".de", c).animate([{ transform: "none" }, { transform: "translateX(102%)" }], o(230, 150)),
    ];
  }

  /* ---------- piezas de cada apartado ---------- */
  function rueda(s) {
    const b = $$("button", s), g = $$(".rueda g", s); let k = 0, t = 0;
    const pon = n => { k = n; b.forEach((x, j) => x.setAttribute("aria-pressed", j === n)); g.forEach((x, j) => x.classList.toggle("luz", j === n)); };
    pon(0); if (!calma.matches) t = setInterval(() => s.isConnected ? pon((k + 1) % 5) : clearInterval(t), 1700);
    b.forEach((x, j) => x.addEventListener("click", () => { clearInterval(t); pon(j); }));
  }
  function vitrina(s) {
    const c = $(".cinto", s), b = $$("[data-grado]", s); let turno = 0;
    b.forEach(x => x.addEventListener("click", async () => {
      const mio = ++turno; b.forEach(y => y.setAttribute("aria-pressed", y === x));
      $("[data-v-nombre]", s).textContent = x.dataset.n; $("[data-v-grado]", s).textContent = x.dataset.g; $("[data-v-texto]", s).textContent = x.dataset.d; ajustar(s);
      if (calma.matches) { c.dataset.c = x.dataset.c; return; }
      const fuera = soltar(c); await espera(360); if (mio !== turno) return;
      c.dataset.c = x.dataset.c; fuera.forEach(a => a.cancel()); $$("i", c).forEach(i => i.getAnimations().forEach(a => a.cancel())); amarrar(c);
    }));
  }
  function arma(f) {
    const v = f.closest(".vista"), globo = $("[data-globo]", v), va = $("[data-mandar]", v);
    f.trae = () => { const g = estado.arma; if (g) { for (const n of ["sede", "quien"]) $$(`[name=${n}]`, f).forEach(r => r.checked = r.value === g[n]); f.elements.parte.value = g.parte || ""; } escribe(); };
    const escribe = () => {
      const d = estado.arma = Object.fromEntries(new FormData(f)), s = D.sedes.find(x => x.id === d.sede), parte = d.parte.trim();
      const t = `Hola${parte ? `, soy ${parte}` : ""}. Quiero probar una clase de Kenpo en ${s.n} (${s.diasTxt.toLowerCase()}, ${s.de}).\n${d.quien === "ninos" ? "Es para un niño o una niña." : "Es para jóvenes o adultos."} ¿Qué necesito llevar?`;
      globo.textContent = t; va.href = `https://wa.me/${D.contacto.whatsapp}?text=${encodeURIComponent(t)}`;
    };
    f.addEventListener("input", escribe); f.addEventListener("submit", e => e.preventDefault()); f.trae();
  }

  /* ---------- cada vista: portada y ocho apartados ---------- */
  const estado = { arma: null }, vistas = {}, bajadas = {}, titulos = {};
  let actual = $(".vista").dataset.vista, destino = actual, acaba = null, portadaViva = null, faro = null;
  titulos[actual] = D.titulo; vistas[actual] = $(".vista").cloneNode(true);
  $$("template[data-vista]").forEach(t => { titulos[t.dataset.vista] = t.dataset.titulo; vistas[t.dataset.vista] = t; });
  const existe = id => Object.hasOwn(vistas, id);
  function tomar(id) {
    if (id === "portada" && portadaViva) return portadaViva;
    if (vistas[id].tagName !== "TEMPLATE") return vistas[id].cloneNode(true);
    const v = document.createElement("div"); v.className = "vista " + (id === "portada" ? "portada" : "apartado"); v.dataset.vista = id; v.append(document.importNode(vistas[id].content, true)); return v;
  }
  function montar(v) {
    const id = v.dataset.vista; horario(v); ajustar(v);
    if (!ahorra) $$("video[data-vivo]", v).forEach(x => ojo.observe(x));
    faro?.disconnect(); faro = null;
    if (v.montada) return; v.montada = true;
    if (id === "portada") portadaViva = v;
    $$("[data-colgador]", v).forEach(colgar); $$("[data-rueda]", v).forEach(rueda); $$("[data-vitrina]", v).forEach(vitrina); $$("[data-arma]", v).forEach(arma);
    const flota = $(".flota", v), cab = $(".cabeza", v), pie = $(".sigue", v);
    if (flota) { const se = new Map(); faro = new IntersectionObserver(es => { es.forEach(e => se.set(e.target, e.isIntersecting)); flota.classList.toggle("va", !se.get(cab) && !se.get(pie)); }); faro.observe(cab); faro.observe(pie); }
    document.dispatchEvent(new CustomEvent("vista", { detail: { id, el: v } }));
  }
  function poner(id, v, y, foco = true) {
    raiz.classList.add("visto"); contenido.replaceChildren(v); actual = id; montar(v);
    if (RUTAS) document.title = titulos[id];
    scrollTo(0, y); antes = scrollY; if (foco) (id === "portada" ? contenido : $("h1", v)).focus({ preventScroll: true });
  }

  /* ---------- el paso: el parche crece, el cinturón se amarra y todo sube a su lugar ---------- */
  const recorte = (t, r, b, l, radio = 0) => `inset(${t}px ${r}px ${b}px ${l}px round ${radio}px)`;
  function delRect(r, W, H) {
    const l = entre(0, r.left, W - 8), t = entre(0, r.top, H - 8), d = entre(0, W - r.right, W - l - 8), b = entre(0, H - r.bottom, H - t - 8);
    return recorte(t, d, b, l, 20);
  }
  function tela(cab) {
    const copia = cab.cloneNode(true); hoja.dataset.c = copia.dataset.c; $("h1", copia).removeAttribute("tabindex"); paso.append(copia); paso.hidden = false; ajustar(paso);
    const W = paso.clientWidth, H = paso.clientHeight, alto = copia.offsetHeight; return { copia, W, H, alto, medio: Math.max(0, (H - alto) * .4) };
  }
  // «fin» deja todo en su lugar aunque el paso se corte a la mitad.
  function guion(cambia, copia) {
    const anis = []; let listo = false;
    const fin = () => { if (listo) return; listo = true; cambia(); anis.forEach(a => a.cancel()); copia.remove(); paso.hidden = true; hoja.style.clipPath = ""; acaba = null; };
    acaba = fin; return { anis, fin, vivo: () => !listo };
  }
  const una = f => { let ya; return () => { if (!ya) { ya = true; f(); } }; };

  async function avanzar(id, v, y, desde) {
    const cab = $(".cabeza", v), { copia, W, H, alto, medio } = tela(cab), cambia = una(() => poner(id, v, y)), g = guion(cambia, copia);
    const lleno = recorte(0, 0, 0, 0), nudo = amarrar($(".cinto", copia), 120);
    g.anis.push(
      paso.animate([{ clipPath: desde ? delRect(desde, W, H) : recorte(H / 2, 0, H / 2, 0) }, { clipPath: lleno }], { duration: 400, easing: IDA }), paso.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 90 }),
      copia.animate([{ transform: `translateY(${medio}px)` }, { transform: `translateY(${medio}px)` }], { duration: 9000 }),
      $("h1", copia).animate([{ transform: "scaleX(.35)", opacity: 0 }, { transform: "scaleX(.8)", opacity: 1, offset: .35 }, { transform: "scaleX(1.035)", offset: .72 }, { transform: "none" }], { duration: 430, delay: 130, easing: "ease-out", fill: "backwards" }), ...nudo);
    await espera(620); if (!g.vivo()) return;
    cambia(); await cuadro(); await cuadro(); if (!g.vivo()) return;
    const sube = { duration: 440, easing: IDA, fill: "forwards" };
    g.anis.push(hoja.animate([{ clipPath: lleno }, { clipPath: recorte(0, 0, H - alto, 0) }], sube), copia.animate([{ transform: `translateY(${medio}px)` }, { transform: "none" }], sube), $(".volver", copia).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 240, fill: "forwards" }));
    $$(".entrada,.bento>*", v).slice(0, 7).forEach((e, k) => e.animate([{ transform: "translateY(60px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, delay: 90 + k * 45, easing: LLEGA, fill: "backwards" }));
    await espera(450); if (!g.vivo()) return;
    const va = nudo[3].currentTime; g.fin();
    if (va !== null) amarrar($(".cinto", cab), 120).forEach(a => a.currentTime = va);
  }

  async function volver(v, y, vieja, de) {
    const cab = $(".cabeza", vieja), r = cab.getBoundingClientRect(), { copia, W, H, alto, medio } = tela(cab), cambia = una(() => {
      poner("portada", v, y ?? 0); const p = $(`.p-${de}`, v); if (p && y === undefined) { p.scrollIntoView({ block: "center" }); antes = scrollY; }
    }), g = guion(cambia, copia), arriba = Math.max(-alto, r.top), lleno = recorte(0, 0, 0, 0);
    g.anis.push(
      hoja.animate([{ clipPath: recorte(0, 0, entre(0, H - arriba - alto, H), 0) }, { clipPath: lleno }], { duration: 360, easing: IDA, fill: "forwards" }),
      copia.animate([{ transform: `translateY(${arriba}px)` }, { transform: `translateY(${medio}px)` }], { duration: 360, easing: IDA, fill: "forwards" }), ...soltar($(".cinto", copia), 190));
    await espera(430); if (!g.vivo()) return;
    cambia(); await cuadro(); await cuadro(); if (!g.vivo()) return;
    const p = $(`.p-${de}`, v), q = p?.getBoundingClientRect(), hay = q && q.bottom > 0 && q.top < H;
    g.anis.push(
      hoja.animate([{ clipPath: lleno }, { clipPath: hay ? delRect(q, W, H) : recorte(0, 0, H, 0) }], { duration: 400, easing: IDA, fill: "forwards" }), hoja.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, delay: 310, fill: "forwards" }),
      $("h1", copia).animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.9)" }], { duration: 170, fill: "forwards" }));
    if (hay) p.animate([{ transform: "none" }, { transform: "scale(.965)", offset: .4 }, { transform: "scale(1.012)", offset: .74 }, { transform: "none" }], { duration: 420, delay: 330, easing: "ease-out" });
    await espera(425); g.fin(); mecer();
  }

  async function ir(id, { desde, y, empuja = true, seco = false } = {}) {
    if (id === destino && !acaba) return scrollTo({ top: 0, behavior: calma.matches ? "auto" : "smooth" });
    acaba?.(); const de = actual, vieja = $(".vista", contenido); if (id === de) return;
    destino = id; bajadas[de] = scrollY;
    if (empuja) { if (RUTAS) history.pushState({ id }, "", id === "portada" ? BASE : `${BASE}${id}/`); else location.hash = id; }
    const v = tomar(id);
    if (seco || calma.matches || !v.animate) { poner(id, v, y ?? 0); if (!seco) contenido.animate?.([{ opacity: 0 }, { opacity: 1 }], 150); return; }
    if (id === "portada") await volver(v, y, vieja, de); else await avanzar(id, v, y ?? 0, desde);
  }

  const deUrl = () => { const id = RUTAS ? location.pathname.slice(BASE.length).replace(/\/(index\.html)?$/, "") || "portada" : location.hash.slice(1) || "portada"; return existe(id) ? id : null; };
  history.scrollRestoration = "manual";
  addEventListener(RUTAS ? "popstate" : "hashchange", e => {
    if (visor.open) { cerrar(); if (RUTAS) return; }
    const id = deUrl(); if (id && id !== destino) ir(id, { empuja: false, y: bajadas[id] ?? (id === "portada" ? undefined : 0), seco: !!e.hasUAVisualTransition });
  });

  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest("a[data-ir]");
    if (a) {
      e.preventDefault(); if (a.dataset.sede) estado.arma = { quien: "adultos", parte: "", ...estado.arma, sede: a.dataset.sede };
      const id = a.dataset.ir; return void ir(id, { desde: a.getBoundingClientRect(), y: id === "portada" ? bajadas.portada : 0 });
    }
    const b = e.target.closest("[data-ver]"); if (!b) return;
    const G = { clases: () => D.clases.map(x => ({ video: `${BASE}medios/clases/${x.f}.mp4`, afiche: `${BASE}medios/posters/${x.f}.webp`, t: x.t, d: `${x.l}. ${x.d}` })), docs: () => D.docs.map(x => ({ img: `${BASE}medios/${x.f}.webp`, t: x.t, lupa: true })), galeria: () => D.galeria.map(x => ({ img: `${BASE}medios/fotos/${x.f}.webp`, t: x.t })) };
    abrir(G[b.dataset.grupo](), +b.dataset.ver, b);
  });

  /* ---------- visor: fotos, videos y láminas a pantalla completa ---------- */
  const visor = $("#visor"), pista = $(".pista", visor); let cosas = [], cual = 0, origen = null;
  const nuevo = (t, p = {}, ...h) => { const e = Object.assign(document.createElement(t), p); e.append(...h); return e; };
  async function llenar(k) {
    const x = cosas[k], f = pista.children[k]; if (!x || !f || f.lleno) return; f.lleno = true; const c = f.firstChild;
    if (x.yt) return void c.append(nuevo("iframe", { src: `https://www.youtube-nocookie.com/embed/${x.yt}?rel=0`, title: x.t, allow: "autoplay; encrypted-media; fullscreen", allowFullscreen: true }));
    const src = x.img || x.video || await x.traer().catch(() => null); if (!src) return void c.append(nuevo("p", { textContent: "No se pudo abrir. Revisa tu conexión." }));
    if (x.video || x.esVideo) { const v = nuevo("video", { src, controls: true, loop: true, playsInline: true, preload: "metadata" }); if (x.afiche) v.poster = x.afiche; c.append(v); if (k === cual) v.play().catch(() => {}); return; }
    const im = nuevo("img", { src, alt: x.t || "" }); c.append(im);
    if (x.lupa) im.addEventListener("click", e => {
      const r = im.getBoundingClientRect(), z = Math.min(r.width / im.naturalWidth, r.height / im.naturalHeight), donde = (q, a, ancho, real) => entre(0, (q - a - (ancho - real * z) / 2) / (real * z), 1);
      const px = donde(e.clientX, r.left, r.width, im.naturalWidth), py = donde(e.clientY, r.top, r.height, im.naturalHeight), si = c.classList.toggle("lupa");
      im.style.width = si ? Math.max(1100, c.clientWidth * 2.2) + "px" : ""; if (si) { c.scrollLeft = im.clientWidth * px - c.clientWidth / 2; c.scrollTop = im.clientHeight * py - c.clientHeight / 2; }
    });
  }
  function activar(k) {
    cual = k; llenar(k); llenar(k + 1); llenar(k - 1);
    [...pista.children].forEach((f, j) => { const v = $("video", f); if (v && j !== k) v.pause(); else v?.play().catch(() => {}); });
    $(".ant", visor).disabled = !k; $(".sig", visor).disabled = k === cosas.length - 1; for (const n of ["ant", "sig"]) $("." + n, visor).hidden = cosas.length < 2;
  }
  function abrir(lista, k, boton) {
    cosas = lista; origen = boton;
    pista.replaceChildren(...lista.map(x => nuevo("figure", {}, nuevo("div", { className: "cuadro" }), nuevo("figcaption", {}, nuevo("b", { textContent: x.t || "" }), ...(x.d ? [x.d] : []), ...(x.lupa ? [" Toca la lámina para acercarla."] : [])))));
    visor.showModal(); raiz.style.overflow = "hidden"; pista.scrollLeft = k * pista.clientWidth; activar(k); if (RUTAS) history.pushState({ visor: 1 }, "");
    if (!calma.matches && boton) visor.animate([{ clipPath: delRect(boton.getBoundingClientRect(), innerWidth, innerHeight) }, { clipPath: recorte(0, 0, 0, 0) }], { duration: 380, easing: IDA });
  }
  function cerrar() {
    const fin = () => { visor.close(); pista.replaceChildren(); raiz.style.overflow = ""; }; if (!visor.open) return;
    if (calma.matches || !origen?.isConnected) return fin();
    visor.animate([{ clipPath: recorte(0, 0, 0, 0) }, { clipPath: delRect(origen.getBoundingClientRect(), innerWidth, innerHeight) }], { duration: 280, easing: IDA, fill: "forwards" }).finished.then(a => { fin(); a.cancel(); }).catch(fin);
  }
  const pedirCierre = () => RUTAS && history.state?.visor ? history.back() : cerrar();
  const mover = d => pista.scrollTo({ left: (cual + d) * pista.clientWidth, behavior: calma.matches ? "auto" : "smooth" });
  $(".cerrar", visor).addEventListener("click", pedirCierre); $(".ant", visor).addEventListener("click", () => mover(-1)); $(".sig", visor).addEventListener("click", () => mover(1));
  visor.addEventListener("cancel", e => { e.preventDefault(); pedirCierre(); });
  visor.addEventListener("keydown", e => { if (e.key === "ArrowRight") mover(1); else if (e.key === "ArrowLeft") mover(-1); else return; e.preventDefault(); });
  let quieto = 0; pista.addEventListener("scroll", () => { clearTimeout(quieto); quieto = setTimeout(() => { const k = Math.round(pista.scrollLeft / pista.clientWidth); if (k !== cual && visor.open) activar(k); }, 90); }, { passive: true });

  /* ---------- arranque ---------- */
  window.Kenpo = { abrir, amarrar, ajustar, soltar, calma, RUTAS, BASE };
  montar($(".vista"));
  if (RUTAS) history.replaceState({ id: actual }, ""); else if (deUrl() && deUrl() !== actual) { destino = deUrl(); poner(destino, tomar(destino), 0, false); }
  // En la vista previa, lo que se alcanzó a escribir vuelve si la página se actualiza.
  const viva = !RUTAS && window.claude?.hot; viva?.snapshot?.(() => ({ arma: estado.arma }));
  viva?.ready?.(d => { if (d?.arma?.sede) { estado.arma = d.arma; $("[data-arma]", contenido)?.trae(); } });
  setTimeout(() => raiz.classList.add("visto"), 2600);
  // Los cinturones se dejan listos cuando el teléfono ya terminó con lo importante.
  if (!navigator.connection?.saveData) addEventListener("load", () => (window.requestIdleCallback || (f => setTimeout(f, 900)))(async () => {
    for (const c of ["blanco", "verde", "amarillo", "naranjo", "purpura", "azul", "cafe", "negro"]) { await Promise.all(["franja", "nudo", "punta-i", "punta-d"].map(p => new Promise(ok => { const m = new Image(); m.onload = m.onerror = ok; m.src = `${BASE}cinturon/${p}-${c}.webp`; }))); }
  }));
})();
