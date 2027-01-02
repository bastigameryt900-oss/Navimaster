/** «En caso de video aburrido»: los Reels. El muro parte gris y el golpe lo llena de color. */
import { acota, BLANCO, COLORES as C, el, llega, mezcla, muelle, NOCHE, suave, titulo, tramo } from "../piezas.js";
import { baila, Cartel, entre, Persona, Placa, POSES, picto, pulso, telefono, tiembla, TIJERAS, ver } from "../senales.js";

const suelto = (padre, t, html, caja = 100) => el("suelto", `<svg viewBox="${-caja} ${-caja} ${caja * 2} ${caja * 2}" width="${t}" height="${t}" style="left:${-t / 2}px;top:${-t / 2}px">${html}</svg>`, padre);
export const caso = {
  muro: C.naranja, zocalo: "#ea5f00", riel: NOCHE, rielTinta: BLANCO, martillo: "azul", antes: { muro: "#b4b5b1", zocalo: "#9a9b97" },
  nombre: "Reels", titulo: ["Reels"], palabrasTitulo: 1, tituloColor: BLANCO, altoTitulo: 470, altoEnvase: 470, envaseX: 165,
  paradas: [{ llega: 50 }, { llega: 130 }, { llega: 197 }],
  precios: [
    { etiqueta: ["¿Ya lo grabaste?", "Lo editamos por"], desde: 0, precio: "$5.000", dicho: 6, color: BLANCO, tinta: NOCHE, acento: C.rojo, altoEtiqueta: 70 },
    { etiqueta: ["¿No has grabado?", "Creamos el video completo por"], desde: 9, precio: "$10.000", dicho: 17, cae: 74, color: C.azul, tinta: BLANCO, acento: C.amarillo, altoEtiqueta: 74, tallas: [1, 0.74] },
  ],
  adhesivo: ["desde", "$5.000"],
  pregunta: "Hola, quiero un Reel 🎬", respuesta: "¡Hola! Cuéntanos qué quieres mostrar y te ayudamos.",

  async monta(t) {
    const { D, P, Q, X, PISO, es, gente, respira, suena, sacude, cosas, vivos } = t;

    // ---------- 1. videos cortos y verticales para tus redes ----------
    const x1 = X(2), L1 = D + 50, CORTA = es[2], GIRA = es[4], REDES = es[7];
    const tel = telefono(cosas, { x: x1, y: 690, w: 484, h: 866, fondo: NOCHE });
    const escena = el("", `<svg viewBox="-700 -700 1400 1400" width="1400" height="1400" style="position:absolute;left:0;top:0">
      <rect class="fondo" x="-700" y="-700" width="1400" height="1400"/><g class="sol"></g><rect class="suelo" x="-700" width="1400" height="900"/><g class="quien"></g></svg>`, tel.pantalla);
    Object.assign(escena.style, { position: "absolute", left: `${(484 * 0.928) / 2 - 700}px`, top: `${(866 - 484 * 0.072) / 2 - 700}px`, width: "1400px", height: "1400px", transformOrigin: "50% 50%" });
    const [fondo, sol, suelo] = [".fondo", ".sol", ".suelo"].map((c) => escena.querySelector(c)), artista = new Persona(escena.querySelector(".quien"), {});
    sol.innerHTML = Array.from({ length: 14 }, (_, i) => `<path d="M0 0L${Math.cos((i / 14) * 6.2832 - 0.12) * 1100} ${Math.sin((i / 14) * 6.2832 - 0.12) * 1100}L${Math.cos((i / 14) * 6.2832 + 0.12) * 1100} ${Math.sin((i / 14) * 6.2832 + 0.12) * 1100}z" fill="${C.rosa ?? "#ff4f8b"}"/>`).join("");
    // La línea de tiempo: larguísima, hasta que la cortan.
    const LARGO = 860, CORTE = 236, tira = (w, x) => { const p = new Placa(cosas, { x: x + w / 2, y: 1046, w, h: 84, color: "#e6e8ee", r: 20, borde: 0, tornillos: false, grosor: 14 }); p.dibujo(Array.from({ length: Math.ceil(w / 56) }, (_, i) => `<rect x="${12 + i * 56}" y="14" width="44" height="56" rx="8" fill="${["#9aa0ad", "#aeb4c0"][i % 2]}"/>`).join("")); p.e.style.transform = "translateZ(70px)"; return p; };
    const [queda, sobra] = [tira(CORTE, x1 - LARGO / 2), tira(LARGO - CORTE, x1 - LARGO / 2 + CORTE)];
    const dura = new Placa(cosas, { x: x1 + 298, y: 410, w: 220, h: 96, color: NOCHE, tinta: BLANCO, r: 30, borde: 0, tornillos: false, grosor: 14 });
    dura.e.style.transform = "translateZ(80px)";
    const reloj = el("", "10:00", dura.cara);
    Object.assign(reloj.style, { position: "absolute", inset: "0", textAlign: "center", font: "700 64px/94px Rubik" });
    const tijera = suelto(vivos, 300, "", 130), hojas = tijera.querySelector("svg");
    tijera.style.filter = "drop-shadow(12px 18px 7px rgb(0 0 20 / .36))";
    const redes = [["corazon", C.rojo, BLANCO], ["comenta", BLANCO, C.azul], ["comparte", C.amarillo, NOCHE]].map(([cual, color, tinta], i) => {
      const p = new Placa(cosas, { x: x1 + 392, y: 560 + i * 188, w: 168, h: 168, forma: "disco", color, tinta, borde: 8, margen: 9, grosor: 18, tornillos: false });
      p.e.style.transform = "translateZ(60px)";
      p.dibujo(picto(cual, 84, [88, 86, 80][i], 88, tinta, color));
      suena(REDES - 9 + i * 5, "gota", { i });
      return { p, en: REDES - 9 + i * 5 };
    });
    const corazones = Array.from({ length: 7 }, (_, i) => suelto(vivos, 70 + (i % 3) * 22, `<g transform="translate(-50 -50)">${picto("corazon", 50, 50, 100, [C.rojo, BLANCO, C.amarillo][i % 3])}</g>`));
    const c1 = new Cartel(t, x1, { lineas: ["Videos cortos y verticales", "para tus redes,"], desde: 1, fuertes: [1, 3, 6], color: NOCHE, acento: C.amarillo });
    suena(L1 - 1, "chapa"); sacude(L1 - 1, 7); suena(CORTA - 1, "tijera"); sacude(CORTA, 6); suena(GIRA - 2, "gira"); sacude(GIRA + 4, 9);
    const yo1 = [x1 - 408, c1.techo, 1.5];
    gente.va(D + 37, L1 + 5, [X(1) - 330, PISO], yo1);
    gente.queda(L1 + 5, yo1, (f, n) => {
      if (n < CORTA + 4) return { ...POSES.golpea, tor: 8, h1: 62 + 10 * Math.sin(n / 2), h2: 66 + 10 * Math.sin(n / 2), c1: 6, c2: 2, p1: -26, r1: 10, p2: 24, r2: 26 };
      if (n < GIRA - 4) return respira(POSES.presenta)(f);
      if (n < GIRA + 6) return { ...POSES.empuja, tor: 20, h1: 112, h2: 124, alza: 74 * Math.sin(Math.PI * tramo(n, GIRA - 4, GIRA + 6)) };
      return baila((n - D) / 12, 1);
    }, { k: 1.5 });

    // ---------- 2. con ritmo y terminación profesional ----------
    const x2 = X(3), L2 = D + 130, RITMO = es[9], TERMINA = es[11], PRO = es[12], W = 640, H = 856;
    const marco = new Placa(cosas, { x: x2, y: 690, w: W, h: H, color: "#161b3d", r: 74, borde: 0, tornillos: false, grosor: 30 });
    const g2 = marco.dibujo(`<clipPath id="marco2"><rect x="18" y="18" width="${W - 36}" height="${H - 36}" rx="58"/></clipPath><clipPath id="ya2"><rect class="ya" x="0" y="0" width="0" height="${H}"/></clipPath>
      <g clip-path="url(#marco2)"><rect width="${W}" height="${H}" fill="#23242a"/>
        <g class="crudo"><rect x="44" y="120" width="${W - 88}" height="${H - 260}" fill="#8b8d90"/><rect x="44" y="620" width="${W - 88}" height="116" fill="#6f7174"/><g class="uno"></g></g>
        <g clip-path="url(#ya2)"><rect width="${W}" height="${H}" fill="url(#atardecer)"/><g class="sol2" transform="translate(${W / 2} 470)">${Array.from({ length: 12 }, (_, i) => `<path d="M0 0L${Math.cos((i / 12) * 6.2832 - 0.14) * 800} ${Math.sin((i / 12) * 6.2832 - 0.14) * 800}L${Math.cos((i / 12) * 6.2832 + 0.14) * 800} ${Math.sin((i / 12) * 6.2832 + 0.14) * 800}z" fill="#fff" opacity=".16"/>`).join("")}</g>
          <ellipse cx="${W / 2}" cy="742" rx="250" ry="46" fill="${NOCHE}" opacity=".25"/><g class="dos"></g></g>
        <g class="barras">${Array.from({ length: 12 }, (_, i) => `<rect class="barra" x="${40 + i * 47.5}" width="36" rx="12"/>`).join("")}</g>
        <rect class="luz2" y="0" width="14" height="${H}" fill="#fff"/></g>`);
    t.tintes.insertAdjacentHTML("beforeend", `<linearGradient id="atardecer" x1="0" y1="0" x2="0.5" y2="1"><stop stop-color="#ffc91f"/><stop offset=".5" stop-color="#ff5a3c"/><stop offset="1" stop-color="#7a2cf0"/></linearGradient>`);
    const [ya, luz2, crudo, sol2, barras] = [".ya", ".luz2", ".crudo", ".sol2"].map((c) => g2.querySelector(c)).concat([[...g2.querySelectorAll(".barra")]]);
    const [uno, dos] = [new Persona(g2.querySelector(".uno"), { color: "#3f4043" }), new Persona(g2.querySelector(".dos"), { color: NOCHE, orla: 5 })];
    const subtitulo = titulo(marco.cara, ["TU MARCA"], { x: 66, y: 74, ancho: W - 132, alto: 128, tope: 120 });
    Object.assign(subtitulo.t.style, { color: BLANCO, left: `${(W - subtitulo.t.offsetWidth) / 2}px`, textShadow: "0 6px 0 rgb(11 16 70 / .9), 0 0 3px rgb(11 16 70 / .8)" });
    const sello = suelto(vivos, 330, `<path fill="${C.verde}" stroke="#fff" stroke-width="5" d="${Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2, r = i % 2 ? 84 : 95; return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("")}z"/>${picto("visto", 0, 0, 104, BLANCO)}`);
    sello.style.filter = "drop-shadow(12px 18px 8px rgb(0 0 20 / .4))";
    const c2 = new Cartel(t, x2, { lineas: ["con ritmo y terminación", "profesional,"], desde: 8, fuertes: [1, 4], color: BLANCO, tinta: NOCHE, acento: C.rojo });
    const baile = [t.actor({ color: C.azul })];
    suena(L2 - 1, "chapa"); sacude(L2 - 1, 7); suena(RITMO, "fiesta"); suena(TERMINA, "barrido"); suena(PRO + 2, "sello"); sacude(PRO + 2, 11);
    const yo2 = [x2 - 424, c2.techo, 1.5];
    gente.va(D + 117, L2 + 5, yo1, yo2);
    gente.queda(L2 + 5, yo2, (f, n) => baila((n - D) / 12, n < TERMINA ? 1 : 2), { k: 1.5 });
    baile[0].salta(L2 - 6, L2 + 3, [x2 + 760, PISO], [x2 + 424, c2.techo], { alto: 200, k1: 1.5 });
    baile[0].queda(L2 + 3, [x2 + 424, c2.techo], (f, n) => baila((n - D) / 12, n < TERMINA ? 1 : 2), { k: 1.5, espejo: true });
    baile[0].salta(D + 183, D + 189, [x2 + 424, c2.techo], [x2 + 760, PISO], { alto: 60, k: 1.5 });
    baile[0].fuera(D + 190);

    // ---------- 3. sin pasar horas editando ----------
    const x3 = X(4), L3 = D + 197, HORAS = es[15], NO = es[16];
    const disco = new Placa(cosas, { x: x3, y: 690, w: 880, h: 880, forma: "disco", color: BLANCO, borde: 0, tornillos: false });
    const g3 = disco.dibujo(`<circle cx="440" cy="440" r="383" fill="none" stroke="${C.rojo}" stroke-width="82"/>
      <g transform="translate(300 300)"><circle r="112" fill="${NOCHE}"/><circle r="94" fill="#fff"/>${[0, 1, 2, 3].map((i) => `<path transform="rotate(${i * 90})" d="M0 -82v18" stroke="${NOCHE}" stroke-width="11" stroke-linecap="round"/>`).join("")}<path class="hora" d="M0 10V-46" stroke="${NOCHE}" stroke-width="15" stroke-linecap="round"/><path class="minuto" d="M0 12V-70" stroke="${C.rojo}" stroke-width="10" stroke-linecap="round"/></g>
      <g fill="${NOCHE}"><rect x="430" y="574" width="290" height="24" rx="8"/><rect x="672" y="590" width="22" height="134" rx="8"/><rect x="476" y="398" width="200" height="140" rx="16"/><rect x="562" y="530" width="28" height="50"/><rect x="236" y="606" width="140" height="22" rx="10"/><rect x="298" y="620" width="18" height="106" rx="8"/></g><rect class="vista" x="490" y="412" width="172" height="112" rx="8" fill="${C.celeste}"/><g class="lineas3">${[0, 1, 2].map((i) => `<rect x="502" y="${430 + i * 30}" width="148" height="18" rx="5" fill="#fff" opacity=".9"/>`).join("")}</g><g class="sentada"></g>
      <path class="raya" d="M170 170L710 710" stroke="${C.rojo}" stroke-width="82" stroke-linecap="butt" pathLength="100" stroke-dasharray="0 200"/>`);
    const [hora, minuto, raya, lineas3] = [".hora", ".minuto", ".raya", ".lineas3"].map((c) => g3.querySelector(c)), sentada = new Persona(g3.querySelector(".sentada"), { color: NOCHE });
    const c3 = new Cartel(t, x3, { lineas: ["sin pasar horas", "editando."], desde: 13, fuertes: [0, 3], color: NOCHE, acento: C.amarillo });
    suena(L3 - 1, "chapa"); sacude(L3 - 1, 6); for (let i = 0; i < 9; i++) suena(HORAS - 8 + i * 2.4, "tictac", { i }); suena(NO - 2, "resbala"); suena(NO + 6, "prohibe"); sacude(NO + 6, 12);
    // Salta a la parte alta del disco y se resbala por él: la barra roja se pinta a su paso.
    const alto3 = [x3 - 300, 372], bajo3 = [x3 + 330, 1002];
    gente.va(D + 183, L3 + 4, yo2, [x3 - 430, c3.techo, 1.5]);
    gente.queda(L3 + 4, [x3 - 430, c3.techo], respira(POSES.piensa), { k: 1.5 });
    gente.salta(NO - 15, NO - 3, [x3 - 430, c3.techo], alto3, { alto: 190, k: 1.5 });
    gente.hace(NO - 3, (n) => { const q = tramo(n, NO - 2, NO + 5) ** 1.35; return { pose: { ...POSES.cae, tor: -16, h1: -110, h2: 128, p1: 40, r1: 6, p2: 66, r2: 12 }, x: mezcla(alto3[0], bajo3[0], q), y: mezcla(alto3[1], bajo3[1], q), k: 1.5, gira: 22 * Math.min(1, q * 4) }; });
    gente.salta(NO + 5, NO + 13, bajo3, [x3 + 372, c3.techo], { alto: 80, k: 1.5 });
    gente.queda(NO + 13, [x3 + 372, c3.techo], (f) => ({ ...POSES.celebra, alza: 30 * Math.abs(Math.sin(f / 3.82)) }), { k: 1.5, espejo: true });
    gente.va(D + 255, P + 4, [x3 + 372, c3.techo, 1.5], [X(t.PRECIOS) - 290, PISO, 1.6]);

    return {
      async pinta(n, c) {
        // 1
        const v1 = t.alaVista(c, x1);
        for (const e of [tel, queda, sobra, dura, c1.p, ...redes.map((r) => r.p)]) ver(e.e, v1);
        const m = t.manos(), corta = n > L1 - 4 && n < GIRA - 2;
        ver(tijera, v1 && corta && m);
        if (corta && m) {
          const f = n - CORTA, abre = f < -6 ? 26 + 5 * Math.sin(n / 1.6) : f < 0 ? 34 : 34 * (1 - tramo(f, 0, 2)) + 24 * tramo(f, 5, 9);
          hojas.innerHTML = TIJERAS(abre, C.rojo);
          const ir = suave(tramo(n, CORTA - 7, CORTA - 1)) * (1 - suave(tramo(n, CORTA + 5, CORTA + 12)));
          tijera.style.transform = `translate(${mezcla(m.man2.x + 40, x1 - LARGO / 2 + CORTE, ir)}px,${mezcla(m.man2.y - 60, 1046 + 74, ir)}px) rotate(${mezcla(50, 0, ir)}deg) scale(${Math.max(0.01, muelle(n - L1 + 3, 2.4, 0.55)) * (1 - suave(tramo(n, GIRA - 9, GIRA - 2)))})`;
        }
        if (v1) {
          const vivo = tramo(n, GIRA, GIRA + 7), gira = -90 * (1 - muelle(n - GIRA + 2, 1.9, 0.5)), cae = llega(tramo(n, L1 - 7, L1 + 1));
          tel.pon({ si: n > L1 - 7, gira: n < L1 ? -90 + 8 * (1 - cae) : gira + 2 * tiembla(n, L1, 4, 1.5), dy: -900 * (1 - cae) - 46 * (1 - suave(tramo(n, GIRA - 2, GIRA + 5))), dz: 20 + 90 * pulso(n, GIRA + 1, 5) });
          escena.style.transform = `rotate(${-gira}deg)`;
          fondo.setAttribute("fill", vivo > 0 ? `color-mix(in oklab, #b9babb ${100 - vivo * 100}%, ${C.azul})` : "#b9babb");
          suelo.setAttribute("fill", vivo > 0 ? `color-mix(in oklab, #97999b ${100 - vivo * 100}%, #1a2fb8)` : "#97999b");
          suelo.setAttribute("y", mezcla(150, 300, suave(vivo)));
          sol.style.opacity = 0.85 * vivo;
          sol.setAttribute("transform", `rotate(${n * 1.4}) scale(${1 + 0.1 * pulso((n - D) % 12, 0, 3)})`);
          artista.color(vivo > 0.5 ? BLANCO : "#4a4b4e");
          const dormida = { ...POSES.cansa, tor: 26 + 3 * Math.sin(n / 9) };
          artista.pon(vivo <= 0 ? dormida : entre({ alza: 0, ...dormida }, { alza: 0, ...baila((n - D) / 12, n < REDES ? 0 : 2) }, vivo), { x: mezcla(-20, -36, vivo), y: mezcla(186, 352, suave(vivo)), k: mezcla(1.65, 2.55, suave(vivo)) });
          const f = n - CORTA;
          queda.pon({ si: n > L1 - 3 && n < GIRA + 3, k: llega(tramo(n, L1 - 3, L1 + 4)), dz: 70, dy: 900 * tramo(n, GIRA - 7, GIRA + 3) ** 2, gira: -40 * tramo(n, GIRA - 7, GIRA + 3) });
          sobra.pon({ si: n > L1 - 3 && f < 17, k: llega(tramo(n, L1 - 3, L1 + 4)), dz: 70, dx: 7 * Math.max(0, f), dy: f > 0 ? 3.4 * f * f - 12 * f : 0, gira: Math.max(0, f) * 3.4 });
          const nuevo = n >= CORTA + 3;
          reloj.textContent = nuevo ? "0:30" : `9:${String(42 + Math.floor((n - L1) / 4)).padStart(2, "0")}`;
          dura.pon({ si: n > L1 && n < REDES + 90, k: muelle(n - L1, 2.5, 0.55) * (1 + 0.2 * pulso(n, CORTA + 3, 4)), rx: n < CORTA + 3 ? 90 * tramo(n, CORTA, CORTA + 3) : -90 * (1 - tramo(n, CORTA + 3, CORTA + 6)), dz: 80 });
          dura.cara.style.background = nuevo ? C.verde : NOCHE;
          redes.forEach(({ p, en }, i) => { const a = muelle(n - en, 2.6, 0.45); p.pon({ si: n > en, k: Math.max(0.01, a) * (1 + 0.1 * pulso((n - D + i * 4) % 12, 0, 3)), gira: -40 * (1 - a) }); });
          c1.pinta(n);
        }
        corazones.forEach((h, i) => { const f = (n - REDES - i * 3) / 26, si = v1 && f > 0 && f < 1; ver(h, si); if (si) { h.style.transform = `translate(${x1 + 392 + 46 * Math.sin(f * 7 + i * 2) + (i - 3) * 12}px,${520 - 420 * f}px) rotate(${18 * Math.sin(f * 8 + i)}deg) scale(${Math.min(1, f * 5)})`; h.style.opacity = 1 - tramo(f, 0.7, 1); } });
        // 2
        const v2 = t.alaVista(c, x2);
        for (const e of [marco, c2.p]) ver(e.e, v2);
        const s = muelle(n - PRO - 2, 2.6, 0.5), cae2 = tramo(n, PRO - 5, PRO + 2);
        ver(sello, v2 && n > PRO - 5);
        sello.style.transform = `translate(${x2 + 236}px,${1000 - 60 * (1 - cae2)}px) rotate(${-14 + 30 * (1 - cae2)}deg) scale(${n < PRO + 2 ? mezcla(1.9, 0.92, cae2 ** 2) : 0.9 + 0.1 * s})`;
        sello.style.opacity = tramo(n, PRO - 5, PRO - 2);
        if (v2) {
          marco.cae(n - L2, { lado: -1 });
          c2.pinta(n);
          const q = suave(tramo(n, TERMINA - 1, TERMINA + 13)), b = (n - D) / 12, golpea = pulso((n - D) % 12, 0, 3.4);
          ya.setAttribute("width", W * q);
          luz2.setAttribute("x", W * q - 7);
          luz2.style.opacity = q > 0 && q < 1 ? 1 : 0;
          crudo.setAttribute("transform", `translate(${W / 2} ${H / 2}) rotate(${-7 + 1.5 * Math.sin(n / 3.1)}) translate(${-W / 2} ${-H / 2})`);
          sol2.setAttribute("transform", `translate(${W / 2} 470) rotate(${n * 1.2}) scale(${1 + 0.08 * golpea})`);
          uno.pon(n < RITMO ? POSES.pie : baila(b, 0), { x: 300, y: 676, k: 2.15 });
          dos.pon(baila(b, n < PRO ? 0 : 2), { x: W / 2, y: 748, k: 2.62 + 0.1 * golpea });
          const suenaya = tramo(n, RITMO - 2, RITMO + 3);
          barras.forEach((r, i) => {
            const h = 16 + suenaya * (30 + 130 * Math.abs(Math.sin(n / 3.82 + i * 1.7)) * (0.35 + 0.65 * Math.abs(Math.cos(i * 0.9 + Math.floor(b) * 2.1))));
            r.setAttribute("y", H - 34 - h); r.setAttribute("height", h);
            r.setAttribute("fill", q * 12 > i ? [C.amarillo, BLANCO, C.celeste, "#ff9ec4"][i % 4] : "#d5d6d8");
          });
          subtitulo.palabras.forEach((e, i) => { const a = muelle(n - TERMINA - 6 - i * 6, 2.7, 0.45); e.style.visibility = n > TERMINA + 6 + i * 6 ? "visible" : "hidden"; e.style.transform = `scale(${Math.max(0.01, a) * (1 + 0.06 * golpea)}) rotate(${(i ? 4 : -4) * (1.6 - a)}deg)`; });
        }
        // 3
        const v3 = t.alaVista(c, x3);
        for (const e of [disco, c3.p]) ver(e.e, v3);
        if (v3) {
          disco.voltea(n - L3 + 8);
          c3.pinta(n);
          const corre_ = suave(tramo(n, HORAS - 12, NO + 4)) * 1440 + (n - L3) * 2;
          minuto.setAttribute("transform", `rotate(${corre_})`);
          hora.setAttribute("transform", `rotate(${corre_ / 4 - 60})`);
          sentada.pon({ ...POSES.sienta, tor: 14 + 2 * Math.sin(n / 4), h1: 62 + 7 * Math.sin(n / 1.3), c1: 26, h2: 66 - 7 * Math.sin(n / 1.3), c2: 22 }, { x: 306, y: 730, k: 1.62 });
          lineas3.style.opacity = Math.floor(n / 3) % 2 ? 1 : 0.5;
          const q = tramo(n, NO - 2, NO + 5) ** 1.35;
          raya.setAttribute("stroke-dasharray", `${q * 100} 200`);
        }
      },
    };
  },
};
