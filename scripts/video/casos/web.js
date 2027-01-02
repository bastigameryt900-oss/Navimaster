/** «En caso de que te busquen y no aparezcas»: la página web. */
import { BLANCO, COLORES as C, el, llega, mezcla, muelle, NOCHE, suave, tramo } from "../piezas.js";
import { Cartel, entre, globo, Persona, Placa, POSES, picto, pulso, tiembla, ver } from "../senales.js";

const GRIS = "#c3c7d3";
/** Una tienda de unos 420 × 350, con la base en (0, 0). */
const tienda = (muro, toldo, oscuro, vidrio, letra, texto) => `<g>
  <rect x="-210" y="-330" width="420" height="330" fill="${muro}"/>
  <rect x="86" y="-190" width="92" height="190" rx="8" fill="${oscuro}"/><circle cx="104" cy="-92" r="7" fill="${vidrio}"/>
  <rect x="-176" y="-190" width="222" height="130" rx="8" fill="${vidrio}"/><path d="M-65 -190v130" stroke="${muro}" stroke-width="12"/>
  ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${-234 + i * 78} -340h78v82a39 34 0 0 1 -78 0z" fill="${i % 2 ? BLANCO : toldo}"/>`).join("")}
  <path d="M-234 -340h468" stroke="${oscuro}" stroke-width="12" stroke-linecap="round"/>
  <rect x="-214" y="-452" width="428" height="104" rx="20" fill="${oscuro}"/>
  <text x="0" y="-376" text-anchor="middle" style="font:900 68px Anybody;font-stretch:84%" fill="${letra}" class="rotulo">${texto}</text></g>`;

export const caso = {
  muro: C.amarillo, zocalo: "#f0a800", riel: C.azul, rielTinta: BLANCO, martillo: "azul",
  nombre: "Página web", titulo: ["Página", "web"], palabrasTitulo: 2, tituloColor: C.azul, altoTitulo: 345, altoEnvase: 455, envaseX: 165,
  paradas: [{ llega: 59 }, { llega: 141 }, { llega: 184 }, { llega: 224 }],
  precios: [
    { etiqueta: ["Con dominio"], precio: "$70.000", dicho: 3, color: BLANCO, tinta: NOCHE, acento: C.azul },
    { etiqueta: ["Con dominio .cl"], precio: "$90.000", dicho: 9, cae: 52, color: C.azul, tinta: BLANCO, acento: C.amarillo },
  ],
  adhesivo: ["desde", "$70.000"],
  pregunta: "Hola, quiero una página web 👋", respuesta: "¡Hola! Cuéntanos de tu negocio y te ayudamos.",

  async monta(t) {
    const { D, X, PISO, K, es, gente, respira, suena, sacude, cosas, vivos } = t;

    // ---------- 1. tu negocio en internet, con su propia dirección ----------
    const x1 = X(2), L1 = D + 59;
    const local = new Placa(cosas, { x: x1, y: 660, w: 920, h: 760 });
    const g1 = local.dibujo(`<g class="ondas" fill="none" stroke="${C.celeste}" stroke-width="20" stroke-linecap="round">${[44, 76, 108].map((r) => `<path d="M${560 - r * 0.77} ${158 - r * 0.64}a${r} ${r} 0 0 1 ${r * 1.54} 0"/>`).join("")}<circle cx="560" cy="156" r="8" fill="${C.celeste}"/></g>
      <g transform="translate(560 606) scale(.94)">${tienda(C.azul, C.rojo, NOCHE, C.celesteClaro, C.amarillo, "TU NEGOCIO")}</g><path d="M66 612H854" stroke="${NOCHE}" stroke-width="16" stroke-linecap="round"/>`);
    const ondas = [...g1.querySelectorAll(".ondas path")], rotulo = g1.querySelector(".rotulo"), punto = g1.querySelector(".ondas circle");
    const calle = new Placa(cosas, { x: x1, y: 990, w: 860, h: 168, color: C.azul, tinta: BLANCO, r: 30, borde: 8, margen: 14, tornillos: [[46, 84], [814, 84]], grosor: 18 });
    calle.e.style.transform = "translateZ(54px)";
    const dir = el("", [..."tunegocio.cl"].map((s) => `<span style="display:inline-block;transform-origin:50% 60%">${s}</span>`).join(""), calle.cara);
    Object.assign(dir.style, { position: "absolute", inset: "0", textAlign: "center", font: "900 128px/160px Anybody", letterSpacing: "-.01em", fontStretch: "88%" });
    const c1 = new Cartel(t, x1, { lineas: ["Tu negocio en internet,", "con su propia dirección."], desde: 2, fuertes: [1, 6, 7] });
    suena(L1 - 1, "chapa"); sacude(L1 - 1, 7);
    suena(es[5], "senal"); suena(es[8] - 2, "chapa", { i: 1 }); sacude(es[8] - 2, 5);
    for (let i = 0; i < 12; i++) suena(es[8] + 2 + i * 1.5, "tecla", { i });
    gente.corre(D + 46, L1 - 2, [X(1) - 330, PISO], [x1 - 520, PISO]);
    gente.salta(L1 - 2, L1 + 7, [x1 - 520, PISO], [x1 - 282, 890], { alto: 130, k1: 1.62 });
    gente.queda(L1 + 7, [x1 - 282, 890], (f, n) => (n < es[8] + 6 ? respira(POSES.presenta)(f) : { ...POSES.celebra, alza: 26 * Math.abs(Math.sin((n - es[8] - 6) / 3.82)) }), { k: 1.62 });

    // ---------- 2. se ve bien en celulares ----------
    const x2 = X(3), L2 = D + 141, CEL = es[14];
    const disco = new Placa(cosas, { x: x2, y: 690, w: 860, h: 860, forma: "disco", color: C.azul, tinta: BLANCO, borde: 18, margen: 24, tornillos: [[430, 76], [430, 784]] });
    const aparato = el("fono", "", cosas), hoja = el("", "", aparato);
    aparato.style.boxShadow = "inset 0 3px 2px rgb(255 255 255 / .4)";
    const pieza = (fondo, html = "") => { const e = el("", html, hoja); Object.assign(e.style, { position: "absolute", background: fondo }); return e; };
    // Cada bloque de la página: dónde va en el computador y dónde en el celular, [x, y, ancho, alto].
    const PC = [820, 500], CELU = [372, 740];
    const bloques = [
      [pieza(C.azul), [0, 0, 820, 62], [0, 0, 372, 74]],
      [pieza(BLANCO), [24, 21, 120, 20], [22, 26, 128, 24]],
      [pieza(C.celeste, `<svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" style="position:absolute;width:100%;height:100%"><circle cx="76" cy="17" r="8" fill="${C.amarillo}"/><path d="M0 60 32 20l22 27 14-15 32 28z" fill="${C.verde}"/></svg>`), [24, 84, 440, 236], [20, 94, 332, 214]],
      [pieza(NOCHE), [492, 92, 300, 38], [20, 328, 296, 36]], [pieza(NOCHE), [492, 142, 210, 38], [20, 376, 210, 36]],
      [pieza(GRIS), [492, 202, 300, 16], [20, 434, 332, 15]], [pieza(GRIS), [492, 228, 250, 16], [20, 460, 270, 15]],
      [pieza(C.verde), [492, 264, 210, 56], [20, 496, 332, 66]],
      ...[C.naranja, C.rojo, C.amarillo].map((c, i) => [pieza(c), [24 + i * 262, 342, 246, 134], [20, 584 + i * 176, 332, 156]]),
    ];
    bloques.forEach(([e], i) => (e.style.borderRadius = i === 0 ? "0" : i > 6 || i === 2 ? "16px" : "9px"));
    const pie = el("", "", cosas); // El pie del monitor, que se esconde al pasar a celular.
    Object.assign(pie.style, { position: "absolute", width: "260px", height: "120px", background: NOCHE, clipPath: "polygon(34% 0, 66% 0, 70% 78%, 100% 84%, 100% 100%, 0 100%, 0 84%, 30% 78%)" });
    const c2 = new Cartel(t, x2, { lineas: ["Se ve bien", "en celulares,"], desde: 10, fuertes: [4], color: BLANCO, tinta: NOCHE, acento: C.azul });
    suena(L2 - 1, "chapa"); sacude(L2 - 1, 6); suena(CEL - 3, "aprieta"); suena(CEL + 7, "listo", { i: 0 });
    gente.corre(D + 126, L2 - 3, [x1 + 260, PISO], [x2 - 640, PISO]);
    gente.salta(D + 120, D + 126, [x1 - 282, 890], [x1 + 260, PISO], { alto: 60, k: 1.62, k1: K });
    gente.salta(L2 - 3, L2 + 4, [x2 - 640, PISO], [x2 - 520, c2.techo], { alto: 130, k1: 1.62 });
    /** Cuánto se ha encogido: lo empuja la persona. */
    const encoge = (n) => muelle(n - CEL + 3, 2.1, 0.66);
    const ancho = (n) => mezcla(PC[0] + 36, CELU[0] + 30, encoge(n));
    gente.hace(L2 + 4, (n) => ({ pose: n < CEL + 10 ? entre(POSES.pie, { ...POSES.empuja, tor: 24 + 8 * (1 - tramo(n, CEL - 3, CEL + 5)) }, suave(tramo(n, CEL - 9, CEL - 3))) : respira(POSES.presenta)(n), x: Math.max(x2 - 520, x2 - ancho(n) / 2 - 106), y: c2.techo, k: 1.62 }));

    // ---------- 3. tiene botón de WhatsApp ----------
    const x3 = X(4), L3 = D + 184, TOCA = es[18] + 2;
    const verde = new Placa(cosas, { x: x3, y: 668, w: 880, h: 780, color: "#0c9a58", tinta: BLANCO, filete: BLANCO, borde: 16 });
    const g3 = verde.dibujo([-1, 1].map((s) => `<g class="flecha"><path fill="${BLANCO}" transform="translate(${440 + s * 318} 410) scale(${-s} 1)" d="M-58 -26H6v-38L66 0 6 64V26h-64z"/></g>`).join(""));
    const flechas = [...g3.querySelectorAll(".flecha")];
    const boton = t.lienzo(cosas, 900, 900, { position: "absolute", left: `${x3 - 290}px`, top: "418px", width: "580px", height: "580px", transform: "translateZ(40px)", filter: "drop-shadow(26px 40px 12px rgb(0 20 10 / .45))" });
    const onda = el("", "", cosas);
    Object.assign(onda.style, { position: "absolute", left: `${x3 - 240}px`, top: "468px", width: "480px", height: "480px", borderRadius: "50%", border: `14px solid ${BLANCO}` });
    const globos = [globo("¡Hola! Quiero cotizar", { talla: 64 }), globo("¡Hola! ¿Qué necesitas?", { fondo: "#d9f8c8", derecha: true, talla: 64 })];
    globos.forEach((g, i) => { vivos.append(g); Object.assign(g.style, { left: `${x3 + (i ? 330 : -330)}px`, top: `${i ? 610 : 452}px` }); });
    const c3 = new Cartel(t, x3, { lineas: ["tiene botón", "de WhatsApp"], desde: 15, fuertes: [3], color: NOCHE, acento: "#3ddc84" });
    suena(L3 - 1, "chapa"); sacude(L3 - 1, 6); suena(TOCA, "boton"); sacude(TOCA, 12); suena(TOCA + 4, "mensaje", { quien: "yo" }); suena(TOCA + 13, "mensaje", { quien: "aurora" });
    gente.salta(D + 167, D + 173, [x2 - 307, c2.techo], [x2 + 300, PISO], { alto: 70, k: 1.62, k1: K });
    gente.corre(D + 173, TOCA - 8, [x2 + 300, PISO], [x3 - 560, PISO]);
    gente.salta(TOCA - 8, TOCA, [x3 - 560, PISO], [x3 - 196, 880], { alto: 90, pose: POSES.golpea, k1: 1.75 });
    gente.salta(TOCA + 2, TOCA + 11, [x3 - 196, 880], [x3 + 290, c3.techo], { alto: 120, k: 1.75, k1: 1.62 });
    gente.queda(TOCA + 11, [x3 + 290, c3.techo], respira(POSES.fono), { k: 1.62, espejo: true });

    // ---------- 4. y queda preparada para Google ----------
    const x4 = X(5), L4 = D + 224, HALLA = es[23];
    const busca = new Placa(cosas, { x: x4, y: 396, w: 920, h: 172, r: 86, borde: 0, tornillos: false, grosor: 30 });
    const g4b = busca.dibujo(`<circle cx="98" cy="80" r="31" fill="none" stroke="${C.azul}" stroke-width="15"/><path d="m121 104 25 25" stroke="${C.azul}" stroke-width="17" stroke-linecap="round"/><text x="196" y="112" style="font:600 78px Rubik;letter-spacing:-.02em" fill="${NOCHE}"></text>`);
    const escrito = g4b.querySelector("text"), LETRAS = "tu negocio";
    const cuadra = new Placa(cosas, { x: x4, y: 800, w: 920, h: 560, color: "#eef1f8" });
    const edificio = (x, w, h, tinta, hueco) => `<g transform="translate(${x} 450)"><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="10" fill="${tinta}"/>${Array.from({ length: Math.floor((h - 60) / 62) * Math.floor((w - 20) / 52) }, (_, i) => { const c = Math.floor((w - 20) / 52); return `<rect x="${-w / 2 + 18 + (i % c) * 52}" y="${-h + 24 + Math.floor(i / c) * 62}" width="32" height="38" rx="5" fill="${hueco}"/>`; }).join("")}</g>`;
    const calleDe = (color) => color
      ? `${edificio(128, 150, 250, C.naranja, C.naranjaClaro)}${edificio(300, 130, 320, C.celeste, C.celesteClaro)}<g transform="translate(560 450) scale(.72)">${tienda(C.azul, C.rojo, NOCHE, C.celesteClaro, C.amarillo, "TU NEGOCIO")}</g>${edificio(800, 128, 290, C.verde, "#7be3b1")}`
      : `${edificio(128, 150, 250, GRIS, "#eef1f8")}${edificio(300, 130, 320, "#b4b9c8", "#eef1f8")}<g transform="translate(560 450) scale(.72)">${tienda(GRIS, "#aab0c0", "#969cae", "#eef1f8", "#eef1f8", "TU NEGOCIO")}</g>${edificio(800, 128, 290, "#b4b9c8", "#eef1f8")}`;
    const g4 = cuadra.dibujo(`<defs><clipPath id="lente4"><circle r="112"/></clipPath><clipPath id="todo4"><circle class="crece" cx="560" cy="300" r="0"/></clipPath></defs>${calleDe(false)}<g clip-path="url(#todo4)"><rect x="40" y="40" width="840" height="480" fill="#fff"/>${calleDe(true)}</g>
      <path d="M60 456H860" stroke="${NOCHE}" stroke-width="16" stroke-linecap="round"/>
      <g class="lupa"><g clip-path="url(#lente4)"><rect x="-130" y="-130" width="260" height="260" fill="#fff"/><g class="dentro">${calleDe(true)}</g></g><circle r="112" fill="none" stroke="${NOCHE}" stroke-width="22"/><circle r="100" fill="none" stroke="#fff" stroke-width="5" opacity=".8"/></g><path class="mango" stroke="${NOCHE}" stroke-width="28" stroke-linecap="round"/>`);
    const [lupa, dentro, mango, crece] = [".lupa", ".dentro", ".mango", ".crece"].map((c) => g4.querySelector(c));
    const aviso = new Placa(cosas, { x: x4 + 100, y: 560, w: 560, h: 118, color: C.rojo, tinta: BLANCO, r: 30, borde: 0, tornillos: false, grosor: 18, forma: "rect", eje: "50% 130%" });
    aviso.e.style.transform = "translateZ(60px)";
    Object.assign(el("", "tunegocio.cl", aviso.cara).style, { position: "absolute", inset: "0", textAlign: "center", font: "900 82px/112px Anybody", fontStretch: "84%" });
    const c4 = new Cartel(t, x4, { lineas: ["y queda preparada", "para Google."], desde: 19, fuertes: [4], color: C.azul, tinta: BLANCO, acento: C.amarillo });
    suena(L4 - 3, "chapa"); suena(L4 + 1, "chapa", { i: 1 }); sacude(L4, 7);
    for (let i = 0; i < 10; i++) suena(L4 + 2 + i * 1.6, "tecla", { i });
    suena(HALLA, "hallazgo");
    gente.salta(D + 209, D + 214, [x3 + 290, c3.techo], [x3 + 480, PISO], { alto: 50, k: 1.62, k1: K });
    gente.corre(D + 214, L4 - 2, [x3 + 480, PISO], [x4 - 620, PISO]);
    gente.salta(L4 - 2, L4 + 5, [x4 - 620, PISO], [x4 - 420, 976], { alto: 180, k1: 1.5 });
    const anda = (n) => mezcla(x4 - 420, x4 - 92, suave(tramo(n, L4 + 5, HALLA - 2)));
    gente.hace(L4 + 5, (n) => ({ pose: n < HALLA + 4 ? { ...POSES.busca, p1: -20 + 24 * Math.sin(n / 2.2), p2: 20 - 24 * Math.sin(n / 2.2), r1: 10, r2: 22 } : { ...POSES.celebra, alza: 34 * Math.abs(Math.sin((n - HALLA - 4) / 3.82)) }, x: anda(n) - 60 * suave(tramo(n, HALLA, HALLA + 7)), y: 976, k: 1.5 }));
    // De vuelta al riel, a los precios.
    gente.salta(D + 276, D + 282, [x4 - 152, 976], [x4 + 420, PISO], { alto: 60, k: 1.5, k1: K });
    gente.corre(D + 282, t.P + 4, [x4 + 420, PISO], [X(6) - 290, PISO], { k1: 1.6 });

    return {
      async pinta(n) {
        const en = (i) => n > t.tomas[i].llega - 16 && n < t.tomas[i].sale + 15;
        // 1
        const v1 = en(0);
        ver(local.e, v1); ver(calle.e, v1); ver(c1.p.e, v1);
        if (v1) {
          local.cae(n - L1);
          c1.pinta(n);
          const prende = tramo(n, es[3] - 1, es[3] + 3);
          rotulo.setAttribute("fill", prende > 0.5 ? C.amarillo : "#59608f");
          ondas.forEach((o, i) => { const f = n - es[5] - i * 3.5, late = Math.max(0, Math.sin((f - 8) / 5)); o.style.opacity = f < 0 ? 0 : 0.45 + 0.55 * late; });
          punto.style.opacity = n > es[5] - 3 ? 1 : 0;
          calle.cae(n - es[8] + 2, { desde: -420, lado: -1, gira: 7 });
          [...dir.children].forEach((s, i) => { const f = n - es[8] - 2 - i * 1.5, a = muelle(f, 2.8, 0.5); s.style.opacity = f > 0 ? 1 : 0; s.style.transform = `translateY(${-0.5 * (1 - a)}em) rotate(${(i % 2 ? 22 : -22) * (1 - a)}deg)`; });
        }
        // 2
        const v2 = en(1);
        for (const e of [disco.e, aparato, pie, c2.p.e]) ver(e, v2);
        if (v2) {
          disco.voltea(n - L2 + 9, { lado: 1 });
          c2.pinta(n);
          const q = encoge(n), baja = 1 - llega(tramo(n, L2 - 5, L2 + 4)), w = ancho(n), h = mezcla(PC[1] + 36, CELU[1] + 34, q), marco = mezcla(18, 15, q);
          Object.assign(aparato.style, { left: `${x2 - w / 2}px`, top: `${700 - h / 2 - 1100 * baja}px`, width: `${w}px`, height: `${h}px`, borderRadius: `${mezcla(28, 58, q)}px`, transform: `translateZ(${62}px)`, boxShadow: `0 0 0 3px #2b3270, ${46 + 300 * baja}px ${72 + 300 * baja}px 22px rgb(0 0 20 / .42)` });
          Object.assign(hoja.style, { left: `${marco}px`, top: `${marco}px`, right: `${marco}px`, bottom: `${marco}px`, borderRadius: `${mezcla(14, 45, q)}px` });
          const rueda = 300 * suave(tramo(n, CEL + 11, CEL + 27));
          bloques.forEach(([e, a, b], i) => { const t_ = acotado(q * 1.15 - i * 0.012), r = a.map((v, j) => mezcla(v, b[j], t_)); Object.assign(e.style, { left: `${r[0] * (i > 1 || q > 0.5 ? 1 : 1)}px`, top: `${r[1] - (i > 1 ? rueda : 0)}px`, width: `${i === 0 ? 2000 : r[2]}px`, height: `${r[3]}px`, zIndex: i < 2 ? 2 : 1 }); });
          Object.assign(pie.style, { left: `${x2 - 130}px`, top: `${700 + h / 2 - 8 - 1100 * baja}px`, transform: `translateZ(50px) scaleY(${Math.max(0, 1 - q * 1.4)})`, transformOrigin: "50% 0" });
        }
        // 3
        const v3 = en(2);
        for (const e of [verde.e, boton, onda, c3.p.e, ...globos]) ver(e, v3);
        if (v3) {
          verde.cae(n - L3, { lado: -1 });
          const a = muelle(n - L3 + 2, 2.2, 0.55), f = n - TOCA, hunde = f < 0 ? 0 : f < 6 ? 4 : f < 9 ? 5 : 0;
          await t.calcar(boton, `/3d/boton-${hunde}.webp`);
          ver(boton, v3);
          boton.style.transform = `translateZ(40px) scale(${Math.max(0.01, a) * (1 - 0.03 * pulso(n, TOCA, 3))})`;
          onda.style.opacity = f > 0 && f < 14 ? 0.9 * (1 - f / 14) : 0;
          onda.style.transform = `translateZ(44px) scale(${1 + 0.075 * Math.max(0, f)})`;
          flechas.forEach((e, i) => e.setAttribute("transform", `translate(${(i ? -1 : 1) * 16 * Math.sin(n / 2.4)} 0)`));
          globos.forEach((g, i) => { const b = muelle(f - 4 - i * 9, 2.5, 0.55); g.style.visibility = f > 4 + i * 9 ? "visible" : "hidden"; g.style.transform = `translate(${(i ? 1 : -1) * 0}px,${120 * (1 - b)}px) rotate(${(i ? 2.5 : -3) + 8 * (1 - b)}deg) scale(${Math.max(0.01, b)})`; });
          c3.pinta(n);
        }
        // 4
        const v4 = en(3);
        for (const e of [busca.e, cuadra.e, aviso.e, c4.p.e]) ver(e, v4);
        if (v4) {
          busca.cae(n - L4 + 2, { lado: 1, gira: 5 });
          cuadra.cae(n - L4 - 1, { lado: -1, gira: 6 });
          c4.pinta(n);
          const van = Math.floor(acotado((n - L4 - 1) / 16) * LETRAS.length);
          escrito.textContent = LETRAS.slice(0, van) + (Math.floor(n / 8) % 2 || van < LETRAS.length ? "|" : "");
          const m = t.manos(), lx = (m && n >= L4 + 5 ? m.man2.x : anda(n) + 96) - (x4 - 460) + 58, ly = (m && n >= L4 + 5 && n < HALLA + 3 ? m.man2.y : 700) - 520 - 66;
          const queda = suave(tramo(n, HALLA + 1, HALLA + 6));
          lupa.setAttribute("transform", `translate(${lx + 30} ${ly - 20 + 700 * queda})`);
          dentro.setAttribute("transform", `scale(1.22) translate(${-(lx + 40)} ${-(ly + 20)})`);
          mango.setAttribute("d", `M${lx - 50} ${ly + 62}L${lx - 96} ${ly + 116}`);
          const fuera = n < L4 + 5 || queda >= 1 ? "none" : "";
          lupa.style.display = mango.style.display = fuera;
          mango.setAttribute("transform", `translate(0 ${700 * queda})`);
          crece.setAttribute("r", 760 * suave(tramo(n, HALLA, HALLA + 12)));
          aviso.cae(n - HALLA - 6, { desde: -330, lado: 1, gira: 10 });
        }
      },
    };
  },
};
const acotado = (x) => Math.min(1, Math.max(0, x));
