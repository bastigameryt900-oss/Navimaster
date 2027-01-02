/** «En caso de problemas a las 3 de la mañana»: el bot de Discord. Mientras la persona duerme, el robot trabaja. */
import { acota, BLANCO, COLORES as C, el, llega, mezcla, muelle, NOCHE, suave, titulo, tramo } from "../piezas.js";
import { baila, camina, Cartel, entre, globo, Persona, Placa, POSES, picto, PROHIBIDO, pulso, tiembla, ver } from "../senales.js";

const GRIS = "#8d95b8";
export const caso = {
  muro: "#3346c4", zocalo: "#1f2c8c", riel: C.amarillo, rielTinta: NOCHE, martillo: "amarillo",
  nombre: "Bot de Discord", titulo: ["Bot de", "Discord"], palabrasTitulo: 3, tituloColor: C.amarillo, altoTitulo: 330, altoEnvase: 560, envaseX: 160,
  paradas: [{ llega: 59 }, { llega: 127 }, { llega: 164 }, { llega: 213 }],
  precios: [
    { etiqueta: ["Sin hosting"], precio: "$40.000", dicho: 2, color: BLANCO, tinta: NOCHE, acento: C.azul },
    { etiqueta: ["Con hosting"], precio: "$50.000", dicho: 9, cae: 54, color: C.amarillo, tinta: NOCHE, acento: C.rojo },
  ],
  adhesivo: ["desde", "$40.000"],
  pregunta: "Hola, necesito un bot para mi servidor 🤖", respuesta: "¡Hola! Cuéntanos qué tiene que hacer y te ayudamos.",

  async monta(t) {
    const { D, P, Q, X, PISO, K, es, precio, gente, respira, suena, sacude, cosas, vivos, tomas } = t;
    const robot = t.actor({ color: C.azul, robot: true, ojos: C.amarillo }, { paso: "pasoRobot" });
    const ojos = (v) => (robot.persona.ojos.style.opacity = v);

    // ---------- 1. un asistente automático que cuida tu servidor ----------
    const x1 = X(2), L1 = D + 59, AUTO = es[5], CUIDA = es[7];
    const canales = ["general", "reglas", "música", "juegos", "ayuda"];
    const servidor = new Placa(cosas, { x: x1 + 138, y: 672, w: 656, h: 800, color: "#151b4d", tinta: BLANCO, filete: "#5b6be0", borde: 9, margen: 18 });
    const g1 = servidor.dibujo(`<text x="62" y="128" style="font:900 74px Anybody;font-stretch:96%" fill="${BLANCO}">TU SERVIDOR</text><path d="M62 164H594" stroke="#5b6be0" stroke-width="6" stroke-linecap="round"/>${canales.map((c, i) => `<g class="canal" transform="translate(62 ${196 + i * 104})"><rect width="532" height="84" rx="22" fill="#232b70"/><text x="30" y="59" style="font:700 52px Rubik" fill="#aab4f5"><tspan fill="#6f7ee8">#</tspan> ${c}</text><circle class="luz" cx="484" cy="42" r="15" fill="#4a549b"/></g>`).join("")}`);
    const luces = [...g1.querySelectorAll(".luz")], filas1 = [...g1.querySelectorAll(".canal")];
    const tablero = new Placa(cosas, { x: x1 - 350, y: 566, w: 236, h: 440, color: "#dfe4f2", tinta: NOCHE, borde: 8, margen: 14, r: 40, tornillos: [[42, 42], [194, 42], [42, 398], [194, 398]] });
    const g1b = tablero.dibujo(`<rect x="76" y="112" width="84" height="216" rx="42" fill="${NOCHE}"/><rect x="88" y="124" width="60" height="192" rx="30" fill="#2b3470"/><circle class="led" cx="118" cy="72" r="20" fill="#6a7196"/><text x="118" y="372" text-anchor="middle" style="font:900 46px Anybody;font-stretch:88%" fill="${NOCHE}">AUTO</text><g class="palanca"><circle r="45" fill="#8b0e20"/><circle r="45" cy="-7" fill="${C.rojo}"/><ellipse cx="-12" cy="-26" rx="15" ry="8" fill="#fff" opacity=".55"/></g>`);
    const palanca = g1b.querySelector(".palanca"), led = g1b.querySelector(".led");
    const escudo = el("suelto", `<svg viewBox="-60 -60 120 120" width="330" height="330" style="left:-165px;top:-165px">${picto("escudo", 0, 0, 108, C.verde, BLANCO)}</svg>`, vivos);
    escudo.style.filter = "drop-shadow(12px 18px 8px rgb(0 0 20 / .4))";
    const c1 = new Cartel(t, x1, { lineas: ["Un asistente automático", "que cuida tu servidor,"], desde: 3, fuertes: [2, 6], color: BLANCO, tinta: NOCHE, acento: C.azul });
    suena(L1 - 1, "chapa"); sacude(L1 - 1, 7); suena(AUTO, "palanca"); sacude(AUTO, 9); suena(AUTO + 5, "prende"); suena(CUIDA, "escudo");
    luces.forEach((_, i) => suena(es[9] + i * 2, "tecla", { i }));
    const yo1 = [x1 - 350, c1.techo, 1.5], bot1 = [x1 + 150, c1.techo, 1.9];
    gente.va(D + 46, AUTO - 9, [X(1) - 330, PISO], yo1);
    gente.queda(AUTO - 9, yo1, (f, n) => {
      const m = n - AUTO, sube = m > -8 && m < 5 ? 1 - ((m + 1.5) / 6.5) ** 2 : 0;
      return m < 6 ? { ...entre(POSES.pie, { ...POSES.tira, tor: 0, h1: m < 0 ? 172 : 150, h2: m < 0 ? 182 : 160, c1: 0, c2: 0, p1: -14, r1: 30, p2: 20, r2: 50 }, tramo(m, -9, -5) * (1 - tramo(m, 3, 6))), alza: 208 * Math.max(0, sube) } : respira(POSES.presenta)(f);
    }, { k: 1.5 });
    const duerme = { ...POSES.pie, tor: 9, h1: 8, c1: 0, h2: 16, c2: 0, p1: -4, r1: 0, p2: 6, r2: 4 };
    robot.hace(L1 - 9, (n) => {
      const baja = 1 - llega(tramo(n, L1 - 8, L1 + 1)), f = n - AUTO - 4;
      return { pose: f < 0 ? duerme : f < 16 ? { ...entre(duerme, POSES.celebra, suave(tramo(f, 0, 4))), alza: 40 * Math.abs(Math.sin(f / 3.82)) } : n < CUIDA - 2 ? respira(POSES.pie)(f) : { ...respira(POSES.protege)(f), alza: 22 * pulso(n, CUIDA, 4) }, x: bot1[0], y: bot1[1] - 1100 * baja, k: bot1[2] };
    });

    // ---------- 2. aunque no estés ----------
    const x2 = X(3), L2 = D + 127, NO = es[11];
    const hostal = new Placa(cosas, { x: x2, y: 610, w: 920, h: 720, color: "#1c2fb8", tinta: BLANCO, borde: 16, margen: 22 });
    const g2 = hostal.dibujo(`<path fill="#ffe08a" d="M250 96a92 92 0 1 0 96 126 76 76 0 0 1 -96 -126z"/><g fill="#ffe08a">${[[400, 130, 9], [452, 210, 6], [108, 300, 7], [520, 110, 6]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}"/>`).join("")}</g>
      <g transform="translate(700 226)"><circle r="136" fill="#fff"/><circle r="118" fill="${NOCHE}"/>${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M0 -104v${i % 3 ? 12 : 24}" stroke="#fff" stroke-width="${i % 3 ? 6 : 11}" stroke-linecap="round"/>`).join("")}<path class="hora" d="M0 12V-54" stroke="${C.amarillo}" stroke-width="17" stroke-linecap="round"/><path class="minuto" d="M0 16V-84" stroke="#fff" stroke-width="11" stroke-linecap="round"/><circle r="12" fill="#fff"/></g>
      <g fill="#fff"><rect x="84" y="384" width="26" height="268" rx="13"/><rect x="810" y="484" width="26" height="168" rx="13"/><rect x="84" y="570" width="752" height="42" rx="12"/><rect x="122" y="494" width="150" height="66" rx="30"/></g>
      <g class="zeta" fill="#fff" style="font:900 90px Anybody">${[0, 1, 2].map(() => `<text>Z</text>`).join("")}</g>`);
    const manta = new Placa(vivos, { x: x2 + 126, y: 778, w: 560, h: 122, color: C.naranja, borde: 0, r: 52, tornillos: false, grosor: 22 });
    manta.e.style.transform = "translateZ(96px)";
    const [hora, minuto, zetas] = [g2.querySelector(".hora"), g2.querySelector(".minuto"), [...g2.querySelectorAll(".zeta text")]];
    const noche = el("", "", vivos);
    Object.assign(noche.style, { position: "absolute", left: `${x2 - 1500}px`, top: "-700px", width: "3000px", height: "3400px", zIndex: "-1" });
    vivos.prepend(noche);
    const c2 = new Cartel(t, x2, { lineas: ["aunque", "no estés."], desde: 10, fuertes: [2], color: NOCHE, acento: C.amarillo });
    suena(L2 - 1, "chapa"); sacude(L2 - 1, 6); suena(NO + 1, "apaga"); [0, 1].forEach((i) => suena(NO + 8 + i * 12, "ronca", { i })); [0, 1, 2, 3].forEach((i) => suena(L2 + i * 6, "tictac", { i }));
    gente.va(D + 112, D + 124, yo1, [x2 - 640, PISO]);
    gente.salta(D + 124, NO, [x2 - 640, PISO], [x2 - 250, 740], { alto: 330, k1: 1.5, pose: POSES.salta });
    /** Acostada: gira entera y queda con la cabeza en la almohada. */
    gente.hace(NO, (n) => ({ pose: { ...POSES.pie, h1: -4, h2: 4, c1: 0, c2: 0, tor: 0, p1: -2, p2: 3, ancho: 0.5 }, x: x2 + 30, y: 766 + 9 * pulso(n, NO, 3) - 3 * Math.sin(n / 7), k: 1.62, gira: -90 }));
    gente.fuera(D + 176);
    robot.salta(D + 114, D + 120, bot1, [x1 + 480, PISO], { alto: 60, k: 1.9, k1: K });
    robot.corre(D + 120, L2 - 1, [x1 + 480, PISO], [x2 - 720, PISO]);
    robot.salta(L2 - 1, L2 + 6, [x2 - 720, PISO], [x2 - 440, c2.techo], { alto: 120, k1: 1.32 });
    robot.hace(L2 + 6, (n) => ({ pose: { ...camina((n - L2) * 0.56), tor: 2, h2: 62, c2: 20 }, x: mezcla(x2 - 440, x2 + 210, tramo(n, L2 + 6, D + 155)), y: c2.techo, k: 1.32 }));
    const linterna = el("suelto", `<svg viewBox="0 0 800 500" width="800" height="500" style="left:0;top:-250px"><defs><linearGradient id="haz"><stop stop-color="#fff3b0" stop-opacity=".85"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></linearGradient></defs><path d="M0 236 760 20V480L0 264z" fill="url(#haz)"/></svg>`, vivos);

    // ---------- 3. modera, reparte roles ----------
    const x3 = X(4), L3 = D + 164, MODERA = es[13], ROLES = es[14];
    const sala = new Placa(cosas, { x: x3, y: 672, w: 930, h: 800 });
    const g3 = sala.dibujo(`<path d="M60 716H870" stroke="${NOCHE}" stroke-width="14" stroke-linecap="round"/><g class="sala"></g>`);
    const roles = [["ADMIN", C.rojo, 0], ["MOD", C.verde, 1], ["VIP", C.naranja, 2]].map(([texto, color, i]) => {
      const p = new Placa(cosas, { x: x3 + [-62, 148, 358][i], y: 486, w: 200, h: 108, color, tinta: BLANCO, r: 26, borde: 6, margen: 8, tornillos: false, grosor: 14 });
      const tt = titulo(p.cara, [texto], { x: 24, y: 20, ancho: 148, alto: 70, tope: 120 });
      tt.t.style.left = `${100 - tt.t.offsetWidth / 2}px`;
      p.e.style.transform = "translateZ(50px)";
      suena(ROLES + 7 + i * 5, "chapa", { i });
      return { p, color, en: ROLES + 7 + i * 5, quien: new Persona(g3.querySelector(".sala"), { color: GRIS }), x: [403, 613, 823][i] };
    });
    const pare = el("suelto", `<svg viewBox="-110 -110 220 220" width="250" height="250" style="left:-125px;top:-236px"><path d="M-12 60h24v130h-24z" fill="#aab1c4"/><path d="M-41 -99H41L99 -41V41L41 99H-41L-99 41V-41z" fill="${BLANCO}"/><path d="M-38 -91H38L91 -38V38L38 91H-38L-91 38V-38z" fill="${C.rojo}"/><text y="22" text-anchor="middle" style="font:900 66px Anybody;font-stretch:76%" fill="#fff">PARE</text></svg>`, vivos);
    pare.style.filter = "drop-shadow(12px 18px 7px rgb(0 0 20 / .36))";
    const spam = globo("¡¡GANA $$$ AQUÍ!!", { fondo: "#ffe3e6", tinta: C.rojo, derecha: true, talla: 62 });
    vivos.append(spam);
    const veta = el("suelto", `<svg viewBox="-110 -110 220 220" width="250" height="250" style="left:-125px;top:-125px">${PROHIBIDO(84, 24)}</svg>`, vivos);
    const c3 = new Cartel(t, x3, { lineas: ["Modera,", "reparte roles,"], desde: 13, fuertes: [0, 2], color: C.amarillo, tinta: NOCHE, acento: C.rojo });
    suena(L3 - 1, "chapa"); sacude(L3 - 1, 6); suena(MODERA + 4, "pare"); sacude(MODERA + 4, 10); suena(MODERA + 9, "pito");
    const bot3 = [x3 - 320, c3.techo, 1.72];
    robot.salta(D + 155, D + 160, [x2 + 210, c2.techo], [x2 + 560, PISO], { alto: 40, k: 1.32, k1: 1.8 });
    robot.corre(D + 160, L3 - 5, [x2 + 560, PISO], [x3 - 560, PISO], { k: 1.8 });
    robot.salta(L3 - 5, L3 + 1, [x3 - 560, PISO], bot3, { alto: 120, k1: 1.72 });
    const CHOCA = MODERA + 7;
    robot.queda(L3 + 1, bot3, (f, n) => {
      const r = n - ROLES;
      if (r < 1) return { ...respira(POSES.pie)(f), tor: 4, h2: 118 + 9 * tiembla(n, CHOCA, 4, 1.4), c2: 6, h1: -40, c1: 60, p1: -16, p2: 18 };
      const tira = Math.max(...roles.map((x) => pulso(n, x.en - 6, 3.2)));
      return n < ROLES + 20 ? { ...POSES.presenta, h2: 60 + 70 * tira, c2: 40 - 30 * tira, tor: 4 + 8 * tira } : { ...POSES.celebra, alza: 24 * Math.abs(Math.sin(r / 3.82)) };
    }, { k: 1.72 });

    // ---------- 4. da la bienvenida y responde comandos ----------
    const x4 = X(5), L4 = D + 213, HOLA = es[18], RESP = es[21];
    const entrada = new Placa(cosas, { x: x4 + 118, y: 672, w: 694, h: 800, color: C.verde, tinta: BLANCO, borde: 14 });
    const g4 = entrada.dibujo(`<rect x="262" y="236" width="330" height="492" rx="12" fill="#067a44"/><rect x="284" y="258" width="286" height="470" rx="6" fill="#d8ffe9"/><g class="visita"></g><g class="hoja"><path class="puerta" fill="${BLANCO}"/><circle class="pomo" r="13" fill="${NOCHE}"/></g><path d="M60 728H634" stroke="#fff" stroke-width="14" stroke-linecap="round"/>`);
    const puerta = g4.querySelector(".puerta"), pomo = g4.querySelector(".pomo"), visita = new Persona(g4.querySelector(".visita"), { color: NOCHE });
    const pase = new Placa(cosas, { x: x4 + 118, y: 366, w: 640, h: 144, color: C.amarillo, tinta: NOCHE, r: 34, borde: 8, margen: 12, tornillos: [[44, 72], [596, 72]], grosor: 20 });
    pase.e.style.transform = "translateZ(60px)";
    const tp = titulo(pase.cara, ["¡BIENVENIDA!"], { x: 84, y: 28, ancho: 472, alto: 96, tope: 120 });
    tp.t.style.left = `${320 - tp.t.offsetWidth / 2}px`;
    const pide = globo("/ayuda", { talla: 78, derecha: true }), ayuda = globo(`<b style="display:block">¡Aquí estoy!</b><i class="r"></i><i class="r" style="width:230px"></i>`, { fondo: "#dfe5ff", talla: 62 });
    ayuda.querySelectorAll(".r").forEach((r) => Object.assign(r.style, { display: "block", height: "20px", width: "330px", borderRadius: "10px", background: "#9aa8f0", marginTop: "18px" }));
    for (const g of [pide, ayuda]) vivos.append(g);
    const c4 = new Cartel(t, x4, { lineas: ["da la bienvenida", "y responde comandos."], desde: 16, fuertes: [2, 5], color: C.azul, acento: C.amarillo });
    suena(L4 - 1, "chapa"); sacude(L4 - 1, 6); suena(HOLA - 1, "puerta"); suena(HOLA + 4, "chapa", { i: 1 }); suena(es[20] - 1, "mensaje", { quien: "yo" }); suena(RESP - 1, "mensaje", { quien: "aurora" });
    const bot4 = [x4 - 372, c4.techo, 1.72];
    robot.va(D + 199, L4 + 4, bot3, bot4);
    robot.queda(L4 + 4, bot4, (f, n) => (n < es[20] ? { ...POSES.hola, h2: 140 + 20 * Math.sin(n / 2.3), alza: 18 * pulso(n, HOLA, 5) } : n < RESP - 2 ? respira(POSES.piensa)(f) : { ...respira(POSES.presenta)(f), alza: 30 * pulso(n, RESP, 4) }), { k: 1.72 });

    // ---------- los precios: con hosting, el robot queda siempre encendido ----------
    const x5 = X(t.PRECIOS), SIEMPRE = precio[7];
    const prendido = new Placa(cosas, { x: x5 + 20, y: 1262, w: 372, h: 212, color: NOCHE, tinta: BLANCO, filete: "#3ddc84", borde: 8, margen: 13, r: 36, tornillos: false, eje: "50% 0%" });
    const tq = titulo(prendido.cara, ["siempre", "encendido"], { x: 46, y: 40, ancho: 280, alto: 70, tope: 126 });
    tq.t.style.textTransform = "uppercase";
    suena(SIEMPRE, "prende");
    const yo5 = [x5 - 290, PISO, 1.6], bot5 = [x5 + 336, PISO, 1.36];
    gente.fuera(D + 177);
    gente.salta(P - 4, P + 6, [x5 - 760, PISO], yo5.slice(0, 2), { alto: 200, k1: 1.6 });
    robot.va(tomas[3].sale - 2, P + 9, bot4, bot5);
    robot.queda(P + 9, bot5, (f, n) => (n < precio[5] - 2 ? { ...duerme, tor: 9 } : n < precio[9] ? { ...entre(duerme, respira(POSES.presenta)(f), suave(tramo(n, precio[5] - 2, precio[5] + 3))), alza: 10 * pulso(n, precio[5], 6) } : baila((n - precio[9]) / 12, 0)), { k: 1.36, espejo: true });
    robot.va(tomas[4].sale - 2, Q + 8, bot5, [X(t.ULTIMA) - 690, PISO]);
    robot.fuera(Q + 9);

    return {
      async pinta(n, c) {
        const r = robot.manos(), p = gente.manos();
        // Sus ojos: apagados mientras nadie lo prende, y de vez en cuando parpadea.
        const apagado = n < AUTO + 4 || (n > P + 9 && n < precio[5]);
        ojos(apagado ? 0.12 : n % 53 < 3 ? 0.15 : 1);
        // 1
        const v1 = t.alaVista(c, x1, 680);
        for (const e of [servidor, tablero, c1.p]) ver(e.e, v1);
        const cubre = muelle(n - CUIDA, 2.4, 0.48);
        ver(escudo, v1 && n > CUIDA);
        escudo.style.transform = `translate(${bot1[0] + 196}px,${bot1[1] - 250}px) scale(${Math.max(0.01, cubre) * (1 + 0.1 * pulso(n, es[9], 4))}) rotate(${-14 * (1 - cubre)}deg)`;
        if (v1) {
          servidor.cae(n - L1);
          tablero.cae(n - L1 - 3, { lado: -1 });
          c1.pinta(n);
          const baja = llega(tramo(n, AUTO - 1, AUTO + 2)), on = n >= AUTO + 1;
          palanca.setAttribute("transform", `translate(118 ${mezcla(156, 284, baja)}) scale(${1 + 0.1 * pulso(n, AUTO + 1, 3)})`);
          led.setAttribute("fill", on ? "#3ddc84" : "#6a7196");
          led.setAttribute("r", 20 + 9 * pulso(n, AUTO + 2, 4));
          filas1.forEach((f, i) => { const a = muelle(n - L1 - i * 1.5, 2.4, 0.6); f.style.opacity = tramo(a, 0, 0.5); f.setAttribute("transform", `translate(${62 + 90 * (1 - a)} ${196 + i * 104})`); });
          luces.forEach((l, i) => { const f = n - es[9] - i * 2; l.setAttribute("fill", f >= 0 ? "#3ddc84" : "#4a549b"); l.setAttribute("r", 15 + 8 * pulso(f, 0, 3)); });
        }
        // 2
        const v2 = t.alaVista(c, x2);
        for (const e of [hostal, manta, c2.p]) ver(e.e, v2);
        const oscuro = suave(tramo(n, NO - 1, NO + 5)) * (1 - suave(tramo(n, D + 154, D + 163)));
        noche.style.background = `rgb(4 6 40 / ${0.46 * oscuro})`;
        ver(noche, oscuro > 0);
        ver(linterna, oscuro > 0.02 && r);
        if (r) Object.assign(linterna.style, { transform: `translate(${r.man2.x}px,${r.man2.y}px) rotate(${-7 + 9 * Math.sin(n / 5)}deg)`, opacity: oscuro });
        if (v2) {
          hostal.cae(n - L2, { lado: -1 });
          manta.cae(n - NO, { desde: -60, lado: 1, gira: 3 });
          c2.pinta(n);
          hora.setAttribute("transform", `rotate(${90 + (n - L2) * 0.5})`);
          minuto.setAttribute("transform", `rotate(${(n - L2) * 6 + 2.4 * tiembla(n, L2 + Math.floor((n - L2) / 6) * 6, 2, 2)})`);
          zetas.forEach((z, i) => { const f = ((n - NO - i * 8) % 30) / 30; z.style.opacity = n > NO + i * 8 ? Math.sin(Math.PI * acota(f)) : 0; z.setAttribute("transform", `translate(${236 + 110 * f + 16 * Math.sin(f * 9)} ${470 - 190 * f}) scale(${0.45 + 0.75 * f}) rotate(${10 * Math.sin(f * 6)})`); });
        }
        // 3
        const v3 = t.alaVista(c, x3);
        for (const e of [sala, c3.p, ...roles.map((x) => x.p)]) ver(e.e, v3);
        const conPare = n > L3 - 8 && n < ROLES + 6;
        ver(pare, conPare && r);
        if (conPare && r) pare.style.transform = `translate(${r.man2.x}px,${r.man2.y + 10}px) rotate(${10 + 12 * tiembla(n, CHOCA, 5, 1.3)}deg) scale(${1 - suave(tramo(n, ROLES, ROLES + 6))})`;
        const s = n - CHOCA, llegaSpam = tramo(n, MODERA - 9, CHOCA);
        ver(spam, n > MODERA - 9 && s < 18);
        spam.style.transform = s < 0 ? `translate(${mezcla(x3 + 1240, x3 + 500, llegaSpam)}px,${mezcla(600, 812, llegaSpam ** 2)}px) rotate(${5 * Math.sin(n)}deg)` : `translate(${x3 + 500 + 17 * s}px,${812 - 46 * s + 4.6 * s * s}px) rotate(${6 * s}deg)`;
        ver(veta, s >= 0 && s < 16);
        veta.style.transform = `translate(${x3 + 216}px,${724 - 20 * tramo(s, 0, 8)}px) scale(${1.5 * Math.max(0.01, muelle(s, 2.8, 0.5)) * (1 - suave(tramo(s, 11, 16)))})`;
        if (v3) {
          sala.cae(n - L3, { lado: 1 });
          c3.pinta(n);
          roles.forEach((x, i) => {
            const f = n - x.en, q = acota((n - x.en + 7) / 7), a = muelle(f, 2.6, 0.42), de_ = r ? [r.man2.x, r.man2.y] : [bot3[0], 700];
            x.p.pon({ si: q > 0, dx: (de_[0] - x.p.x) * (1 - q), dy: (de_[1] - x.p.y) * (1 - q) - 210 * Math.sin(Math.PI * q), gira: -540 * (1 - q) + 9 * tiembla(f, 0, 5, 1.2), k: f < 0 ? mezcla(0.4, 1, q) : 0.8 + 0.2 * a, dz: 60 * (1 - q) });
            x.quien.color(f >= 0 ? x.color : GRIS);
            x.quien.pon(f < 0 ? respira(POSES.pie)(n + i * 8) : { ...POSES.celebra, alza: 26 * Math.abs(Math.sin(f / 3.82)) }, { x: x.x, y: 708, k: 1.78 });
          });
        }
        // 4
        const v4 = t.alaVista(c, x4, 680);
        for (const e of [entrada, pase, c4.p]) ver(e.e, v4);
        const g = [[pide, es[20] - 1, x4 + 372, 604], [ayuda, RESP - 1, x4 - 310, 778]];
        g.forEach(([e, en, x, y], i) => { const b = muelle(n - en, 2.5, 0.52); ver(e, v4 && n > en); e.style.transform = `translate(${x}px,${y}px) rotate(${(i ? -3 : 4) + 9 * (1 - b)}deg) scale(${Math.max(0.01, b)})`; });
        if (v4) {
          entrada.cae(n - L4, { lado: -1 });
          pase.cae(n - HOLA - 5, { desde: -380, lado: 1, gira: 8 });
          c4.pinta(n);
          const abre = muelle(n - HOLA + 1, 1.7, 0.62), q = 284 + 286 * Math.cos(abre * 1.25), h = 34 * Math.sin(Math.min(1.25, abre * 1.25));
          puerta.setAttribute("d", `M284 258L${q} ${258 - h}V${728 + h}L284 728z`);
          pomo.setAttribute("transform", `translate(${q - 38} 496)`);
          const anda = suave(tramo(n, HOLA + 1, HOLA + 16));
          visita.pon(n < HOLA + 16 ? { ...camina(n * 0.6), h2: 140, c2: 16 } : n < RESP ? respira(POSES.fono)(n) : { ...POSES.celebra, alza: 26 * Math.abs(Math.sin((n - RESP) / 3.82)) }, { x: mezcla(500, 480, anda), y: 722, k: mezcla(1.3, 1.8, anda), espejo: true, si: n > HOLA - 1 });
        }
        // Los precios
        ver(prendido.e, t.alaVista(c, x5));
        prendido.abre(n - SIEMPRE + 5);
        tq.palabras.forEach((e, i) => { e.style.opacity = mezcla(0.25, 1, tramo(n, precio[7 + i] - 1, precio[7 + i] + 2)); e.style.color = n >= precio[8] ? "#3ddc84" : ""; });
      },
    };
  },
};
