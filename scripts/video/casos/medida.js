/** «En caso de copiar todo a mano»: el proyecto a medida. Los programas se conectan y el trabajo repetido anda solo. */
import { BLANCO, COLORES as C, el, llega, mezcla, muelle, NOCHE, suave, tramo } from "../piezas.js";
import { alzando, Cartel, corre, entre, Leyenda, Placa, POSES, picto, pulso, tiembla, ver } from "../senales.js";

const suelto = (padre, t, html, caja = 100) => el("suelto", `<svg viewBox="${-caja} ${-caja} ${caja * 2} ${caja * 2}" width="${t}" height="${t}" style="left:${-t / 2}px;top:${-t / 2}px">${html}</svg>`, padre);
/** Un engranaje de `n` dientes. */
const engranaje = (r, n, color, centro) => `<path fill="${color}" d="${Array.from({ length: n * 4 }, (_, i) => { const a = ((i - 0.5) / (n * 4)) * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.8; return `${i ? "L" : "M"}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }).join("")}z"/><circle r="${r * 0.34}" fill="${centro}"/>`;
const HOJA = `<rect x="-43" y="-56" width="86" height="112" rx="9" fill="#fff" stroke="${NOCHE}" stroke-width="7"/><path d="M-24 -30H24M-24 -8H24M-24 14H8" stroke="#9aa3bd" stroke-width="9" stroke-linecap="round"/>`;

/** Un paso del precio: su número, lo que se dice y un dibujo, colgado del paso anterior. */
class Paso {
  constructor(t, { y, i, lineas, desde, fuertes, color, tinta, acento, dibujo }) {
    const w = 920, h = 264, cuando = t.precio.slice(desde, desde + lineas.join(" ").split(" ").length);
    this.soga = i ? 92 : 1500;
    this.p = new Placa(t.cosas, { x: t.X(t.PRECIOS), y, w, h, color, tinta, borde: 9, margen: 16, r: 44, eje: `50% ${i ? -40 : -1500}px`, tornillos: [[78, 46], [w - 78, 46]] });
    for (const a of [78, w - 78]) Object.assign(el("cadena", "", this.p.cuerpo).style, { left: `${a - 15}px`, top: `${46 - this.soga}px`, height: `${this.soga}px`, transform: `translateZ(${this.p.grosor + 1}px)` });
    this.p.dibujo(`<circle cx="142" cy="142" r="72" fill="${acento}"/><text x="142" y="186" text-anchor="middle" style="font:900 124px Anybody;font-stretch:110%" fill="${color}">${i + 1}</text>${dibujo}`);
    this.l = new Leyenda(this.p.cara, lineas, cuando, { x: 246, y: 44, ancho: 440, alto: 90, tope: 112, acento, fuertes });
    this.l.t.t.style.top = `${(h - this.l.t.alto) / 2 - 2}px`;
    Object.assign(this, { i, en: cuando[0] - (i ? 11 : 2) });
    t.suena(this.en + 6, "cadena", { i });
    t.sacude(this.en + 7, 7);
  }
  pinta(n) {
    const f = n - this.en, a = muelle(f, this.i ? 1.9 : 1.5, 0.5), lado = this.i % 2 ? -1 : 1;
    this.p.pon({ si: f > 0, dy: (this.i ? -310 : -1500) * (1 - a), gira: lado * (3 * Math.exp(-Math.max(0, f) / 15) * Math.cos(f / 4.6) + 0.3 * Math.sin(n / 13 + lado)), rx: this.i ? 50 * (1 - Math.min(1, a)) : 0, dz: 40 - this.i * 12 });
    this.l.pinta(n);
  }
}

export const caso = {
  muro: "#f4f5f9", zocalo: C.azul, riel: C.rojo, rielTinta: BLANCO, martillo: "azul", sentido: -1, naipe: true,
  nombre: "Proyecto a medida", titulo: ["Proyecto", "a medida"], palabrasTitulo: 3, tituloColor: C.azul, altoTitulo: 320, altoEnvase: 560, envaseX: 165,
  paradas: [{ llega: 61 }, { llega: 121 }],
  adhesivo: ["cuéntanos", "tu idea"],
  pregunta: "Hola, quiero automatizar algo ⚙️", respuesta: "¡Hola! Cuéntanos qué haces a mano y vemos cómo.",

  async monta(t) {
    const { D, P, Q, X, S, PISO, es, precio, gente, respira, suena, sacude, cosas, vivos, tomas } = t;

    // ---------- 1. conectamos los programas que ya usas ----------
    const x1 = X(2), L1 = D + 61, UNE = es[3], TODOS = es[5], FLUYE = es[6];
    const programas = [["tabla", C.verde, -1, -1], ["carta", C.rojo, 1, -1], ["carro", C.naranja, -1, 1], ["calendario", C.celeste, 1, 1]].map(([cual, color, a, b], i) => {
      const p = new Placa(cosas, { x: x1 + a * 300, y: 690 + b * 262, w: 312, h: 300, color, tinta: BLANCO, borde: 10, margen: 16, r: 62 });
      p.dibujo(picto(cual, 156, 150, 168, BLANCO, color));
      const en = UNE + 1 + i * 5;
      suena(en + 3, "enchufa", { i }); sacude(en + 3, 6);
      return { p, color, a, b, en, de: [x1 + a * 168, 690 + b * 226] };
    });
    const nudo = new Placa(cosas, { x: x1, y: 690, w: 268, h: 268, forma: "disco", color: NOCHE, tinta: BLANCO, borde: 11, margen: 15, tornillos: false, grosor: 30 });
    nudo.e.style.transform = "translateZ(40px)";
    const gn = nudo.dibujo(`<g class="giro" transform="translate(134 134)">${engranaje(78, 9, "#59608f", NOCHE)}</g><g class="giro" transform="translate(134 134)">${engranaje(78, 9, C.amarillo, NOCHE)}</g>`), giros = [...gn.querySelectorAll(".giro")];
    const red = el("suelto", `<svg width="10" height="10">${programas.map((p) => `<g class="cable" fill="none" stroke-linecap="round"><path stroke="#000018" stroke-width="26" opacity=".2" class="som"/><path stroke="${NOCHE}" stroke-width="27"/><path stroke="${p.color}" stroke-width="16"/><path class="dato" stroke="#fff" stroke-width="13" stroke-dasharray="1 58"/><g class="clavija"><rect x="-30" y="-25" width="48" height="50" rx="12" fill="${NOCHE}"/><path d="M18 -11H40M18 11H40" stroke="#aab1c4" stroke-width="9"/></g></g>`).join("")}</svg>`, vivos);
    vivos.insertBefore(red, t.escenario);
    const cables = [...red.querySelectorAll(".cable")];
    const chispa = programas.map(() => suelto(vivos, 190, Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + 0.3; return `<path d="M${Math.cos(a) * 34} ${Math.sin(a) * 34}L${Math.cos(a) * 88} ${Math.sin(a) * 88}" stroke="${C.amarillo}" stroke-width="15" stroke-linecap="round"/>`; }).join("")));
    const c1 = new Cartel(t, x1, { lineas: ["Conectamos los programas", "que ya usas"], desde: 3, fuertes: [0, 5], color: NOCHE, acento: C.amarillo });
    suena(L1 - 1, "chapa"); sacude(L1 - 1, 6); suena(TODOS, "prende"); suena(FLUYE, "datos");
    const yo1 = [x1, c1.techo, 1.4];
    gente.va(D + 47, L1 + 2, [X(1) - S * 330, PISO], yo1);
    gente.queda(L1 + 2, yo1, (f, n) => {
      const k = Math.floor((n - UNE - 1) / 5), m = n - UNE - 1 - k * 5;
      if (n < UNE) return respira(POSES.pie)(f);
      if (n < UNE + 21) return { ...POSES.carga, h1: k % 2 ? -140 : -172, h2: k % 2 ? 172 : 140, p1: -16, r1: 20 * (k % 2), p2: 16, r2: 20 * ((k + 1) % 2), alza: 46 * Math.sin(Math.PI * tramo(m, 0, 5)) };
      return n < TODOS + 2 ? { ...POSES.carga } : { ...POSES.celebra, alza: 24 * Math.abs(Math.sin((n - TODOS) / 3.82)) };
    }, { k: 1.4 });

    // ---------- 2. y automatizamos lo que haces a mano ----------
    const x2 = X(3), L2 = D + 121, ANDA = D + 137, CALMA = es[13];
    const taller = new Placa(cosas, { x: x2, y: 520, w: 930, h: 500, color: BLANCO });
    const RUEDAS = [[184, 196, 124, 11, C.azul, 5.4], [360, 274, 84, 8, C.rojo, -7.4], [752, 186, 116, 10, C.amarillo, 5.8], [604, 276, 74, 7, C.celeste, -8.3]];
    const g2 = taller.dibujo(RUEDAS.map(([x, y, r, n, color]) => `<g class="rueda" transform="translate(${x} ${y})">${engranaje(r, n, color, BLANCO)}</g>`).join("")), ruedas = [...g2.querySelectorAll(".rueda")];
    // La correa: las patas, los rodillos y las hojas que pasan solas.
    const correa = new Placa(cosas, { x: x2, y: 806, w: 1000, h: 72, color: NOCHE, r: 36, borde: 0, tornillos: false, grosor: 34 });
    correa.e.style.transform = "translateZ(70px)";
    const gc = correa.dibujo(`<path class="banda" d="M36 12H964M36 60H964" stroke="#fff" stroke-width="8" stroke-dasharray="26 22" opacity=".55"/>${Array.from({ length: 9 }, (_, i) => `<g class="rodi" transform="translate(${60 + i * 110} 36)"><circle r="17" fill="#aab1c4"/><path d="M-11 0H11M0 -11V11" stroke="${NOCHE}" stroke-width="5"/></g>`).join("")}`), banda = gc.querySelector(".banda"), rodillos = [...gc.querySelectorAll(".rodi")];
    const patas = [-1, 1].map((a) => { const p = new Placa(cosas, { x: x2 + a * 400, y: 984, w: 46, h: 318, color: "#59608f", r: 12, borde: 0, tornillos: false, grosor: 26 }); p.e.style.transform = "translateZ(50px)"; return p; });
    const PASO = 150, VEL = PASO / 12, hojas = Array.from({ length: 16 }, () => suelto(vivos, 168, `${HOJA}<g class="ok"><circle cx="30" cy="40" r="27" fill="${C.verde}"/>${picto("visto", 30, 40, 34, BLANCO)}</g>`));
    hojas.forEach((h) => vivos.insertBefore(h, t.escenario));
    const pieza = (o, z) => { const p = new Placa(cosas, { borde: 0, tornillos: false, ...o }); p.e.style.transform = `translateZ(${z}px)`; return p; };
    const embolo = pieza({ x: x2 + 30, y: 520, w: 46, h: 230, color: "#aab1c4", r: 14, grosor: 18 }, 62), timbre = pieza({ x: x2 + 30, y: 620, w: 214, h: 150, color: C.verde, tinta: BLANCO, r: 34, borde: 8, margen: 11, grosor: 30 }, 74), cabezal = pieza({ x: x2 + 30, y: 394, w: 190, h: 112, color: NOCHE, r: 30, grosor: 34, tornillos: [[28, 28], [162, 28], [28, 84], [162, 84]] }, 80);
    timbre.dibujo(picto("visto", 107, 75, 94, BLANCO));
    cabezal.dibujo(`<circle class="piloto" cx="95" cy="56" r="21"/>`);
    const piloto = cabezal.cara.querySelector(".piloto");
    const hamaca = el("suelto", `<svg width="10" height="10"><path class="tela" fill="${C.naranja}"/><path class="tela2" fill="none" stroke="#fff" stroke-width="9" stroke-dasharray="20 16" opacity=".8"/><path class="soga2" fill="none" stroke="${NOCHE}" stroke-width="9" stroke-linecap="round"/></svg>`, vivos), [tela, tela2, soga2] = [".tela", ".tela2", ".soga2"].map((c) => hamaca.querySelector(c));
    hamaca.style.filter = "drop-shadow(13px 20px 7px rgb(0 0 20 / .3))";
    const mia = suelto(vivos, 190, HOJA);
    mia.style.filter = "drop-shadow(8px 14px 6px rgb(0 0 20 / .3))";
    const c2 = new Cartel(t, x2, { lineas: ["y automatizamos", "lo que haces a mano."], desde: 9, fuertes: [1, 5, 6], color: C.azul, tinta: BLANCO, acento: C.amarillo });
    suena(L2 - 1, "chapa"); sacude(L2 - 1, 6); suena(ANDA - 2, "motor"); for (let n = D + 144; n < tomas[1].sale + 6; n += 12) suena(n, "timbra", { i: (n - D) / 12 - 12 }); suena(CALMA + 1, "hamaca");
    gente.va(D + 107, L2 + 3, yo1, [x2 - 380, c2.techo, 1.4], { con: undefined });
    const DEJA = ANDA + 5;
    gente.hace(L2 + 3, (n) => ({ pose: { ...alzando(corre((n - L2) * 0.72)), tor: 10 }, x: mezcla(x2 - 380, x2 + 322, suave(tramo(n, L2 + 3, DEJA))), y: c2.techo, k: 1.4 }));
    gente.queda(DEJA, [x2 + 322, c2.techo], (f) => ({ ...POSES.celebra, alza: 30 * pulso(f, 1, 4) }), { k: 1.4, espejo: true });
    gente.salta(CALMA - 7, CALMA + 1, [x2 + 322, c2.techo], [x2 + 150, 1046], { alto: 190, k: 1.4 });
    // Se echa en la hamaca: el género la cubre hasta media espalda y se mece con su peso.
    const mece = (n) => 7 * Math.sin((n - CALMA) / 7) * Math.min(1, 0.5 + (n - CALMA) / 30), fondo = (n) => 1046 + 22 * pulso(n, CALMA + 1, 4) * Math.cos((n - CALMA) * 0.8);
    gente.hace(CALMA + 1, (n) => ({ pose: { ...POSES.pie, tor: -18, h1: -150, c1: -70, h2: 150, c2: 70, p1: 16, r1: -6, p2: 34, r2: 58, ancho: 0.6 }, x: x2 + 128 + 2 * mece(n), y: fondo(n) - 12, k: 1.4, gira: -82 + mece(n) * 0.5 }));

    // ---------- el precio, en tres pasos ----------
    const pasos = [
      { y: 366, lineas: ["Nos cuentas", "qué necesitas"], desde: 0, fuertes: [1, 3], color: BLANCO, tinta: NOCHE, acento: C.rojo, dibujo: picto("comenta", 786, 136, 150, C.rojo, BLANCO) },
      { y: 666, lineas: ["y te confirmamos", "el precio"], desde: 4, fuertes: [2, 4], color: C.amarillo, tinta: NOCHE, acento: C.azul, dibujo: `<g transform="translate(786 136) rotate(-12)"><path fill="${C.azul}" d="M-70 -52H30L78 0 30 52H-70a16 16 0 0 1 -16 -16V-36a16 16 0 0 1 16 -16z"/><circle cx="42" r="11" fill="${C.amarillo}"/><text x="-26" y="33" text-anchor="middle" style="font:900 92px Anybody" fill="${C.amarillo}">$</text></g>` },
      { y: 966, lineas: ["antes", "de empezar."], desde: 9, fuertes: [0], color: NOCHE, tinta: BLANCO, acento: "#3ddc84", dibujo: `<circle cx="786" cy="136" r="76" fill="#3ddc84"/>${picto("juega", 794, 136, 78, NOCHE)}` },
    ].map((p, i) => new Paso(t, { ...p, i }));
    const x5 = X(t.PRECIOS), yo5 = [x5 - S * 300, PISO, 1.5];
    suena(precio[6], "caja", { i: 1 });
    gente.hace(tomas[1].sale - 2, (n) => { const q = tramo(n, tomas[1].sale - 2, tomas[1].sale + 5); return { pose: POSES.salta, x: mezcla(x2 + 128, x2 + S * 420, q), y: mezcla(1006, PISO, q) - 150 * q * (1 - q) * 4, k: 1.4, espejo: S < 0 }; });
    gente.corre(tomas[1].sale + 5, P + 5, [x2 + S * 420, PISO], yo5, { k: 1.4, k1: 1.5 });
    gente.queda(P + 5, yo5, (f, n) => (n < precio[4] - 2 ? respira(POSES.fono)(f) : n < precio[9] - 4 ? { ...respira(POSES.presenta)(f), alza: 20 * pulso(n, precio[6], 5) } : { ...POSES.celebra, h1: -140, h2: 140, alza: 12 * Math.abs(Math.sin((n - precio[9]) / 3.82)) }), { k: 1.5, espejo: S < 0 });
    gente.corre(tomas[2].sale - 2, Q + 8, yo5, [X(t.ULTIMA) - S * 690, PISO], { k: 1.5, k1: t.K });

    return {
      async pinta(n, c) {
        const m = t.manos();
        // 1
        const v1 = t.alaVista(c, x1);
        for (const e of [nudo, c1.p, ...programas.map((p) => p.p)]) ver(e.e, v1);
        ver(red, v1 && n > L1 - 2);
        programas.forEach((p, i) => {
          const f = n - p.en - 3;
          ver(chispa[i], v1 && f >= 0 && f < 9);
          chispa[i].style.transform = `translate(${x1 + p.a * 98}px,${690 + p.b * 98}px) scale(${0.4 + 0.7 * llega(tramo(f, 0, 8))})`;
          chispa[i].style.opacity = 1 - tramo(f, 4, 9);
          if (!v1) return;
          p.p.brota(n - L1 + 7 - i * 1.5);
          const q = suave(tramo(n, p.en - 3, p.en + 3)), [ax, ay] = p.de, suelta = [ax - p.a * 10 + 16 * Math.sin(n / 5 + i), ay + (p.b < 0 ? 190 : 70)], fin = [x1 + p.a * 104, 690 + p.b * 104];
          const [bx, by] = [mezcla(suelta[0], fin[0], q), mezcla(suelta[1], fin[1], q) - 60 * Math.sin(Math.PI * q)], cae = mezcla(120, 40, q) + 26 * tiembla(f, 0, 5, 0.9);
          const d = `M${ax} ${ay}C${ax - p.a * 10} ${ay + cae} ${bx + p.a * 60 * (q + 0.3)} ${by + p.b * 60 * q + (1 - q) * 20} ${bx} ${by}`;
          cables[i].querySelectorAll(":scope > path").forEach((e) => e.setAttribute("d", d));
          cables[i].querySelector(".som").setAttribute("transform", "translate(14 22)");
          const dato = cables[i].querySelector(".dato");
          dato.style.opacity = n > FLUYE - 2 ? 1 : 0;
          dato.setAttribute("stroke-dashoffset", (i % 2 ? 1 : -1) * n * 6.5);
          cables[i].querySelector(".clavija").setAttribute("transform", `translate(${bx} ${by}) rotate(${mezcla(90, (Math.atan2(-p.b, -p.a) * 180) / Math.PI, q)})`);
        });
        if (v1) {
          c1.pinta(n);
          nudo.brota(n - L1 + 9);
          const on = tramo(n, TODOS - 1, TODOS + 1), va = Math.max(0, n - TODOS);
          giros.forEach((g, i) => { g.style.opacity = i ? on : 1; g.setAttribute("transform", `translate(134 134) rotate(${va * 5}) scale(${1 + 0.24 * pulso(n, TODOS, 4)})`); });
        }
        // 2
        const v2 = t.alaVista(c, x2, 640);
        for (const e of [taller, correa, embolo, timbre, cabezal, c2.p, ...patas]) ver(e.e, v2);
        ver(hamaca, v2 && n > CALMA - 16);
        const marcha = Math.max(0, n - ANDA), va = marcha < 10 ? (marcha * marcha) / 20 : marcha - 5;
        /** Dónde va una hoja que está en la correa a la altura de x: aparece al entrar y cae al salir. */
        const enCorrea = (h, x) => { const cae = tramo(x - x2, 470, 590), nace = tramo(x - x2, -560, -490); h.style.transform = `translate(${x}px,${716 + 190 * cae ** 2}px) rotate(${80 * cae}deg) scale(${Math.max(0.01, nace * (1 - tramo(cae, 0.6, 1)))})`; return nace > 0 && cae < 1; };
        const nacen = llega(tramo(n, L2 - 6, L2 + 4)), baja = -760 * (1 - nacen), avance = va * VEL;
        // La hoja que lleva a mano: cuando la máquina parte, la suelta en la correa.
        const lleva = v2 && n >= L2 - 2 && m, q = tramo(n, DEJA, DEJA + 6);
        ver(mia, lleva && (q < 1 || enCorrea(mia, x2 + 372 + (n - DEJA - 6) * VEL)));
        if (lleva && q < 1) mia.style.transform = `translate(${mezcla((m.man1.x + m.man2.x) / 2, x2 + 372, q)}px,${mezcla((m.man1.y + m.man2.y) / 2 - 66, 716, q) - 70 * Math.sin(Math.PI * q)}px) rotate(${6 * Math.sin(n / 2) * (1 - q)}deg) scale(${Math.max(0.01, muelle(n - L2 + 2, 2.6, 0.55))})`;
        hojas.forEach((h, i) => {
          // Van separadas por igual: en cada pulso de la música queda una justo bajo el timbre.
          const x = x2 + 5 - i * PASO + avance, si = v2 && n > L2 - 6 && enCorrea(h, x);
          ver(h, si);
          if (!si) return;
          if (baja) h.style.transform += ` translateY(${baja * 0.6}px)`;
          h.querySelector(".ok").style.display = x > x2 + 30 ? "" : "none";
        });
        if (v2) {
          taller.cae(n - L2, { lado: 1 });
          correa.desliza(n - L2 + 10, { dx: -1100 });
          patas.forEach((p, i) => p.pon({ si: n > L2 - 4, dy: 400 * (1 - llega(tramo(n, L2 - 4 + i * 2, L2 + 5 + i * 2))) }));
          const sube = -78 * (0.5 - 0.5 * Math.cos(((avance - 25) / PASO) * Math.PI * 2)) * (marcha > 0 ? 1 : 0) - (marcha > 0 ? 0 : 78 * 0.25), entra = { si: n > L2 - 6, gira: 0 };
          timbre.pon({ ...entra, dy: baja + 50 + sube }); embolo.pon({ ...entra, dy: baja + sube }); cabezal.pon({ ...entra, dy: baja });
          piloto.setAttribute("fill", marcha > 0 && (n - D) % 12 < 7 ? "#3ddc84" : marcha > 0 ? "#1c7a4b" : C.rojo);
          c2.pinta(n);
          banda.setAttribute("stroke-dashoffset", -va * 11);
          rodillos.forEach((r, i) => r.setAttribute("transform", `translate(${60 + i * 110} 36) rotate(${va * 24})`));
          RUEDAS.forEach(([x, y, , , , v], i) => ruedas[i].setAttribute("transform", `translate(${x} ${y}) rotate(${va * v + [0, 14, 4, 20][i]})`));
          const abre = llega(tramo(n, CALMA - 15, CALMA - 6)), [a, b] = [x2 - 386, x2 + 386], y0 = 866, peso = n > CALMA ? fondo(n) - 4 : 1030, yc = mezcla(y0, peso, abre), dx = n > CALMA ? 2 * mece(n) : 0;
          const [i1, i2] = [mezcla(x2, x2 - 250, abre) + dx, mezcla(x2, x2 + 250, abre) + dx];
          tela.setAttribute("d", `M${i1} ${yc - 74}Q${x2 + dx} ${yc + 74} ${i2} ${yc - 74}Q${x2 + dx} ${yc + 172} ${i1} ${yc - 74}z`);
          tela2.setAttribute("d", `M${i1 + 20} ${yc - 58}Q${x2 + dx} ${yc + 122} ${i2 - 20} ${yc - 58}`);
          soga2.setAttribute("d", `M${a} ${y0}L${i1} ${yc - 74}M${a} ${y0 + 20}L${i1} ${yc - 74}M${b} ${y0}L${i2} ${yc - 74}M${b} ${y0 + 20}L${i2} ${yc - 74}`);
        }
        // Los pasos
        const v5 = t.alaVista(c, x5, 680);
        pasos.forEach((p) => (v5 ? p.pinta(n) : ver(p.p.e, false)));
      },
    };
  },
};
