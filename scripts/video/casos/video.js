/** «En caso de una hora grabada y cero ganas de editar»: los videos para YouTube. */
import { acota, BLANCO, COLORES as C, el, llega, mezcla, muelle, NOCHE, suave, tramo } from "../piezas.js";
import { baila, camina, Cartel, corre, entre, nodo, Persona, Placa, POSES, picto, pulso, tiembla, TIJERAS, ver } from "../senales.js";

const suelto = (padre, t, html, caja = 100) => el("suelto", `<svg viewBox="${-caja} ${-caja} ${caja * 2} ${caja * 2}" width="${t}" height="${t}" style="left:${-t / 2}px;top:${-t / 2}px">${html}</svg>`, padre);
/** Un destello de cuatro puntas. */
const DESTELLO = (c) => `<path fill="${c}" d="M0 -100C8 -30 30 -8 100 0 30 8 8 30 0 100 -8 30 -30 8 -100 0 -30 -8 -8 -30 0 -100z"/>`;
const ESCENAS = [[C.celeste, "#1490d6"], [C.rojo, "#b00f28"], [C.amarillo, "#e0a100"], ["#7a4cf5", "#5a2fd0"], [C.naranja, "#d95a00"], [C.azul, "#1a2fb8"], ["#ff6fa3", "#d93c77"]];

export const caso = {
  muro: C.verde, zocalo: "#0a9453", riel: BLANCO, rielTinta: NOCHE, martillo: "amarillo",
  nombre: "Videos para YouTube", titulo: ["Videos para", "YouTube"], palabrasTitulo: 3, tituloColor: BLANCO, altoTitulo: 320, altoEnvase: 560, envaseX: 165,
  paradas: [{ llega: 62 }, { llega: 117, viaje: 12 }, { llega: 154, viaje: 27, aleja: 0.06, gira: 0 }, { llega: 177 }, { llega: 218 }],
  precios: [
    { etiqueta: ["La edición cuesta"], desde: 0, precio: "$17.000", dicho: 3, color: BLANCO, tinta: NOCHE, acento: C.azul },
    { etiqueta: ["La creación completa"], desde: 7, precio: "$27.000", dicho: 10, cae: 60, color: NOCHE, tinta: BLANCO, acento: C.amarillo },
  ],
  adhesivo: ["desde", "$17.000"],
  pregunta: "Hola, tengo un video sin editar 🎥", respuesta: "¡Hola! Cuéntanos de tu canal y lo dejamos listo.",

  async monta(t) {
    const { D, P, X, PISO, es, gente, respira, suena, sacude, cosas, vivos } = t;

    // ---------- 1. tú grabas, nosotros editamos ----------
    const x1 = X(2), L1 = D + 62, GRABA = es[4], EDITA = es[6];
    const mesa = new Placa(cosas, { x: x1, y: 672, w: 930, h: 800 });
    const g1 = mesa.dibujo(`<rect x="74" y="74" width="782" height="196" rx="34" fill="#dfe4f0"/><g class="bandeja"></g>
      <g class="equipo"></g><g class="tijera1"></g><rect x="330" y="566" width="520" height="34" rx="12" fill="${NOCHE}"/><path d="M392 600V716M788 600V716" stroke="${NOCHE}" stroke-width="24" stroke-linecap="round"/>`);
    const clips = [0, 1, 2].map((i) => {
      const g = nodo("g", {}, g1.querySelector(".bandeja"));
      g.innerHTML = `<rect x="-122" y="-82" width="244" height="164" rx="22" fill="${NOCHE}"/><rect x="-108" y="-56" width="216" height="112" rx="10" fill="${ESCENAS[i][0]}"/>${[-94, -56, -18, 20, 58].map((x) => `<rect x="${x}" y="-74" width="22" height="12" rx="4" fill="#fff"/><rect x="${x + 14}" y="62" width="22" height="12" rx="4" fill="#fff"/>`).join("")}<path d="M-108 30 -40 -18 6 20 50 -8 108 34V46a10 10 0 0 1 -10 10H-98a10 10 0 0 1 -10 -10z" fill="${ESCENAS[i][1]}"/>`;
      return g;
    });
    const toca = nodo("g", {}, g1);
    toca.innerHTML = `<circle r="74" fill="#fff"/><circle r="62" fill="${C.verde}"/>${picto("juega", 5, 0, 62, BLANCO)}`;
    const equipo = [new Persona(g1.querySelector(".equipo"), { color: C.azul }), new Persona(g1.querySelector(".equipo"), { color: C.rojo })], tijera1 = g1.querySelector(".tijera1");
    const cinta = el("suelto", `<svg width="10" height="10"><mask id="peli" maskUnits="userSpaceOnUse" x="-4000" y="0" width="16000" height="1920"><path class="peli" fill="none" stroke="#fff" stroke-width="120"/></mask><g mask="url(#peli)"><path class="peli" fill="none" stroke="${NOCHE}" stroke-width="86"/><path class="peli" fill="none" stroke="#fff" stroke-width="70" stroke-dasharray="3 47" opacity=".25"/><path class="peli" fill="none" stroke="#fff" stroke-width="76" stroke-dasharray="13 12"/><path class="peli" fill="none" stroke="${NOCHE}" stroke-width="56"/><path class="peli" fill="none" stroke="${C.celeste}" stroke-width="46" stroke-dasharray="44 6"/></g></svg>`, vivos);
    cinta.style.filter = "drop-shadow(10px 16px 6px rgb(0 0 20 / .34))";
    const pelis = [...cinta.querySelectorAll(".peli")];
    const camara1 = suelto(vivos, 260, `<rect x="-66" y="-40" width="96" height="78" rx="16" fill="${NOCHE}" stroke="#fff" stroke-width="9" paint-order="stroke"/><path d="M34 -12 70 -32V32L34 12z" fill="${NOCHE}" stroke="#fff" stroke-width="9" paint-order="stroke" stroke-linejoin="round"/><circle cx="-36" cy="-58" r="21" fill="${NOCHE}" stroke="#fff" stroke-width="9" paint-order="stroke"/><circle cx="6" cy="-58" r="21" fill="${NOCHE}" stroke="#fff" stroke-width="9" paint-order="stroke"/><circle class="rec" cx="-40" cy="-12" r="11" fill="${C.rojo}"/>`);
    const rec = camara1.querySelector(".rec"), carretes = [...camara1.querySelectorAll("circle")].slice(0, 2);
    const c1 = new Cartel(t, x1, { lineas: ["Tú grabas,", "nosotros editamos."], desde: 3, fuertes: [0, 2], color: NOCHE, acento: C.amarillo });
    suena(L1 - 1, "chapa"); sacude(L1 - 1, 7); suena(GRABA - 1, "graba"); [0, 1, 2].forEach((i) => suena(EDITA - 1 + i * 4, "tijera", { i })); suena(EDITA + 15, "listo", { i: 1 });
    const yo1 = [x1 - 392, c1.techo, 1.5];
    gente.va(D + 46, L1 + 5, [X(1) - 330, PISO], yo1);
    gente.queda(L1 + 5, yo1, (f, n) => ({ ...POSES.graba, tor: 3 + 2 * Math.sin(n / 6) }), { k: 1.5 });

    // ---------- 2 y 3. videos largos para tu canal: un letrero de dos pantallas de largo ----------
    const [x2, x3] = [X(3), X(4)], L2 = D + 117, BAJA = D + 161, LARGO = x3 - x2 + 920, x23 = (x2 + x3) / 2, izq = x23 - LARGO / 2;
    const largo = new Placa(cosas, { x: x23, y: 770, w: LARGO, h: 500, color: NOCHE, tinta: BLANCO, filete: BLANCO, borde: 9, margen: 16, r: 50, tornillos: [[56, 56], [LARGO - 56, 56], [56, 444], [LARGO - 56, 444], [LARGO / 2, 46]] });
    const A = 276, paso = (LARGO - 120 - A * 7) / 6;
    const g2 = largo.dibujo(ESCENAS.map(([a, b], i) => `<g transform="translate(${60 + i * (A + paso)} 84)"><clipPath id="e${i}"><rect width="${A}" height="270" rx="22"/></clipPath><g clip-path="url(#e${i})"><rect width="${A}" height="270" fill="#59608f"/><rect class="color" width="${A}" height="270" fill="${a}"/><rect class="piso" y="206" width="${A}" height="64" fill="${b}"/><g class="actor"></g></g></g>`).join("") + `<rect x="60" y="392" width="${LARGO - 120}" height="30" rx="15" fill="#3a4288"/><rect class="va" x="60" y="392" width="0" height="30" rx="15" fill="${C.amarillo}"/>`);
    const [colores2, pisos2, va2] = [[...g2.querySelectorAll(".color")], [...g2.querySelectorAll(".piso")], g2.querySelector(".va")];
    const reparto = [...g2.querySelectorAll(".actor")].map((g) => new Persona(g, { color: BLANCO }));
    const punta = el("suelto", "", vivos);
    punta.innerHTML = `<div style="position:absolute;left:-7px;top:0;width:14px;height:420px;border-radius:7px;background:#fff;box-shadow:0 0 0 4px ${NOCHE},10px 16px 12px rgb(0 0 20 / .35)"></div><div class="hora" style="position:absolute;left:-118px;top:402px;width:236px;height:88px;border-radius:28px;background:${C.amarillo};color:${NOCHE};text-align:center;font:700 58px/88px Rubik;box-shadow:12px 18px 12px rgb(0 0 20 / .34)"></div>`;
    const horas2 = punta.querySelector(".hora");
    const c2 = new Cartel(t, x2, { lineas: ["Videos", "largos"], desde: 7, fuertes: [1], color: BLANCO, tinta: NOCHE, acento: C.rojo }), c3 = new Cartel(t, x3, { lineas: ["para tu", "canal,"], desde: 9, fuertes: [2], color: BLANCO, tinta: NOCHE, acento: C.rojo });
    suena(L2 - 1, "chapa"); sacude(L2 - 1, 7); suena(L2 + 8, "rebobina");
    const alto2 = 520;
    /** Corre por el canto del letrero, siempre a la vista: es la marca de por dónde va el video. */
    const marca = (n) => t.camara(n).x + mezcla(-370, 320, tramo(n, L2 - 4, BAJA));
    gente.salta(D + 101, D + 106, yo1, [x1 + 120, PISO], { alto: 60, k: 1.5, k1: 1.7 });
    gente.corre(D + 106, L2 - 10, [x1 + 120, PISO], [x2 - 680, PISO], { k: 1.7 });
    gente.salta(L2 - 10, L2 - 4, [x2 - 680, PISO], [marca(L2 - 4), alto2], { alto: 190, k: 1.7, k1: 1.28 });
    gente.hace(L2 - 4, (n) => ({ pose: corre((n - L2) * 0.8), x: marca(n), y: alto2, k: 1.28 }));
    for (let n = L2 - 2; n < BAJA; n += 4) suena(n, "paso", { suave: true });

    // ---------- 4. con terminación profesional: la pule hasta que brilla ----------
    const x4 = X(5), L4 = D + 177, PULE = [D + 179, D + 205], PRO = es[14];
    const trofeo = new Placa(cosas, { x: x4, y: 668, w: 800, h: 780, color: "#8f8b80", r: 120, borde: 0, tornillos: false, grosor: 40 });
    t.tintes.insertAdjacentHTML("beforeend", `<linearGradient id="oro" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff3b0"/><stop offset=".3" stop-color="#ffcf33"/><stop offset=".52" stop-color="#f0a500"/><stop offset=".72" stop-color="#ffe27a"/><stop offset="1" stop-color="#d98a00"/></linearGradient><linearGradient id="oro2" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#fff6c4"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#e59a00"/></linearGradient>`);
    const ZIG = "M110 150H690M690 290H110M110 430H690M690 570H110M110 690H690".replace(/M(\d+) (\d+)H(\d+)/g, (_, a, y, b) => `L${a} ${y}L${b} ${y}`).replace("L", "M");
    const g4 = trofeo.dibujo(`<mask id="pulido"><path class="zig" d="${ZIG}" fill="none" stroke="#fff" stroke-width="176" stroke-linejoin="round" stroke-linecap="round" pathLength="100" stroke-dasharray="0 200"/><rect class="entero" width="800" height="780" fill="#fff" opacity="0"/></mask>
      <rect width="800" height="780" rx="120" fill="#8f8b80"/><rect x="44" y="44" width="712" height="692" rx="84" fill="#a39f93"/><path d="M322 232 592 390 322 548z" fill="#7d796f" stroke="#7d796f" stroke-width="64" stroke-linejoin="round"/>
      <g fill="#6f6b61" opacity=".55">${[[150, 180, 40], [640, 160, 26], [690, 560, 46], [190, 620, 32], [420, 130, 20], [520, 660, 24], [120, 400, 22]].map(([a, b, r]) => `<ellipse cx="${a}" cy="${b}" rx="${r * 1.5}" ry="${r}"/>`).join("")}</g><path d="M0 150Q90 130 150 0M0 250Q160 190 250 0M0 60Q40 50 60 0M0 0 190 190" stroke="#d8d6cd" stroke-width="5" fill="none" opacity=".8"/>
      <g mask="url(#pulido)"><rect width="800" height="780" rx="120" fill="url(#oro)"/><rect x="44" y="44" width="712" height="692" rx="84" fill="url(#oro2)"/><path d="M322 232 592 390 322 548z" fill="#fff" stroke="#fff" stroke-width="64" stroke-linejoin="round"/></g>
      <clipPath id="borde4"><rect width="800" height="780" rx="120"/></clipPath><g clip-path="url(#borde4)"><path class="paso4" d="M0 0H130L-90 780H-220z" fill="#fff" opacity=".75"/></g>`);
    const [zig, paso4] = [g4.querySelector(".zig"), g4.querySelector(".paso4")], LARGOZIG = zig.getTotalLength();
    const cuerda = el("", "", vivos), trapo = suelto(vivos, 190, `<path d="M-78 -46Q-40 -60 0 -46T78 -46Q92 0 78 46 40 60 0 46T-78 46Q-92 0 -78 -46z" fill="${C.rojo}" stroke="#fff" stroke-width="9"/><path d="M-50 -22Q0 -36 50 -22M-50 8Q0 -6 50 8" stroke="#fff" stroke-width="7" fill="none" opacity=".5"/>`);
    Object.assign(cuerda.style, { position: "absolute", width: "14px", borderRadius: "7px", background: `repeating-linear-gradient(160deg, #fff 0 9px, #c9cedd 9px 18px)`, transformOrigin: "50% 0" });
    vivos.insertBefore(cuerda, t.escenario);
    trapo.style.filter = "drop-shadow(8px 12px 6px rgb(0 0 20 / .36))";
    const brillos = [[-300, 380, 190], [318, 470, 150], [250, 940, 210], [-250, 900, 130], [30, 340, 120]].map(([dx, y, k], i) => ({ e: suelto(vivos, k, DESTELLO(BLANCO)), x: x4 + dx, y, en: PRO + 7 + i * 3 }));
    const c4 = new Cartel(t, x4, { lineas: ["con terminación", "profesional"], desde: 12, fuertes: [2], color: NOCHE, acento: C.amarillo });
    suena(L4 - 1, "chapa"); sacude(L4 - 1, 7); for (let i = 0; i < 5; i++) suena(PULE[0] + i * 5.2, "pule", { i }); suena(PRO + 7, "brilla");
    /** Por dónde va el trapo. */
    const frota = (n) => { const q = tramo(n, ...PULE), p = zig.getPointAtLength(q * LARGOZIG); return { q, x: x4 - 400 + p.x, y: 278 + p.y }; };
    gente.salta(BAJA, BAJA + 7, [marca(BAJA), alto2], [x3 + 620, PISO], { alto: 40, k: 1.28, k1: 1.6 });
    gente.corre(BAJA + 7, L4 - 5, [x3 + 620, PISO], [x4 - 560, PISO], { k: 1.6 });
    gente.salta(L4 - 5, PULE[0], [x4 - 560, PISO], [frota(PULE[0]).x - 90, frota(PULE[0]).y + 170], { alto: 260, k: 1.6, k1: 1.45 });
    gente.hace(PULE[0], (n) => { const f = frota(n), v = frota(n + 0.5).x - frota(n - 0.5).x; return { pose: { ...POSES.salta, tor: 10, h2: 118, c2: 8, h1: 176, c1: 0, p1: -20 - v * 0.2, p2: 40 - v * 0.2, r1: 40, r2: 70 }, x: f.x - 84, y: f.y + 176, k: 1.45, gira: -v * 0.22 }; });
    const sitio4 = [x4 + 360, c4.techo, 1.5];
    gente.salta(PULE[1], PULE[1] + 7, [frota(PULE[1]).x - 84, frota(PULE[1]).y + 176], sitio4, { alto: 110, k: 1.45, k1: 1.5 });

    // ---------- 5. y listos para publicar: la señal de salida ----------
    const x5 = X(6), L5 = D + 218, LISTOS = es[16], SALE = es[18];
    const luz = el("", "", cosas);
    Object.assign(luz.style, { position: "absolute", left: `${x5 - 900}px`, top: "-260px", width: "1800px", height: "1800px", background: "radial-gradient(closest-side, rgb(235 255 240 / .75), rgb(200 255 220 / .28) 55%, transparent)" });
    const salida = new Placa(cosas, { x: x5, y: 650, w: 930, h: 660, color: "#f4fff8", tinta: "#0a8a4f", borde: 18, margen: 20, r: 44, grosor: 76, tornillos: false });
    const g5 = salida.dibujo(`<rect x="500" y="112" width="236" height="436" rx="10" fill="#0a8a4f"/><path d="M736 112 838 66V594L736 548z" fill="#067040"/><path d="M58 548H872" stroke="#0a8a4f" stroke-width="20" stroke-linecap="round"/>
      <g class="sube5"><path fill="#fff" d="M618 176 716 282H662v96h-88v-96h-54z"/><rect x="546" y="408" width="144" height="34" rx="8" fill="#fff"/></g><g class="hueco5" opacity=".5"></g><rect class="apagada" width="930" height="660" fill="#04351f"/>`);
    const [apagada, sube5] = [g5.querySelector(".apagada"), g5.querySelector(".sube5")], hueco = new Persona(g5.querySelector(".hueco5"), { color: "#9ed9ba" });
    const CORRE5 = { ...corre(0.9), alza: 0 }, hx = 300;
    const c5 = new Cartel(t, x5, { lineas: ["y listos", "para publicar."], desde: 15, fuertes: [1, 3], color: NOCHE, acento: C.amarillo });
    const quedaron = Array.from({ length: 12 }, (_, i) => suelto(vivos, 60 + (i % 3) * 18, `<g transform="translate(-50 -50)">${picto(["corazon", "estrella", "juega", "comenta"][i % 4], 50, 50, 100, [C.rojo, C.amarillo, BLANCO, C.celeste][i % 4], NOCHE)}</g>`));
    quedaron.forEach((e) => vivos.insertBefore(e, t.escenario));
    suena(L5 - 1, "chapa"); sacude(L5 - 1, 7); suena(LISTOS - 1, "fluorescente"); suena(SALE, "sale"); sacude(SALE, 10); suena(SALE + 3, "hallazgo");
    gente.queda(PULE[1] + 7, sitio4, (f) => ({ ...POSES.celebra, alza: 24 * Math.abs(Math.sin(f / 3.82)) }), { k: 1.5 });
    gente.va(D + 204, L5 + 4, sitio4, [x5 - 410, c5.techo, 1.5]);
    gente.queda(L5 + 4, [x5 - 410, c5.techo], (f, n) => (n < LISTOS ? respira(POSES.pie)(f) : { ...POSES.piensa, h2: 60, c2: 60 }), { k: 1.5 });
    gente.corre(SALE - 15, SALE - 7, [x5 - 410, c5.techo], [x5 - 380, c5.techo], { k: 1.5 });
    gente.salta(SALE - 7, SALE, [x5 - 380, c5.techo], [x5 - 465 + hx, 320 + 540], { alto: 170, k: 1.5, k1: 2.05 });
    gente.hace(SALE, (n) => ({ pose: corre(0.9 + Math.max(0, n - SALE - 8) * 0.7), x: x5 - 465 + hx, y: 860, k: 2.05 }));
    gente.va(D + 255, P + 4, [x5 - 465 + hx, 860, 2.05], [X(t.PRECIOS) - 290, PISO, 1.6], { largo: 560 });

    return {
      async pinta(n, c) {
        const m = t.manos();
        // 1
        const v1 = t.alaVista(c, x1, 700);
        for (const e of [mesa, c1.p]) ver(e.e, v1);
        const filma = v1 && n > L1 + 4 && n < D + 102 && m;
        ver(camara1, filma); ver(cinta, filma && n > GRABA - 2);
        if (filma) {
          const [a, b] = [m.man2.x + 34, m.man2.y - 30], late = Math.floor(n / 4) % 2;
          camara1.style.transform = `translate(${a}px,${b}px) scale(${Math.max(0.01, muelle(n - L1 - 4, 2.6, 0.55)) * (1 - tramo(n, D + 97, D + 101))})`;
          rec.style.opacity = n < GRABA || late ? 1 : 0.15;
          carretes.forEach((r, i) => r.setAttribute("stroke-dasharray", "22 11") || r.setAttribute("stroke-dashoffset", -n * 5 * (i ? 1 : 1)));
          const fin = suave(tramo(n, EDITA + 6, EDITA + 12)), sale = suave(tramo(n, GRABA - 2, GRABA + 12));
          const d = `M${a + 60} ${b + 20}C${a + 190} ${b + 120} ${a + 130} ${b + 210} ${a + 250} ${b + 150}S${x1 - 90} 870 ${x1 - 40} 796L${x1 + 380} 796`;
          pelis.forEach((p, i) => { p.setAttribute("d", d); if (i) return p.setAttribute("stroke-dashoffset", -n * 9); const L = p.getTotalLength(); p.setAttribute("stroke-dasharray", `${L * sale * (1 - fin)} ${L * 2}`); });
        }
        if (v1) {
          mesa.cae(n - L1);
          c1.pinta(n);
          equipo.forEach((p, i) => { const a = muelle(n - es[5] + 3 - i * 3, 2.4, 0.55), f = n - EDITA; p.pon(n < EDITA + 12 ? { ...POSES.empuja, tor: 10, h1: 58 + 12 * Math.sin(n / 1.9 + i), h2: 70 - 12 * Math.sin(n / 1.9 + i) } : { ...POSES.celebra, alza: 26 * Math.abs(Math.sin(f / 3.82)) }, { x: [452, 744][i], y: mezcla(900, 716, Math.min(1.1, a)), k: 1.72, espejo: i === 1, si: a > 0 }); });
          const ab = n > es[5] ? 10 + 18 * Math.abs(Math.sin((n - EDITA) * 0.78)) : 24, nace = muelle(n - es[5] - 4, 2.6, 0.5);
          tijera1.innerHTML = TIJERAS(ab, C.amarillo);
          tijera1.setAttribute("transform", `translate(${598 + 22 * Math.sin(n / 3)} ${520 - 12 * Math.sin(n / 2)}) rotate(${-4 + 10 * Math.sin(n / 5)}) scale(${Math.max(0.01, nace)})`);
          clips.forEach((g, i) => { const q = tramo(n, EDITA + i * 4, EDITA + 8 + i * 4), s = suave(q); g.style.display = q > 0 ? "" : "none"; g.setAttribute("transform", `translate(${mezcla(598, 208 + i * 257, s)} ${mezcla(500, 172, s) - 90 * Math.sin(Math.PI * q)}) rotate(${(i - 1) * 50 * (1 - s) + 7 * tiembla(n, EDITA + 8 + i * 4, 4, 1.3)}) scale(${mezcla(0.5, 1, s)})`); });
          const a = muelle(n - EDITA - 17, 2.7, 0.42);
          toca.style.display = a > 0 ? "" : "none";
          toca.setAttribute("transform", `translate(465 172) scale(${Math.max(0.01, a) * (1 + 0.05 * Math.sin(n / 3))})`);
        }
        // 2 y 3
        const v2 = t.alaVista(c, x23, LARGO / 2 + 60);
        ver(largo.e, v2); ver(c2.p.e, t.alaVista(c, x2)); ver(c3.p.e, t.alaVista(c, x3));
        const corriendo = n >= L2 - 4 && n < BAJA;
        ver(punta, corriendo);
        const px = marca(Math.min(n, BAJA));
        if (corriendo) { punta.style.transform = `translate(${px}px,${alto2 - 4}px)`; const s = Math.max(0, Math.floor(((px - izq) / LARGO) * 5580)); horas2.textContent = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }
        if (v2) {
          largo.cae(n - L2 + 4, { lado: -1, gira: 2, desde: -900 });
          c2.pinta(n); c3.pinta(n);
          const llegaA = n < L2 - 4 ? 0 : px - izq - 60;
          va2.setAttribute("width", Math.max(0, Math.min(LARGO - 120, llegaA)));
          reparto.forEach((p, i) => {
            const cx = i * (A + paso), vivo = tramo(llegaA, cx - 20, cx + 90), b = (n - D) / 12 + i * 0.3;
            colores2[i].style.opacity = pisos2[i].style.opacity = mezcla(0.12, 1, vivo);
            const pose = vivo <= 0 ? POSES.pie : [{ ...POSES.hola, h2: 140 + 22 * Math.sin(n / 2) }, baila(b, 0), camina(n * 0.5), baila(b, 2), { ...POSES.fono }, baila(b, 1), { ...POSES.celebra, alza: 22 * Math.abs(Math.sin(n / 3.82)) }][i];
            p.pon(pose, { x: A / 2, y: 236, k: 0.98 + 0.06 * vivo });
          });
        }
        // 4
        const v4 = t.alaVista(c, x4), f4 = frota(n), frotando = n >= PULE[0] - 4 && n < PULE[1] && m;
        for (const e of [trofeo, c4.p]) ver(e.e, v4);
        ver(cuerda, frotando); ver(trapo, n >= PULE[0] - 1 && n < PULE[1] + 1);
        trapo.style.transform = `translate(${f4.x}px,${f4.y}px) rotate(${14 * Math.sin(n * 1.1)}deg)`;
        if (frotando) { const [ax, ay, bx, by] = [x4 + (m.man1.x - x4) * 0.25, -200, m.man1.x, m.man1.y], L = Math.hypot(bx - ax, by - ay); Object.assign(cuerda.style, { left: `${ax - 7}px`, top: `${ay}px`, height: `${L}px`, transform: `rotate(${(-Math.atan2(bx - ax, by - ay) * 180) / Math.PI}deg)` }); }
        brillos.forEach(({ e, x, y, en }, i) => { const f = (n - en) / 11, si = v4 && f > 0 && f < 1; ver(e, si); if (si) e.style.transform = `translate(${x}px,${y}px) rotate(${60 * f}deg) scale(${Math.sin(Math.PI * f)})`; });
        if (v4) {
          trofeo.cae(n - L4, { lado: 1 });
          c4.pinta(n);
          zig.setAttribute("stroke-dasharray", f4.q > 0 ? `${f4.q * 100} 200` : "0 200");
          zig.style.opacity = f4.q > 0 ? 1 : 0;
          g4.querySelector(".entero").setAttribute("opacity", tramo(n, PULE[1] - 2, PULE[1] + 3));
          paso4.setAttribute("transform", `translate(${mezcla(-200, 1300, tramo(n, PRO + 7, PRO + 19))} 0)`);
        }
        // 5
        const v5 = t.alaVista(c, x5, 700), f5 = n - LISTOS + 1;
        for (const e of [salida, c5.p]) ver(e.e, v5);
        const on = f5 < 0 ? 0 : f5 < 2 ? 0.9 : f5 < 4 ? 0.15 : f5 < 6 ? 0.8 : f5 < 7 ? 0.3 : 1;
        ver(luz, v5 && on > 0);
        luz.style.opacity = on * (0.8 + 0.2 * pulso(n, SALE, 5));
        luz.style.transform = `scale(${0.9 + 0.2 * pulso(n, SALE, 5)})`;
        quedaron.forEach((e, i) => { const f = (n - SALE - 2 - (i % 4) * 2) / 20, si = v5 && f > 0 && f < 1, a = -Math.PI * (0.12 + 0.76 * (i / 11)); ver(e, si); if (si) { e.style.transform = `translate(${x5 + 150 + Math.cos(a) * 560 * llega(f)}px,${640 + Math.sin(a) * 460 * llega(f) + 300 * f * f}px) rotate(${(i % 2 ? 1 : -1) * 140 * f}deg) scale(${Math.min(1, f * 6)})`; e.style.opacity = 1 - tramo(f, 0.65, 1); } });
        if (v5) {
          salida.cae(n - L5, { lado: -1 });
          c5.pinta(n);
          apagada.style.opacity = 0.72 * (1 - on);
          hueco.pon(CORRE5, { x: hx, y: 540, k: 2.05, si: n < SALE });
          sube5.setAttribute("transform", `translate(0 ${n > SALE ? -16 * Math.abs(Math.sin((n - SALE) / 3.82)) : 0})`);
        }
      },
    };
  },
};
