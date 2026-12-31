/* Área de alumnos. El material viaja cifrado (AES-GCM) y se abre aquí, en el teléfono, con el código de cada grado (PBKDF2).
   En esta página no hay nombres, listas ni claves. */
(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const { abrir: verEnGrande, amarrar, ajustar, calma, RUTAS, BASE } = window.Kenpo, subtle = window.crypto?.subtle, GUARDA = "nck-acceso";
  const COLOR = ["rojo", "blanco", "amarillo", "naranjo", "purpura", "azul", "verde", "cafe", "cafe", "cafe", "negro"];
  const NOMBRE = ["Programa", "Blanco", "Amarillo", "Naranjo", "Púrpura", "Azul", "Verde", "Café, 3er grado", "Café, 2do grado", "Café, 1er grado", "Negro"];

  /* ---------- cifrado ---------- */
  const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  const limpio = c => (c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const texto = b => new TextDecoder().decode(b);
  const llave = raw => subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const destapar = (k, b) => subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, k, b.slice(12));
  async function derivar(codigo, sal, vueltas) {
    const base = await subtle.importKey("raw", new TextEncoder().encode(codigo), "PBKDF2", false, ["deriveKey"]);
    return subtle.deriveKey({ name: "PBKDF2", salt: sal, iterations: vueltas, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  }
  async function bajar(ruta, opciones) {
    const r = await fetch(`${BASE}area/${ruta}`, opciones); if (!r.ok) throw new Error("red"); return new Uint8Array(await r.arrayBuffer());
  }
  let acceso = null, sesion = null, urls = new Map(), caja = null;

  async function probar(codigo) {
    acceso ??= JSON.parse(texto(await bajar("acceso.json", { cache: "no-store" })));
    const k = await derivar(codigo, bytes(acceso.salt), acceso.iters);
    for (const g of acceso.grants) {
      let permiso; try { permiso = JSON.parse(texto(await destapar(k, bytes(g)))); } catch { continue; }
      const grupos = await Promise.all(permiso.items.map(async i => ({ prog: i.t === "prog", n: i.lvl || 0, m: i.m, grado: i.gr || "", k: await llave(bytes(i.k)) })));
      return { cintos: grupos.filter(x => !x.prog).sort((a, b) => a.n - b.n), prog: grupos.find(x => x.prog), todo: /admin/i.test(permiso.nn || "") };
    }
    return null;
  }
  // El código también sirve si se escribe sin el NC del comienzo.
  const abrirCon = async c => (await probar(c)) || (c.length === 10 ? probar("NC" + c) : null);
  const manifiesto = async g => g.man ??= JSON.parse(texto(await destapar(g.k, await bajar("m/" + g.m))));
  function traer(g, id, tipo) {
    if (!urls.has(id)) { const p = bajar("d/" + id, { cache: "force-cache" }).then(b => destapar(g.k, b)).then(b => URL.createObjectURL(new Blob([b], { type: tipo }))); p.catch(() => urls.delete(id)); urls.set(id, p); }
    return urls.get(id);
  }

  /* ---------- piezas ---------- */
  function el(t, p = {}, ...h) {
    const e = document.createElement(t);
    for (const [k, v] of Object.entries(p)) if (k === "c") e.dataset.c = v; else if (k in e) e[k] = v; else e.setAttribute(k, v);
    e.append(...h.filter(x => x != null)); return e;
  }
  const icono = n => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), u = document.createElementNS("http://www.w3.org/2000/svg", "use"); s.setAttribute("class", "ico"); s.setAttribute("aria-hidden", "true"); u.setAttribute("href", "#i-" + n); s.append(u); return s; };
  const cinto = c => { const d = el("div", { className: "cinto", c, "aria-hidden": "true" }); for (const k of ["fr iz", "fr de", "pi", "pd", "nu"]) d.append(el("i", { className: k })); return d; };
  const titulo = (t, bajo) => el("header", { className: "suelto" }, el("h2", { className: "grande", textContent: t }), bajo ? el("p", { textContent: bajo }) : null);
  const nombre = t => el("h2", { className: "nombre", tabIndex: -1 }, el("span", { className: "ajusta", textContent: t }));
  const lista = (t, xs, c) => el("section", { className: "losa g-formas", c }, el("h2", { textContent: t }), el("ul", { className: "hebras" }, ...xs.map(x => el("li", { textContent: x }))));

  // Cada lámina se baja y se descifra recién cuando está por verse.
  const ojo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { ojo.unobserve(e.target); e.target.cargar(); } }), { rootMargin: "400px" });
  function lamina(g, tapa, tipo, t, video, tocar) {
    const im = el("img", { alt: "" }), b = el("button", { type: "button", className: "losa foto g-lam sin", c: "tela" }, im, video ? el("span", { className: "tocar" }, icono("play")) : null, el("span", { className: "sobre" }, el("b", { textContent: t })));
    b.cargar = () => { if (tapa) traer(g, tapa, tipo).then(u => { im.onload = () => b.classList.remove("sin"); im.src = u; }).catch(() => {}); };
    ojo.observe(b); b.addEventListener("click", () => tocar(b)); return b;
  }
  const paginas = (g, ps) => { const cosas = ps.map(p => ({ traer: () => traer(g, p.d, "image/webp"), t: p.t || `Página ${p.p}`, lupa: true })); return ps.map((p, k) => lamina(g, p.d, "image/webp", cosas[k].t, false, b => verEnGrande(cosas, k, b))); };
  const tecnicas = (g, ts) => ts.map(t => lamina(g, t.fotos[0], "image/webp", t.title, false, b => verEnGrande(t.fotos.map((f, k) => ({ traer: () => traer(g, f, "image/webp"), t: t.title, d: t.fotos.length > 1 ? `Foto ${k + 1} de ${t.fotos.length}` : "" })), 0, b)));
  const videos = (g, vs) => { const cosas = vs.map(v => ({ traer: () => traer(g, v.d, "video/mp4"), esVideo: true, t: v.title })); return vs.map((v, k) => lamina(g, v.poster, "image/jpeg", v.title, true, b => verEnGrande(cosas, k, b))); };
  const youtube = ys => ys.map(y => {
    const dentro = [icono("play"), el("span", { textContent: y.title }), el("small", { textContent: y.note || "En YouTube" })];
    if (!RUTAS) return el("a", { className: "losa g-yt", c: "tela", href: `https://www.youtube.com/watch?v=${encodeURIComponent(y.id)}`, target: "_blank", rel: "noopener" }, ...dentro);
    const b = el("button", { type: "button", className: "losa g-yt", c: "tela" }, ...dentro); b.addEventListener("click", () => verEnGrande([{ yt: encodeURIComponent(y.id), t: y.title, d: y.note || "" }], 0, b)); return b;
  });

  /* ---------- el material ya abierto ---------- */
  function botonera(g) {
    const uno = x => { const b = el("button", { type: "button", c: x.prog ? "rojo" : COLOR[x.n], "aria-pressed": String(x === g) }, x.prog ? icono("hoja") : el("i"), el("span", { textContent: x.prog ? "Programa general" : NOMBRE[x.n] })); b.addEventListener("click", () => pintar(x, true)); return b; };
    const d = el("div", { className: "grados", role: "group", "aria-label": "Elige qué estudiar" }, ...[...sesion.cintos].reverse().map(uno), uno(sesion.prog));
    requestAnimationFrame(() => { const a = $("[aria-pressed=true]", d); if (a) d.scrollLeft = a.offsetLeft - d.offsetLeft - 4; }); return d;
  }
  let turno = 0;
  async function pintar(g, tocado) {
    const mio = ++turno, c = COLOR[g.n]; sesion.ultimo = g;
    const cab = g.prog
      ? el("section", { className: "losa g-grado g-prog", c }, el("div", {}, nombre("Programa general"), el("p", { textContent: "Los documentos base del American Kenpo: historia, principios, promesas y matriz de exámenes." })))
      : el("section", { className: "losa g-grado", c: "tela" }, el("div", { className: "muestra" }, cinto(c)), el("div", {}, nombre(NOMBRE[g.n]), el("p", { className: "dato", textContent: g.grado }), el("p", { className: "resumen" })));
    const espera = el("p", { className: "espera", role: "status", textContent: "Abriendo el material…" });
    caja.replaceChildren(botonera(g), cab, espera); ajustar(caja); if (!g.prog && !calma.matches) amarrar($(".cinto", cab), 80);
    if (tocado) $("h2", cab).focus({ preventScroll: true });
    let m; try { m = await manifiesto(g); } catch { if (mio === turno) espera.textContent = "No se pudo abrir el material. Revisa tu conexión y vuelve a tocar el grado."; return; }
    if (mio !== turno || !caja.isConnected) return;
    const r = $(".resumen", cab); if (r) r.textContent = m.resumen || "";
    const partes = [];
    if (g.prog) {
      if (m.pdf && RUTAS) {
        const b = el("button", { type: "button", className: "boton" }, icono("hoja"), el("span", { textContent: "Descargar en PDF" }));
        b.addEventListener("click", async () => { b.disabled = true; try { el("a", { href: await traer(g, m.pdf.d, "application/pdf"), download: m.pdf.nombre || "programa-kenpo.pdf" }).click(); } catch { $("span", b).textContent = "No se pudo. Toca otra vez"; } b.disabled = false; });
        cab.append(b);
      }
      partes.push(...paginas(g, m.paginas || []));
    } else {
      if (m.forms?.length) { cab.classList.add("con-formas"); partes.push(lista("Formas y sets", m.forms, c)); ajustar(cab); }
      if (m.plans?.length) partes.push(titulo("Programa del grado", "Toca una página para verla en grande."), ...paginas(g, m.plans));
      if (m.techniques?.length) partes.push(titulo("Técnicas de defensa"), ...tecnicas(g, m.techniques));
      if (m.videos?.length) partes.push(titulo("Videos del dojo"), ...videos(g, m.videos));
      if (m.youtube?.length) partes.push(titulo("Videos de referencia"), ...youtube(m.youtube));
    }
    const salir = el("button", { type: "button", className: "salir", textContent: "Cerrar mi material" }); salir.addEventListener("click", cerrarTodo);
    partes.push(el("div", { className: "suelto g-ancho" }, el("p", { textContent: "Ciérralo si estás en un teléfono prestado." }), salir));
    espera.replaceWith(...partes);
    if (!calma.matches) partes.slice(0, 8).forEach((e, k) => e.animate([{ transform: "translateY(40px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, delay: k * 45, easing: "cubic-bezier(.2,.9,.25,1)", fill: "backwards" }));
  }
  let vacia = null;
  function cerrarTodo() {
    turno++; sesion = null; acceso = null; try { sessionStorage.removeItem(GUARDA); } catch {}
    urls.forEach(p => p.then(u => URL.revokeObjectURL(u)).catch(() => {})); urls = new Map();
    caja.replaceChildren(...vacia.cloneNode(true).childNodes); preparar(); scrollTo({ top: 0 }); $("input", caja)?.focus({ preventScroll: true });
  }

  /* ---------- la entrada ---------- */
  function preparar() {
    const f = $("[data-llave]", caja), i = $("input", f), b = $("button", f), rotulo = $("span", b), aviso = $("[data-aviso]", f), dice = rotulo.textContent; let ocupado = false;
    async function entrar(codigo, solo) {
      if (ocupado) return; ocupado = true; b.disabled = true; rotulo.textContent = "Abriendo…"; aviso.textContent = "";
      let s = null, falla = "";
      try { s = await abrirCon(codigo); } catch { falla = "No se pudo cargar. Revisa tu conexión e intenta otra vez."; }
      ocupado = false; b.disabled = false; rotulo.textContent = dice; if (!f.isConnected) { if (s) sesion = s; return; }
      if (s) { sesion = s; try { sessionStorage.setItem(GUARDA, codigo); } catch {} i.blur(); await pintar(s.cintos.at(-1) || s.prog); if (!solo) { $("h2", caja)?.focus({ preventScroll: true }); caja.scrollIntoView({ block: "start", behavior: calma.matches ? "auto" : "smooth" }); } return; }
      if (solo && !falla) { try { sessionStorage.removeItem(GUARDA); } catch {} return; }
      aviso.textContent = falla || "Ese código no abre ningún grado. Son las letras NC y dos grupos de cinco."; i.setAttribute("aria-invalid", "true"); i.focus();
      if (!calma.matches) i.animate([0, -9, 8, -6, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), 340);
    }
    f.addEventListener("submit", e => {
      e.preventDefault(); const c = limpio(i.value);
      if (!subtle) { aviso.textContent = "Este navegador no puede abrir el material. Entra con la dirección que empieza con https."; return; }
      if (c.length < 10) { aviso.textContent = "El código está incompleto. Son las letras NC y dos grupos de cinco."; i.focus(); return; }
      entrar(c);
    });
    i.addEventListener("input", () => { i.removeAttribute("aria-invalid"); aviso.textContent = ""; });
    let c = null; try { c = sessionStorage.getItem(GUARDA); } catch {} if (c && subtle) entrar(c, true);
  }
  function iniciar(v) {
    const a = $("[data-area]", v); if (!a || a === caja) return; caja = a; vacia ??= a.cloneNode(true);
    if (sesion) pintar(sesion.ultimo || sesion.cintos.at(-1) || sesion.prog); else preparar();
  }
  document.addEventListener("vista", e => { if (e.detail.id === "alumnos") iniciar(e.detail.el); });
  const ya = $(".vista[data-vista=alumnos]"); if (ya) iniciar(ya);
})();
