/** «En caso de mil aplicaciones y ninguna tuya»: la aplicación móvil. */
import { acota, BLANCO, COLORES as C, el, llega, mezcla, muelle, NOCHE, SENALES, suave, titulo, tramo } from "../piezas.js";
import { alzando, baila, camina, Cartel, entre, Medida, nodo, Persona, Placa, POSES, picto, pulso, telefono, tiembla, ver } from "../senales.js";

/** El ícono de la app de quien la encarga: 200 × 200, centrado en el origen. */
const MARCA = `<rect x="-100" y="-100" width="200" height="200" rx="46" fill="url(#marca)"/><path d="M-54 -94H54a40 40 0 0 1 40 40V-8H-94v-46a40 40 0 0 1 40 -40z" fill="#fff" opacity=".17"/><text y="-8" text-anchor="middle" style="font:900 76px Anybody;font-stretch:124%" fill="#fff">TU</text><text y="58" text-anchor="middle" style="font:900 60px Anybody;font-stretch:82%" fill="#fff">MARCA</text>`;
const suelto = (padre, t, html) => el("suelto", `<svg viewBox="-100 -100 200 200" width="${t}" height="${t}" style="left:${-t / 2}px;top:${-t / 2}px">${html}</svg>`, padre);
/** Rayitos que saltan alrededor de un golpe. */
const chispas = (r0, r1, cuantas, color) => Array.from({ length: cuantas }, (_, i) => { const a = (i / cuantas) * Math.PI * 2 + 0.2; return `<path d="M${Math.cos(a) * r0} ${Math.sin(a) * r0}L${Math.cos(a) * r1} ${Math.sin(a) * r1}" stroke="${color}" stroke-width="13" stroke-linecap="round"/>`; }).join("");

export const caso = {
  muro: C.celeste, zocalo: "#1490d6", riel: NOCHE, rielTinta: C.amarillo, martillo: "amarillo", sentido: -1,
  nombre: "Aplicación móvil", titulo: ["Aplicación", "móvil"], palabrasTitulo: 2, tituloColor: NOCHE, altoTitulo: 300, altoEnvase: 560, envaseX: 190,
  paradas: [{ llega: 59 }, { llega: 117 }, { llega: 181 }, { llega: 243 }],
  adhesivo: ["a tu", "medida"],
  pregunta: "Hola, tengo una idea para una app 💡", respuesta: "¡Cuéntanos! Te la cotizamos a medida.",

  async monta(t) {
    const { D, P, Q, X, S, PISO, es, precio, gente, respira, suena, sacude, cosas, vivos, tomas } = t;
    t.tintes.insertAdjacentHTML("beforeend", `<linearGradient id="marca" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#ff8f2e"/><stop offset="1" stop-color="#e8193a"/></linearGradient>`);

    // ---------- 1. un programa con tu marca: el espacio que faltaba entre mil aplicaciones ----------
    const x1 = X(2), L1 = D + 59, PONE = es[6];
    const tel = telefono(cosas, { x: x1 + S * 118, y: 694, w: 510, h: 850, fondo: "linear-gradient(160deg, #3c50c9, #1a2468 62%, #10174a)" });
    const barra = el("", `<span>12:30</span>${SENALES}`, tel.pantalla);
    Object.assign(barra.style, { position: "absolute", left: "44px", right: "40px", top: "22px", display: "flex", justifyContent: "space-between", alignItems: "center", color: BLANCO, font: "700 30px Rubik" });
    barra.lastChild.style.width = "96px";
    const LADO = 116, hueco = { c: 1, f: 1 }, celdas = [];
    const centro = (c, f) => [237 + (c - 1) * 148, 168 + f * 176];
    ["comenta", "calendario", "musica", "pin", null, "carro", "campana", "carta", "tabla", "caja", "candado", "rayo"].forEach((cual, i) => {
      const [c, f] = [i % 3, Math.floor(i / 3)], [x, y] = centro(c, f);
      const e = suelto(tel.pantalla, LADO, cual ? `<rect x="-100" y="-100" width="200" height="200" rx="46" fill="${["#7c88b6", "#95a0c6", "#6b77a8"][i % 3]}"/><g transform="translate(-58 -58) scale(1.16)">${picto(cual, 50, 50, 100, "#d4daee", "#7c88b6")}</g>` : `<rect class="vacio" x="-96" y="-96" width="192" height="192" rx="44" fill="#fff" fill-opacity=".1" stroke="#fff" stroke-width="9" stroke-dasharray="26 20"/><path d="M0 -38V38M-38 0H38" stroke="#fff" stroke-width="13" stroke-linecap="round"/>`);
      celdas.push({ e, x, y, c, f, cual });
    });
    const puesta = suelto(tel.pantalla, LADO, `<g class="rayos">${chispas(132, 176, 12, C.amarillo)}</g>${MARCA}`), rayos = puesta.querySelector(".rayos");
    const nombreApp = el("", "Tu app", tel.pantalla);
    Object.assign(nombreApp.style, { position: "absolute", left: "0", right: "0", top: `${centro(1, 1)[1] + 66}px`, textAlign: "center", color: BLANCO, font: "700 31px Rubik" });
    const volando = suelto(vivos, 210, MARCA);
    volando.style.filter = "drop-shadow(14px 22px 8px rgb(0 0 20 / .36))";
    const c1 = new Cartel(t, x1, { lineas: ["Un programa", "con tu marca,"], desde: 2, fuertes: [4], color: NOCHE, acento: C.amarillo });
    suena(L1 - 1, "chapa"); sacude(L1 - 1, 7); suena(PONE - 8, "vuelo"); suena(PONE, "encaja"); sacude(PONE, 11);
    const yo1 = [x1 - S * 338, c1.techo, 1.62];
    gente.va(D + 46, L1 + 6, [X(1) - S * 330, PISO], yo1, { con: alzando });
    gente.queda(L1 + 6, yo1, (f, n) => (n < PONE - 12 ? { ...POSES.carga, tor: 3 * Math.sin(n / 3.8), alza: 0 } : n < PONE - 8 ? { ...POSES.carga, p1: -30, r1: -52, p2: 30, r2: 52, h1: -150, h2: 150, c1: 50, c2: -50 } : n < PONE + 3 ? { ...POSES.golpea, tor: 20, h1: 120, h2: 140, c1: 0, c2: 0, alza: 24 } : { ...POSES.celebra, alza: 30 * Math.abs(Math.sin((n - PONE - 3) / 3.82)) }), { k: 1.62, espejo: S < 0 });

    // ---------- 2. que tus clientes instalan en su teléfono ----------
    const x2 = X(3), L2 = D + 117, BAJA = es[10], LISTOS = [BAJA + 14, BAJA + 24, BAJA + 19];
    const clientes = new Placa(cosas, { x: x2, y: 672, w: 930, h: 800 });
    const columnas = [178, 465, 752];
    const g2 = clientes.dibujo(`<g fill="none" stroke="${C.celeste}" stroke-width="13" stroke-linecap="round" stroke-dasharray="2 30">${columnas.map((x) => `<path class="hilo" d="M465 210C465 ${x === 465 ? 250 : 262} ${x} 210 ${x} 300"/>`).join("")}</g>
      <g class="madre" transform="translate(465 142) scale(.98)">${MARCA}</g>
      ${columnas.map((x) => `<g class="aparato" transform="translate(${x} 440)"><rect x="-86" y="-134" width="172" height="268" rx="34" fill="${NOCHE}"/><rect x="-74" y="-122" width="148" height="244" rx="24" fill="#d9f0ff"/><circle r="50" fill="none" stroke="#fff" stroke-width="17"/><circle class="aro" r="50" fill="none" stroke="${C.verde}" stroke-width="17" stroke-linecap="round" pathLength="100" stroke-dasharray="0 200" transform="rotate(-90)"/><path class="flecha" d="M0 -22V20M-19 3 0 22 19 3" fill="none" stroke="${NOCHE}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><g class="ficha">${MARCA}</g><g class="visto"><circle r="33" fill="${C.verde}"/>${picto("visto", 0, 0, 42, BLANCO)}</g></g>`).join("")}<g class="publico"></g>`);
    const [hilos, aparatos, madre] = [[...g2.querySelectorAll(".hilo")], [...g2.querySelectorAll(".aparato")], g2.querySelector(".madre")];
    const vecinos = [new Persona(g2.querySelector(".publico"), { color: C.azul }), new Persona(g2.querySelector(".publico"), { color: C.rojo })];
    const c2 = new Cartel(t, x2, { lineas: ["que tus clientes", "instalan en su teléfono."], desde: 7, fuertes: [2, 3], color: C.azul, acento: C.amarillo });
    suena(L2 - 1, "chapa"); sacude(L2 - 1, 7); suena(BAJA, "baja");
    LISTOS.forEach((n, i) => suena(n, "listo", { i }));
    const yo2 = [x2, c2.techo, 1.5];
    gente.va(D + 104, L2 + 5, yo1, yo2);
    gente.queda(L2 + 5, yo2, (f, n) => (n < LISTOS[1] + 2 ? respira(POSES.fono)(f) : { ...POSES.celebra, alza: 32 * Math.abs(Math.sin((n - LISTOS[1] - 2) / 3.82)) }), { k: 1.5, espejo: S < 0 });

    // ---------- 3. pantallas y funciones a tu medida ----------
    const x3 = X(4), L3 = D + 181, FUN = es[16], MIDE = es[17];
    const sol = new Placa(cosas, { x: x3, y: 690, w: 880, h: 880, forma: "disco", color: C.amarillo, borde: 18, margen: 24, tornillos: false });
    const linea = (x, y, w, h, c, r = 8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
    const GRIS = "#cfd5e4", vistas = [
      // Una tienda, un mapa, la portada, una agenda y un perfil.
      `<rect width="262" height="480" fill="#fff"/>${linea(0, 0, 262, 74, C.azul, 0)}${linea(22, 32, 110, 20, BLANCO)}${[0, 1, 2, 3].map((i) => `<g transform="translate(${20 + (i % 2) * 116} ${96 + Math.floor(i / 2) * 156})">${linea(0, 0, 106, 92, [C.naranjaClaro, C.celesteClaro, C.celesteClaro, C.naranjaClaro][i], 14)}${linea(0, 102, 84, 13, GRIS)}${linea(0, 122, 54, 15, NOCHE)}</g>`).join("")}${linea(20, 412, 222, 48, C.verde, 24)}`,
      `<rect width="262" height="480" fill="#cfeeda"/><path d="M-10 130 280 60M60 -10 110 490M-10 330 280 400M200 -10 170 490" stroke="#fff" stroke-width="24"/><path d="M84 420 96 352 186 372 192 236" fill="none" stroke="${C.azul}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 25"/>${picto("pin", 192, 184, 104, C.rojo, BLANCO)}`,
      `<rect width="262" height="480" fill="#1b2468"/><circle cx="131" cy="176" r="128" fill="#2a46f0"/><g transform="translate(131 176) scale(.76)">${MARCA}</g>${linea(40, 318, 182, 22, BLANCO)}${linea(72, 350, 118, 14, "#9aa6e8")}${linea(34, 396, 194, 54, C.amarillo, 27)}`,
      `<rect width="262" height="480" fill="#fff"/>${linea(0, 0, 262, 74, C.rojo, 0)}${linea(22, 32, 90, 20, BLANCO)}${Array.from({ length: 20 }, (_, i) => linea(20 + (i % 4) * 57, 96 + Math.floor(i / 4) * 56, 48, 46, i === 6 ? C.verde : i === 13 ? C.naranja : "#e9edf6", 12)).join("")}${linea(20, 392, 222, 62, "#e9edf6", 16)}${linea(38, 414, 130, 18, NOCHE)}`,
      `<rect width="262" height="480" fill="#fff"/>${linea(0, 0, 262, 150, C.naranja, 0)}<circle cx="131" cy="150" r="58" fill="#fff"/><circle cx="131" cy="136" r="19" fill="${NOCHE}"/><path d="M93 190a38 34 0 0 1 76 0z" fill="${NOCHE}"/>${linea(56, 232, 150, 20, NOCHE)}${[0, 1, 2].map((i) => `${linea(20, 284 + i * 60, 222, 46, "#e9edf6", 14)}${linea(38, 300 + i * 60, 120 - i * 18, 14, "#9aa3bd")}`).join("")}`,
    ];
    const abanico = [0, 4, 1, 3, 2].map((i) => {
      const p = new Placa(cosas, { x: x3, y: 742, w: 286, h: 504, color: "#161b3d", r: 46, borde: 0, tornillos: false, grosor: 14, eje: "50% 118%" });
      const d = p.dibujo(`<clipPath id="vista${i}"><rect width="262" height="480" rx="36"/></clipPath><g transform="translate(12 12)" clip-path="url(#vista${i})">${vistas[i]}</g>`);
      return { p, i, d };
    });
    const fichas = [["carro", C.verde], ["calendario", C.rojo], ["campana", C.naranja], ["pin", C.azul]].map(([cual, color], i) => {
      const a = ((i - 1.5) * 24 * Math.PI) / 180, p = new Placa(cosas, { x: x3 + Math.sin(a) * 628, y: 1040 - Math.cos(a) * 656, w: 158, h: 158, forma: "disco", color, tinta: BLANCO, borde: 8, margen: 8, grosor: 16, tornillos: false });
      p.e.style.transform = "translateZ(110px)";
      p.dibujo(picto(cual, 79, 79, 84, BLANCO, color));
      suena(FUN + i * 4, "tapa", { i });
      return p;
    });
    const c3 = new Cartel(t, x3, { lineas: ["Pantallas y funciones", "a tu medida,"], desde: 14, fuertes: [5], color: NOCHE, acento: C.amarillo });
    const cinta = el("huincha", "", vivos), cabo = [x3 + S * 424, c3.techo - 92];
    Object.assign(cinta.style, { height: "66px", top: `${cabo[1]}px` });
    for (let i = 1; i < 13; i++) Object.assign(el("", i, cinta).style, { position: "absolute", [S > 0 ? "right" : "left"]: `${i * 72 - 32}px`, top: "22px", width: "60px", textAlign: "center" });
    suena(L3 - 1, "chapa"); sacude(L3 - 1, 6); suena(es[14] + 1, "abanico"); suena(MIDE, "huincha");
    const yo3 = [x3 + S * 400, c3.techo, 1.5], fin3 = [x3 - S * 372, c3.techo, 1.5];
    gente.va(D + 168, L3 + 4, yo2, [x3 - S * 420, c3.techo, 1.5]);
    const tirando = (n) => mezcla(x3 - S * 420, x3 + S * 380, suave(tramo(n, MIDE - 9, es[19] + 7)));
    gente.hace(L3 + 4, (n) => ({ pose: n < MIDE - 9 ? respira(POSES.presenta)(n) : n < es[19] + 7 ? { ...camina(n * 0.62), h1: -58, c1: -20, h2: -30, c2: 30 } : { ...respira(POSES.pie)(n), h1: -96, c1: 6 }, x: tirando(n), y: c3.techo, k: 1.5, espejo: S < 0 }));

    // ---------- 4. para Android, iPhone o ambos ----------
    const x4 = X(5), L4 = D + 243, AMBOS = es[24];
    const puertas = [["ANDROID", C.verde, es[21]], ["IPHONE", C.azul, es[22]]].map(([texto, color, cuando], i) => {
      const lado = i ? 1 : -1, p = new Placa(cosas, { x: x4 + lado * 236, y: 640, w: 446, h: 740, color, tinta: BLANCO, borde: 13, margen: 20, eje: `${i ? 100 : 0}% 50%` });
      const tt = titulo(p.cara, [texto], { x: 62, y: 58, ancho: 322, alto: 104, tope: 140 });
      tt.t.style.left = `${223 - tt.t.offsetWidth / 2}px`;
      const g = p.dibujo(`<g class="aqui"></g><g class="tel">${i ? `<rect x="-60" y="-118" width="120" height="236" rx="28" fill="#fff"/><rect x="-49" y="-107" width="98" height="214" rx="19" fill="${color}"/><rect x="-20" y="-97" width="40" height="13" rx="6.5" fill="#fff"/>` : `<rect x="-60" y="-118" width="120" height="236" rx="20" fill="#fff"/><rect x="-49" y="-107" width="98" height="214" rx="11" fill="${color}"/><circle cy="-91" r="7" fill="#fff"/>`}<g transform="translate(0 8) scale(.36)">${MARCA}</g></g>`);
      suena(cuando - 2, "chapa", { i }); sacude(cuando - 2, 6);
      return { p, lado, cuando, quien: new Persona(g.querySelector(".aqui"), { color: BLANCO }), tel: g.querySelector(".tel") };
    });
    const c4 = new Cartel(t, x4, { lineas: ["para Android, iPhone", "o ambos."], desde: 20, fuertes: [4], color: BLANCO, tinta: NOCHE, acento: C.rojo });
    const choque = suelto(vivos, 300, `<g>${chispas(44, 92, 10, C.amarillo)}</g>`), choque2 = suelto(vivos, 300, `<g>${chispas(44, 92, 10, C.amarillo)}</g>`);
    suena(AMBOS, "chocala"); sacude(AMBOS, 10);
    const yo4 = [x4, c4.techo, 1.5];
    gente.va(D + 230, L4 + 5, fin3.map((v, i) => (i ? v : x3 + S * 380)), yo4);
    gente.queda(L4 + 5, yo4, (f, n) => {
      const m = n - AMBOS, sube = m > -7 && m < 8 ? 1 - (m / 7) ** 2 : 0;
      if (m < -7) return { ...respira(POSES.pie)(f), h1: -11 - 70 * tramo(n, es[21] - 2, es[21] + 3) * (1 - tramo(n, es[22] - 5, es[22])), h2: 11 + 70 * tramo(n, es[22] - 2, es[22] + 3) };
      return { ...(m < 9 ? { ...POSES.salta, tor: 0, h1: -122, c1: -6, h2: 122, c2: 6, p1: -24, r1: -46, p2: 24, r2: 46, ancho: 1 } : POSES.celebra), alza: m < 9 ? 120 * Math.max(0, sube) : 30 * Math.abs(Math.sin((m - 9) / 3.82)) };
    }, { k: 1.5 });

    // ---------- el precio también es a medida ----------
    const x5 = X(t.PRECIOS), IDEA = precio[8], COTIZA = precio[11];
    const tabla = new Medida(cosas, { x: x5, y: 462, etiqueta: ["El precio también es"], texto: "a medida", cuando: precio.slice(0, 4), color: BLANCO, tinta: NOCHE, acento: C.rojo });
    const idea = new Placa(cosas, { x: x5 + S * 150, y: 908, w: 500, h: 372, r: 90, color: NOCHE, tinta: BLANCO, borde: 0, tornillos: false, grosor: 20 });
    const gi = idea.dibujo(`<g class="rayos5" transform="translate(250 176)">${chispas(146, 186, 12, C.amarillo)}</g><g class="foco">${picto("ampolleta", 250, 192, 236, "#59608f", "#8f97c4")}</g><g class="foco">${picto("ampolleta", 250, 192, 236, C.amarillo, BLANCO)}</g>`), focos = [...gi.querySelectorAll(".foco")], rayos5 = gi.querySelector(".rayos5");
    const hoja = new Placa(cosas, { x: x5 + S * 150, y: 908, w: 500, h: 372, r: 34, color: BLANCO, tinta: NOCHE, borde: 0, tornillos: false, grosor: 14 });
    const gh = hoja.dibujo(`<rect width="500" height="92" fill="${C.verde}"/><text x="40" y="66" style="font:900 58px Anybody;font-stretch:90%" fill="#fff">TU COTIZACIÓN</text>${[0, 1, 2].map((i) => `<g transform="translate(44 ${122 + i * 78})"><rect width="54" height="54" rx="14" fill="#e6ebf5"/><g class="marca5">${picto("visto", 28, 26, 46, C.verde)}</g><rect x="80" y="17" width="${[300, 246, 184][i]}" height="22" rx="11" fill="${i === 2 ? NOCHE : GRIS}"/></g>`).join("")}`), marcas5 = [...gh.querySelectorAll(".marca5")];
    const c5 = new Cartel(t, x5, { palabras: precio, lineas: ["Cuéntanos tu idea", "y la cotizamos."], desde: 6, fuertes: [2, 5], color: C.azul, acento: C.amarillo, antes: 36 });
    suena(P + 8, "cadena"); sacude(P + 9, 7); suena(precio[4] - 2, "huincha"); suena(IDEA, "idea"); suena(COTIZA - 3, "papel"); [0, 1, 2].forEach((i) => suena(COTIZA + 4 + i * 4, "tecla", { i }));
    const yo5 = [x5 - S * 330, c5.techo, 1.5];
    gente.va(tomas[3].sale - 2, P + 10, yo4, yo5);
    gente.queda(P + 10, yo5, (f, n) => (n < precio[6] - 4 ? respira(POSES.presenta)(f) : n < IDEA ? respira(POSES.piensa)(f) : n < COTIZA ? { ...POSES.hola, alza: 26 * Math.abs(Math.sin((n - IDEA) / 3.82)) } : { ...POSES.celebra, alza: 26 * Math.abs(Math.sin((n - IDEA) / 3.82)) }), { k: 1.5, espejo: S < 0 });
    gente.va(tomas[4].sale - 2, Q + 8, yo5, [X(t.ULTIMA) - S * 690, PISO]);

    return {
      async pinta(n, c) {
        // 1
        const v1 = t.alaVista(c, x1);
        ver(tel.e, v1); ver(c1.p.e, v1);
        const m = t.manos();
        const lleva = n >= D + 47 && n < PONE;
        ver(volando, lleva);
        if (lleva && m) {
          const sobre = { x: (m.man1.x + m.man2.x) / 2, y: (m.man1.y + m.man2.y) / 2 - 92 };
          const f = suave(tramo(n, PONE - 8, PONE)), [hx, hy] = centro(1, 1), fin = { x: x1 + S * 118 - 237 + hx, y: 694 - 407 + hy };
          const nace = muelle(n - D - 46, 2.4, 0.55);
          volando.style.transform = `translate(${mezcla(sobre.x, fin.x, f)}px,${mezcla(sobre.y, fin.y, f) - 150 * Math.sin(Math.PI * f)}px) rotate(${-S * 360 * f + 7 * Math.sin(n / 2.6) * (1 - f)}deg) scale(${Math.max(0.01, nace) * mezcla(1, LADO / 210, f)})`;
        }
        if (v1) {
          tel.cae(n - L1);
          c1.pinta(n);
          const g = n - PONE;
          celdas.forEach((z, i) => {
            const nace = muelle(n - L1 + 2 - (z.c + z.f) * 1.4, 2.6, 0.55), lejos = Math.hypot(z.c - 1, z.f - 1), golpe = g >= 0 && z.cual ? 24 * Math.exp(-g / 4) * Math.cos(g * 0.9) / Math.max(1, lejos) : 0;
            z.e.style.visibility = z.cual || g < 0 ? "visible" : "hidden";
            z.e.style.transform = `translate(${z.x + (z.c - 1) * golpe}px,${z.y + (z.f - 1) * golpe}px) scale(${Math.max(0.01, nace) * (z.cual ? 1 : 1 + 0.07 * Math.sin(n / 2.2))})`;
            z.e.style.opacity = z.cual ? mezcla(1, 0.62, tramo(g, 0, 8)) : 1;
          });
          puesta.style.visibility = nombreApp.style.visibility = g >= 0 ? "visible" : "hidden";
          puesta.style.transform = `translate(${celdas[4].x}px,${celdas[4].y}px) scale(${1.16 + 0.55 * Math.exp(-Math.max(0, g) / 5) * Math.cos(Math.max(0, g) * 0.62)})`;
          rayos.style.opacity = 1 - tramo(g, 6, 13);
          rayos.setAttribute("transform", `scale(${0.8 + 0.5 * llega(tramo(g, 0, 10))}) rotate(${g * 2})`);
        }
        // 2
        const v2 = t.alaVista(c, x2);
        ver(clientes.e, v2); ver(c2.p.e, v2);
        if (v2) {
          clientes.cae(n - L2, { lado: -1 });
          c2.pinta(n);
          madre.setAttribute("transform", `translate(465 142) scale(${0.98 * (1 + 0.16 * pulso(n, BAJA, 5))})`);
          hilos.forEach((h) => { h.style.opacity = tramo(n, BAJA - 4, BAJA); h.setAttribute("stroke-dashoffset", -n * 3.2); });
          aparatos.forEach((a, i) => {
            const nace = muelle(n - es[9] + 3 - [1, 0, 2][i] * 2, 2.5, 0.52), q = suave(tramo(n, BAJA, LISTOS[i])), f = n - LISTOS[i], sale = muelle(f, 2.8, 0.45);
            a.setAttribute("transform", `translate(${columnas[i]} ${440 - 16 * pulso(f, 0, 4)}) scale(${Math.max(0.01, nace)}) rotate(${8 * tiembla(f, 0, 4, 1.3)})`);
            a.querySelector(".aro").setAttribute("stroke-dasharray", `${q * 100} 200`);
            a.querySelector(".aro").style.opacity = q > 0.01 && f < 3 ? 1 : 0;
            a.querySelector(".flecha").style.opacity = f < 0 ? 1 : 0;
            a.querySelector(".flecha").setAttribute("transform", `translate(0 ${4 * Math.sin(n / 2)})`);
            const fi = a.querySelector(".ficha"), vi = a.querySelector(".visto"), v = muelle(f - 3, 2.8, 0.45);
            fi.style.display = f > 0 ? "" : "none"; vi.style.display = f > 3 ? "" : "none";
            fi.setAttribute("transform", `scale(${0.6 * Math.max(0.01, sale)})`);
            vi.setAttribute("transform", `translate(62 -112) scale(${Math.max(0.01, v)})`);
          });
          vecinos.forEach((v, i) => {
            const nace = muelle(n - es[9] + 1 - i * 2, 2.5, 0.55), f = n - LISTOS[i * 2] - 1;
            v.pon(f < 0 ? respira(POSES.fono)(n + i * 9) : { ...POSES.celebra, alza: 30 * Math.abs(Math.sin(f / 3.82)) }, { x: columnas[i * 2], y: 770, k: 0.93 * Math.max(0.01, nace), espejo: i === 1, si: nace > 0 });
          });
        }
        // 3
        const v3 = t.alaVista(c, x3);
        for (const e of [sol, c3.p, ...abanico.map((a) => a.p), ...fichas]) ver(e.e, v3);
        ver(cinta, v3 && n >= MIDE - 9);
        if (v3) {
          sol.voltea(n - L3 + 8, { lado: S });
          c3.pinta(n);
          abanico.forEach(({ p, i }) => {
            const a = muelle(n - es[14] - 1, 1.9, 0.5), sube = llega(tramo(n, L3 - 8, L3 + 2)), k = i - 2;
            p.pon({ si: n > L3 - 8, gira: k * 17.5 * a + 0.8 * Math.sin(n / 11 + i), dy: 900 * (1 - sube) + Math.abs(k) * 8, dz: 26 + (2 - Math.abs(k)) * 20 + (k > 0 ? 6 : 0), k: 0.94 + 0.04 * pulso(n, es[14] + 1, 5) });
          });
          fichas.forEach((p, i) => p.cae(n - FUN - i * 4, { desde: -420, lado: i % 2 ? 1 : -1, gira: 40 }));
          const a = x3 - S * 440, b = m && n >= MIDE - 9 ? m.man1.x : a;
          Object.assign(cinta.style, { left: `${Math.min(a, b)}px`, width: `${Math.max(0, Math.abs(b - a))}px`, filter: "drop-shadow(8px 14px 6px rgb(0 0 20 / .3))" });
        }
        // 4
        const v4 = t.alaVista(c, x4, 680);
        for (const e of [c4.p, ...puertas.map((p) => p.p)]) ver(e.e, v4);
        const tras = n - AMBOS;
        for (const [e, lado] of [[choque, -1], [choque2, 1]]) {
          ver(e, v4 && tras >= 0 && tras < 11);
          e.style.transform = `translate(${x4 + lado * 112}px,${c4.techo - 470}px) scale(${0.35 + 0.75 * llega(tramo(tras, 0, 10))}) rotate(${tras * 4}deg)`;
          e.style.opacity = 1 - tramo(tras, 5, 11);
        }
        if (v4) {
          c4.pinta(n);
          puertas.forEach(({ p, lado, cuando, quien, tel: fono }, i) => {
            p.voltea(n - cuando + 5, { lado, desde: 104 });
            const f = tramo(n, AMBOS - 6, AMBOS), baja = tramo(n, AMBOS + 8, AMBOS + 13);
            const quieto = { ...POSES.pie, h2: 20, c2: 96 }, choca = { ...POSES.hola, h2: 128, c2: 6 };
            const pose = entre(quieto, choca, f * (1 - baja));
            quien.pon({ ...(baja >= 1 ? baila((n - AMBOS) / 12, 2) : pose), alza: 0 }, { x: 223 - lado * 46, y: 676, k: 1.95, espejo: lado > 0 });
            fono.setAttribute("transform", `translate(${223 + lado * 112} ${430 + 5 * Math.sin(n / 6 + i)}) rotate(${lado * 6}) scale(${Math.max(0.01, muelle(n - cuando - 3, 2.6, 0.5))})`);
          });
        }
        // El precio
        const v5 = t.alaVista(c, x5, 680);
        for (const e of [tabla.p, idea, hoja, c5.p]) ver(e.e, v5);
        if (v5) {
          tabla.pinta(n, P + 1, muelle(n - precio[4] + 4, 1.5, 0.6));
          c5.pinta(n);
          const prende = n - IDEA, vuelta = tramo(n, COTIZA - 5, COTIZA + 1), nace = muelle(n - precio[6] + 26, 2.4, 0.52);
          idea.pon({ si: n > precio[6] - 26 && vuelta < 0.5, k: Math.max(0.01, nace) * (1 + 0.1 * pulso(prende, 0, 4)), ry: 180 * vuelta, dz: 40, gira: 1.6 * Math.sin(n / 9) });
          focos.forEach((f, i) => (f.style.opacity = i ? tramo(prende, -1, 1) : 1));
          rayos5.style.opacity = prende > 0 ? 0.65 + 0.35 * Math.sin(n / 1.9) : 0;
          rayos5.setAttribute("transform", `translate(250 176) rotate(${n * 1.5}) scale(${0.8 + 0.2 * llega(tramo(prende, 0, 7))})`);
          hoja.pon({ si: vuelta >= 0.5, ry: 180 * vuelta - 180, dz: 40, gira: -2.5, k: 1 + 0.07 * pulso(n, COTIZA + 1, 4) });
          marcas5.forEach((e, i) => { const a = muelle(n - COTIZA - 4 - i * 4, 2.8, 0.5); e.style.opacity = a > 0 ? 1 : 0; e.setAttribute("transform", `translate(28 26) scale(${Math.max(0.01, a)}) translate(-28 -26)`); });
        }
      },
    };
  },
};
