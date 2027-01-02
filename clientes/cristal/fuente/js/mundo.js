// El patio en 3D: carga el modelo y su luz, y dibuja cada cuadro a partir de un «estado» (cámara, hora, nivel del agua, qué se ve).
import { G, M, V, entre, mezcla, motor, suave } from "./gl.js";
import * as S from "./sombras.js";
import { HOJA, pasto, plantas, triangular } from "./plantas.js";
import { desempacar } from "./desempacar.js";

const CAJA = [-10.9, 1.6, 17.8, 14.4], ONDAS = [256, 208];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lin3 = (h) => rgb(h).map((v) => v ** 2.2);
const PIEZA = { base: 0, agua: 1, hoja: 2, taller: 3, entrada: 4, casa: 5 };

/** Cómo está todo si nadie dice lo contrario. Cada vista cambia lo que necesita y el motor pasa de una a otra de a poco. */
export const BASE = {
  x: -0.5, y: 2.5, z: 0, giro: 111, alto: 30, radio: 17, lente: 28, cx: 0, cy: 0, mw: 1, mh: 1, vaiven: 1, // tr, tg, tb: el color que se ve detrás del vidrio
  alza: 1, logo: 0, tarde: 0, luces: 0, p0: 1, p1: 1, p2: 1, p3: 1, p4: 1, p5: 1, patio: 1, mapa: 0,
  nivel: 0.06, alga: 0, mugre: 0, pintura: 1, brillo: 1,
  largo: 0, corte: 1, riego: 0, flores: 1, poda: 1, hojas: 0,
  techo: 0, llave: 0, abre: 0, arena: 0, juguetes: 1,
  sx: 0.2, sy: -1.2, sz: 7.4, malla: 0, robot: 0, rodillo: 0, medidor: 0, cortadora: 0, tijera: 0, signo1: 0, signo2: 0, signo3: 0, signo4: 0,
  pega: 0, // 1: sube con la página
  vi: -1.8, vd: 1.8, vt: 3, // hasta dónde se ve: a la izquierda, a la derecha y arriba
  mx: 0.4836, my: 0.7149, salto: 0, tr: 0.545, tg: 0.894, tb: 0.984, sr: 0.01, sg: 0.13, sb: 0.3, sa: 0.34,
};

export const fondoPiscina = (info, y) => { const t = entre((y - 5) / 8), s = t * t * (3 - 2 * t); return mezcla(info.hondo[0], info.hondo[1], s); };

/** Arma el mundo. `carga` trae cada archivo; `calidad` va de 0 (teléfono modesto) a 2 (computador). */
export async function crearMundo(lienzo, { info, carga, calidad = 2, tope = 2 }) {
  const gl = lienzo.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: !!globalThis.__fotos });
  if (!gl) throw new Error("sin WebGL 2");
  const k = motor(gl), fino = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
  const P = {
    cosa: k.programa(S.COSA_V, S.COSA_F), hondo: k.programa(S.COSA_V, S.COSA_F, "#define SUMERGIDO\n"), agua: k.programa(S.AGUA_V, S.AGUA_F), costado: k.programa(S.COSTADO_V, S.COSTADO_F), vidrio: k.programa(S.COSTADO_V, S.VIDRIO_F),
    onda: k.programa(S.PLANA_V, S.ONDA_F), sombra: k.programa(S.SOMBRA_V, S.SOMBRA_F), pasto: k.programa(S.PASTO_V, S.COLOR_F), hoja: k.programa(S.HOJA_V, S.COLOR_F),
    pega: k.programa(S.PEGA_V, S.PEGA_F), forma: k.programa(S.FORMA_V, S.FORMA_F), gota: k.programa(S.GOTA_V, S.GOTA_F),
    ...(calidad > 1 ? { espejo: k.programa(S.COSA_V, S.COSA_F, "#define ESPEJO\n") } : {}),
  };
  const [bytes, luzDia, caustica, logo] = await Promise.all([carga.modelo(), carga.imagen("luz-dia"), carga.imagen("caustica"), carga.imagen("logo")]);
  const datos = desempacar(bytes, info);

  // ---------- texturas ----------
  const tex = { dia: k.textura(luzDia, { fino: 4 }), caustica: k.textura(caustica, { repite: true, fino: 4 }), logo: k.textura(logo, { fino: 4 }) };
  luzDia.close?.(); caustica.close?.(); logo.close?.();
  tex.tarde = tex.luces = tex.dia;
  const capa = (n) => { const [en, w, h, c] = info.capas[n]; return { w, h, c, d: new Uint8Array(datos.buffer, datos.byteOffset + en, w * h * c) }; };
  const masc = capa("piscina"), somb = capa("sombra"), sieg = capa("siega");
  tex.masc = k.textura(masc.d, { w: masc.w, h: masc.h, interno: gl.RG8, formato: gl.RG, mapas: false });
  tex.sombra = k.textura(somb.d, { w: somb.w, h: somb.h, interno: gl.R8, formato: gl.RED, mapas: false });
  const siega = new Float32Array(sieg.w * sieg.h * 2), cruda = new Uint16Array(datos.buffer.slice(datos.byteOffset + info.capas.siega[0], datos.byteOffset + info.capas.siega[0] + sieg.w * sieg.h * 2));
  cruda.forEach((v, i) => { siega[i * 2] = (v >> 1) / 32767; siega[i * 2 + 1] = v & 1; });
  tex.siega = k.textura(siega, { w: sieg.w, h: sieg.h, interno: gl.RG16F, formato: gl.RG, tipo: gl.FLOAT, mapas: false, punto: true });

  // ---------- mallas ----------
  const cosas = {}, PASO = 20;
  for (const c of info.cosas) {
    const [en, n] = c.puntos, [ei, ni, bi] = c.caras, v = new Uint8Array(datos.buffer, datos.byteOffset + en, n * PASO);
    const idx = bi === 2 ? new Uint16Array(datos.buffer.slice(datos.byteOffset + ei, datos.byteOffset + ei + ni * 2)) : new Uint32Array(datos.buffer.slice(datos.byteOffset + ei, datos.byteOffset + ei + ni * 4));
    const orden = c.id === "patio" ? porPieza(idx, (i) => v[i * PASO + 6]) : null;
    const m = k.malla([[v, [[0, 3, gl.SHORT, true, PASO, 0], [1, 2, gl.UNSIGNED_BYTE, false, PASO, 6], [2, 3, gl.BYTE, true, PASO, 8], [3, 2, gl.UNSIGNED_SHORT, true, PASO, 12], [4, 4, gl.UNSIGNED_BYTE, true, PASO, 16]]]], orden ? orden.idx : idx);
    cosas[c.id] = { ...c, m, suelto: info.sueltos.includes(c.id), poza: orden?.hasta };
  }
  /** Deja primero los triángulos de la piscina: son los únicos que se dibujan bajo el agua. */
  function porPieza(idx, pieza) {
    const a = [], b = [];
    for (let i = 0; i < idx.length; i += 3) (pieza(idx[i]) === 1 ? a : b).push(idx[i], idx[i + 1], idx[i + 2]);
    return { idx: new idx.constructor([...a, ...b].length ? concat(idx.constructor, a, b) : 0), hasta: a.length };
  }
  function concat(T, a, b) { const t = new T(a.length + b.length); t.set(a); t.set(b, a.length); return t; }

  const agua = k.malla([[new Float32Array(info.agua.flat()), [[0, 2]]]], new Uint16Array(triangular(info.agua)));
  // El costado de vidrio: el borde de la gota que no da a la ola.
  const cerca = (p) => Math.min(...info.ola.slice(0, -1).map((a, i) => { const b = info.ola[i + 1], d = [b[0] - a[0], b[1] - a[1]], t = entre(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)); return Math.hypot(a[0] + d[0] * t - p[0], a[1] + d[1] * t - p[1]); }));
  const borde = [];
  {
    const n = info.agua.length, area = info.agua.reduce((s, [x, y], i) => s + x * info.agua[(i + 1) % n][1] - info.agua[(i + 1) % n][0] * y, 0), pts = area > 0 ? info.agua : [...info.agua].reverse();
    const fuera = pts.map((p) => cerca(p) > 0.03), ini = fuera.findIndex((f, i) => f && !fuera[(i + n - 1) % n]);
    for (let j = -1; j <= n; j++) { const i = (ini + j + n) % n; borde.push(pts[i]); if (j >= 0 && !fuera[i]) break; }
  }
  const tira = (sep, techo) => {
    const v = [], idx = [];
    let va = 0;
    for (let i = 0; i < borde.length - 1; i++) {
      const [a, b] = [borde[i], borde[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], trozos = Math.max(1, Math.ceil(L / 1.2));
      const nA = i ? normal(borde[i - 1], a, b) : N, nB = i < borde.length - 2 ? normal(a, b, borde[i + 2]) : N;
      for (let s = 0; s < trozos; s++) {
        const o = v.length / 7;
        for (const t of [s / trozos, (s + 1) / trozos]) { const q = [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t)], m = [mezcla(nA[0], nB[0], t), mezcla(nA[1], nB[1], t)], l = Math.hypot(...m); for (const arriba of [0, 1]) v.push(q[0] + (m[0] / l) * sep, q[1] + (m[1] / l) * sep, techo ? 0.16 : fondoPiscina(info, q[1]) - 0.01, arriba, m[0] / l, m[1] / l, va + t * L); }
        idx.push(o, o + 2, o + 3, o, o + 3, o + 1);
      }
      va += L;
    }
    return k.malla([[new Float32Array(v), [[0, 4, gl.FLOAT, false, 28, 0], [1, 3, gl.FLOAT, false, 28, 16]]]], new Uint16Array(idx));
  };
  function normal(a, b, c) { const u = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }, x = u(a, b), y = u(b, c); if (x[0] * y[0] + x[1] * y[1] < 0.5) return y; const s = [x[0] + y[0], x[1] + y[1]], l = Math.hypot(...s); return [s[0] / l, s[1] / l]; }
  const costado = tira(0.02), vidrio = tira(0.13), vidrioDentro = tira(0.02);

  const verde = plantas(info, calidad), F = gl.FLOAT, H4 = HOJA * 4;
  const hojas = k.malla([[verde.hojas, [[0, 3, F, false, H4, 0, 1], [1, 3, F, false, H4, 12, 1], [2, 3, F, false, H4, 24, 1], [3, 2, F, false, H4, 36, 1], [4, 3, F, false, H4, 44, 1], [5, 2, F, false, H4, 56, 1], [6, 3, F, false, H4, 64, 1], [7, 2, F, false, H4, 76, 1]]]]);
  const nHojas = verde.hojas.length / HOJA;
  const troncos = k.malla([[new Float32Array(verde.forma.p), [[0, 3]]], [new Float32Array(verde.forma.n), [[1, 3]]], [new Float32Array(verde.forma.c), [[2, 4]]]], new Uint16Array(verde.forma.i));
  const matas = pasto(info.hoja, [0.15, 0.115, 0.083][calidad]), cesped = k.malla([[matas, [[0, 3, F, false, 0, 0, 1]]]]);
  const plano = k.malla([[new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), [[0, 2]]]]), vacio = k.malla([]);

  // ---------- lienzos ----------
  let ondas = fino ? [0, 1].map(() => k.lienzo(...ONDAS, { fino: true })) : null;
  if (ondas && !ondas[0].bien) ondas = null;
  for (const o of ondas || []) { k.sobre(o); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
  let hondo, espejo, W = 0, H = 0, escala = 1;
  const medir = () => {
    const r = lienzo.getBoundingClientRect(), d = Math.min(globalThis.devicePixelRatio || 1, tope) * escala, w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d));
    if (w === W && h === H) return;
    W = lienzo.width = w; H = lienzo.height = h;
    hondo?.soltar(); espejo?.soltar();
    const f = calidad > 1 ? 0.62 : 0.55;
    hondo = k.lienzo(Math.round(w * f), Math.round(h * f), { fino, fondo: true });
    espejo = calidad > 1 ? k.lienzo(Math.round(w * 0.4), Math.round(h * 0.4), { fondo: true }) : null;
  };

  // ---------- fijos ----------
  const fijos = {
    uCaja: info.caja, uEje: info.tonos.flatMap((t) => t[0]), uTono: info.tonos.flatMap((t) => t[1].flatMap(rgb)), uTope: [info.tope.dia, info.tope.dia, info.tope.dia],
    uCentro: [[0.9, -1.3], ...info.centros].flatMap((c) => [c[0], c[1], 0]).concat([0, 0, 0]).slice(0, 21), uLuzX: info.pasto.x, uLuzY: info.pasto.y, uCajaHoja: info.siega.caja, uAparece: 1,
  };
  const soles = [V.unidad([-0.6, 0.36, 0.72]), V.unidad([-0.9, 0.16, 0.235])];
  // Las calcomanías: el letrero de la entrada y los dos costados de la camioneta.
  const [lx, ly, lz, lr] = info.letrero, [vx, vy, vz, vg] = info.camioneta, q = vg * G, lado = (x, y, z) => [vx + Math.cos(q) * x - Math.sin(q) * y, vy + Math.sin(q) * x + Math.cos(q) * y, vz + z], u = 0.5, PEGADOS = [
    { uGrupo: 5, uBase: [lx, ly - 0.105, lz], uAncho: [lr * 0.55, 0, 0], uAlto: [0, 0, lr * 0.72] },
    ...[1, -1].map((s) => ({ uGrupo: 4, uBase: lado(-1.28, s * 0.885, 1.3), uAncho: [-Math.cos(q) * u * 0.7 * s, -Math.sin(q) * u * 0.7 * s, 0], uAlto: [0, 0, u * 0.92] })),
  ];
  const camino = info.siega.camino, piscina = info.agua;
  let E = { ...BASE }, listo = false, t0 = 0, cam = null, gota = null, sueltas = [], camaraFija = null;

  /** Las luces de la tarde se traen recién cuando hacen falta. */
  let pedidas = null;
  const traerTarde = () => (pedidas ??= Promise.all(["luz-tarde", "luz-luces"].map(carga.imagen)).then(([a, b]) => {
    tex.tarde = k.textura(a, { fino: 4 }); tex.luces = k.textura(b, { fino: 4 });
    fijos.uTope = [info.tope.dia, info.tope.tarde, info.tope.luces]; hayTarde = true;
  }).catch(() => { pedidas = null; }));
  let hayTarde = false;

  /** Lo mismo con el mapa: el relieve y sus dos programas. */
  let mapa = null, pedido = null;
  const MAPA = [430, 302, 34], PINES = [[0.2239, 0.3532], [0.7045, 0.2255], [0.4836, 0.7149]];
  const traerMapa = () => (pedido ??= carga.imagen("relieve").then((im) => {
    const l = document.createElement("canvas"); l.width = im.width; l.height = im.height;
    const c = l.getContext("2d", { willReadFrequently: true }); c.drawImage(im, 0, 0);
    const d = c.getImageData(0, 0, im.width / 3, im.height).data, w = im.width / 3, h = im.height, N = calidad > 1 ? [280, 196] : [168, 118], v = [], idx = [];
    for (let j = 0; j <= N[1]; j++) for (let i = 0; i <= N[0]; i++) v.push(i / N[0], j / N[1], 0);
    const en = (i, j) => j * (N[0] + 1) + i;
    for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) idx.push(en(i, j), en(i, j + 1), en(i + 1, j + 1), en(i, j), en(i + 1, j + 1), en(i + 1, j));
    const orilla = []; for (let i = 0; i < N[0]; i++) orilla.push([i, 0]); for (let j = 0; j < N[1]; j++) orilla.push([N[0], j]); for (let i = N[0]; i > 0; i--) orilla.push([i, N[1]]); for (let j = N[1]; j > 0; j--) orilla.push([0, j]);
    const o = v.length / 3; orilla.forEach(([i, j]) => v.push(i / N[0], j / N[1], 0.004, i / N[0], j / N[1], 1));
    orilla.forEach((_, k) => { const a = o + k * 2, b = o + ((k + 1) % orilla.length) * 2; idx.push(a, b, b + 1, a, b + 1, a + 1); });
    mapa = { tex: k.textura(im, { mapas: false }), malla: k.malla([[new Float32Array(v), [[0, 3]]]], new Uint32Array(idx)), P: k.programa(S.RELIEVE_V, S.RELIEVE_F), Q: k.programa(S.ALFOMBRA_V, S.ALFOMBRA_F),
      altura: (x, y) => { const a = entre(x) * (w - 1.001), b = entre(y) * (h - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, q = (m, n) => (d[(n * w + m) * 4] / 255) ** 2; return mezcla(mezcla(q(i, j), q(i + 1, j), u), mezcla(q(i, j + 1), q(i + 1, j + 1), u), v); } };
    im.close?.();
  }).catch(() => { pedido = null; }));
  /** Dónde queda la maqueta para que el patio caiga sobre el punto elegido. */
  const corre = (e) => [-(e.mx - 0.5) * MAPA[0], (e.my - 0.5) * MAPA[1], -(mapa ? mapa.altura(e.mx, e.my) : 0) * MAPA[2] - 2.6 - e.salto];

  function camara(e, t) {
    const a = e.lente * G, asp = W / H, tv = Math.tan(a / 2), dist = e.radio / Math.min(tv * e.mh, tv * asp * e.mw);
    const giro = (e.giro + (e.mueveX || 0) * e.vaiven) * G, alto = entre(e.alto + (e.mueveY || 0) * e.vaiven, -8, 89.9) * G;
    const s = suave(0, 1, e.mapa), c = corre(e), mira = [e.x + c[0] * s, e.y + c[1] * s, e.z + c[2] * s], dir = [Math.cos(alto) * Math.cos(giro), Math.cos(alto) * Math.sin(giro), Math.sin(alto)], ojo = V.suma(mira, dir, dist);
    const arriba = [-Math.cos(giro) * Math.sin(alto), -Math.sin(giro) * Math.sin(alto), Math.cos(alto)];
    const vista = M.mirar(ojo, mira, arriba), proy = M.lente(a, asp, Math.max(0.3, dist - 60 - 330 * s), dist + 90 + 520 * s, e.cx, e.cy), vp = M.por(proy, vista);
    return { ojo, mira, dist, vista, proy, vp, dir, giro };
  }

  /** Dónde va cada cosa en este momento. */
  function puesto(c, e, t) {
    const id = c.id, pie = c.pie;
    if (id === "patio") return M.nada();
    if (id === "cubierta" || id === "techo") {
      const s = suave(0, 1, e.techo); if (!s) return M.nada();
      return M.desde([-0.5, 1, 3], [0, (id === "techo" ? 1.6 : -0.6) * s, (id === "techo" ? 4.6 : 3.1) * s + 0.1 * Math.sin(t * 1.2) * s], [(id === "techo" ? -0.16 : 0.1) * s, 0, 0], 1);
    }
    if (id === "dentro") return e.techo > 0.004 ? M.nada() : null;
    if (id === "arena") return e.abre > 0.004 ? M.nada() : null;
    const n = brinca(suave(0.3 + (c.orden ?? 0) * 0.4, 0.62 + (c.orden ?? 0) * 0.38, e.alza));
    if (!c.suelto) {
      if (n < 0.01) return null;
      if (id === "llave") { const s = suave(0, 1, e.llave), g = t * 0.7; return M.desde([pie[0], pie[1], 0.1], [(-pie[0] + 0.2) * s, (-pie[1] - 1.5) * s, 8.2 * s + 0.12 * Math.sin(t * 1.4) * s], [Math.PI / 2 * s, 0, (g % (Math.PI * 2)) * s], n * mezcla(1, 0.62, s)); }
      return M.desde(pie, null, null, n);
    }
    const nv = e.nivel, v = (q) => brinca(entre(q));
    const mece = (x, y) => [0.05 * Math.sin(t * 1.1 + y), 0.05 * Math.cos(t * 0.9 + x), 0];
    switch (id) {
      case "flotador": { const q = Math.min(n, v(e.juguetes)); if (q < 0.01) return null; const [x, y] = bulto(t), [a, b] = mece(x, y); return M.puesto([x, y, nv + 0.05], [a, b, t * 0.05], q); }
      case "pelota": { const q = Math.min(n, v(e.juguetes)); if (q < 0.01) return null; const x = 1.7 + 0.8 * Math.sin(t * 0.13 + 1), y = 8.1 + 0.7 * Math.cos(t * 0.11), z = Math.max(nv + 0.27, fondoPiscina(info, y) + 0.44); return M.puesto([x, y, z], [0.5 * Math.sin(t * 0.3), 0.4 + t * 0.05, t * 0.09], q); }
      case "malla": { const q = v(e.malla); if (q < 0.01) return null; const x = -1.6 + 2.9 * Math.sin(t * 0.62), y = 7.5 + 0.9 * Math.sin(t * 1.24), mano = [-1.4, 2.2]; return M.puesto([x, y, nv - 0.01 + (1 - q) * 3], [0, 0, Math.atan2(mano[1] - y, mano[0] - x) + Math.PI / 2], q); }
      case "robot": { const q = v(e.robot); if (q < 0.01) return null; const f = (s) => [-1.3 + 3.6 * Math.sin(s * 0.23), 9.2 + 1.7 * Math.sin(s * 0.46 + 0.6)], [x, y] = f(t), [x2, y2] = f(t + 0.05), z = fondoPiscina(info, y); return M.puesto([x, y, z + 0.02], [-Math.atan((fondoPiscina(info, y + 0.1) - z) / 0.1) * -1, 0, Math.atan2(y2 - y, x2 - x)], q * 1.9); }
      case "rodillo": { const q = v(e.rodillo) * (1 - suave(0.965, 0.995, e.pintura)); if (q < 0.01) return null; const y = entre(mezcla(17.2, 1.2, e.pintura), 3.4, 13.6), an = Math.max(0.4, (14.6 - y) * 0.42), x = entre(-1.7 - (13 - y) * 0.12 + an * Math.sin(t * 2.1), -7.5, 4.5); return M.puesto([x, y, fondoPiscina(info, y) + 0.13], [-0.75, 0, 0.2 * Math.cos(t * 2.1)], q * 4.2); }
      case "medidor": { const q = v(e.medidor); if (q < 0.01) return null; return M.por(M.puesto([-2.2, 7.6, nv + 1.0 + 0.12 * Math.sin(t * 1.3)], [0, 0, cam.giro + Math.PI / 2 + 0.28 * Math.sin(t * 0.5)], q * 2.15), M.puesto([0, 0, -0.2])); }
      case "cortadora": { const q = v(e.cortadora); if (q < 0.01) return null; const s = entre(e.corte, 0, 0.9999) * (camino.length - 2), i = Math.floor(s), a = camino[i], b = camino[i + 1], d = camino[Math.min(i + 3, camino.length - 1)], j = Math.max(i - 2, 0); return M.puesto([mezcla(a[0], b[0], s - i), mezcla(a[1], b[1], s - i), 0.12], [0.02 * Math.sin(t * 31), 0, Math.atan2(d[1] - camino[j][1], d[0] - camino[j][0])], q * 1.25); }
      case "tijera-a": case "tijera-b": { const q = v(e.tijera); if (q < 0.01) return null; const s = id === "tijera-a" ? 1 : -1, p = info.plantas[5], an = -2.3 + 1.1 * Math.sin(t * 0.55), ab = (0.24 + 0.24 * Math.sin(t * 7)) * s, z = 1.15 + 0.35 * Math.sin(t * 0.8); return M.por(M.puesto([p.x + Math.cos(an) * 1.9, p.y + Math.sin(an) * 1.9, z], [0.25, 0, an + Math.PI / 2], q * 2.1), M.puesto([0, 0, 0], [0, 0, -ab])); }
      case "signo-escribe": return signo(e.signo1, e, t); case "signo-evalua": return signo(e.signo2, e, t); case "signo-cotiza": return signo(e.signo3, e, t); case "signo-mantiene": return signo(e.signo4, e, t);
    }
    return null;
  }
  const signo = (q, e, t) => { q = brinca(entre(q)); return q < 0.01 ? null : M.puesto([e.sx, e.sy, e.sz + 0.16 * Math.sin(t * 1.3) - (1 - q) * 3], [0, 0, cam.giro + Math.PI / 2 + 0.34 * Math.sin(t * 0.7) + (1 - q) * 3], q * 1.12); };
  const bulto = (t) => [-3.6 + 0.9 * Math.sin(t * 0.09), 8.3 + 0.6 * Math.cos(t * 0.12)];
  /** Llega pasándose un poquito y se acomoda. */
  const brinca = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.cos(x * Math.PI * 1.35) * Math.exp(-4.2 * x) * (1 - x));
  info.cosas.forEach((c, i) => { if (cosas[c.id]) cosas[c.id].orden = ((i * 7) % 11) / 11; });

  function cosasCon(prog, e, t, comunes, filtro, zoom = 1) {
    k.usar(prog, comunes, fijos, { uLuzDia: tex.dia, uLuzTarde: tex.tarde, uLuzLuces: tex.luces, uCaustica: tex.caustica });
    for (const c of Object.values(cosas)) {
      if (!filtro(c)) continue;
      const m = puesto(c, e, t);
      if (!m) continue;
      const corta = c.id === "filtro" ? [cam.dir[0] / Math.hypot(cam.dir[0], cam.dir[1]), cam.dir[1] / Math.hypot(cam.dir[0], cam.dir[1]), -0.02, suave(0, 1, e.abre)] : [0, 0, 0, c.id === "arena" ? -1 : 0];
      const vuela = c.id === "llave" && e.llave > 0.004 && c.suelto !== true;
      if (vuela) { k.usar(prog, { uModelo: M.nada(), uCorte: corta, uLibre: 0 }); k.dibujar(c.m); } // La del piso se queda: la que trabaja es una copia.
      k.usar(prog, { uModelo: m, uCorte: corta, uLibre: vuela ? 1 : 0 });
      k.dibujar(c.m, prog === P.hondo && c.id === "patio" ? c.poza : c.m.n);
    }
  }

  function dibujarOndas(dt) {
    if (!ondas) return;
    k.con("DEPTH_TEST", false); k.con("BLEND", false);
    for (let i = 0, n = entre(Math.round(dt * 60), 1, 3); i < n; i++) {
      const g = sueltas.shift() || [0, 0, 1, 0];
      k.sobre(ondas[1]);
      k.usar(P.onda, { uS: ondas[0], uMasc: tex.masc, uPx: [1 / ONDAS[0], 1 / ONDAS[1]], uGota: g });
      k.dibujar(vacio, 3);
      ondas.reverse();
    }
  }

  let antes = 0;
  /** Dibuja un cuadro. `t` en segundos. */
  function cuadro(e, t) {
    medir();
    const dt = entre(t - antes, 0, 0.1); antes = t;
    E = e; cam = camaraFija || camara(e, t);
    if (e.tarde > 0.001 || e.luces > 0.001) traerTarde();
    const tarde = hayTarde ? e.tarde : e.tarde * 0.5, sol = V.unidad([0, 1, 2].map((i) => mezcla(soles[0][i], soles[1][i], e.tarde)));
    const creceP = (i) => { const q = i ? brinca(entre(e["p" + i])) : e.p0, lado = [[0, 0], [0, 10], [-12, -4], [12, 2], [9, -12], [0, 0]][i]; return [lado[0] * (1 - q), lado[1] * (1 - q), i === 5 ? (1 - q) * 10 : 0, Math.max(q, 0.0001)]; };
    const piezas = [0, 1, 2, 3, 4, 5].flatMap(creceP).concat([0, 0, 0, 1]);
    const ref = cam.dist, comunes = {
      uOjo: cam.ojo, uSol: sol, uTarde: tarde, uLuces: e.luces, uT: t, uNivel: e.nivel, uAlza: e.alza, uLogo: e.logo, uPieza: piezas, uVP: cam.vp, uRef: ref, uPoza: [e.pintura, e.mugre, e.alga, e.brillo],
      uBulto: [...bulto(t), 0.72, entre(e.juguetes) * (e.alza > 0.9 ? 1 : 0)], uPantalla: [W, H], uHayOnda: ondas ? 1 : 0, uHayEspejo: 0, uTapa: 0, uMapa: [...MAPA, e.mapa], uCorre: corre(e), uTinta: [e.sr, e.sg, e.sb, e.sa], uVelo: [(e.vi * 0.5 + 0.5) * W, (e.vd * 0.5 + 0.5) * W, (e.vt * 0.5 + 0.5) * H, W * 0.055],
    };
    if (e.nivel > -2.2 && e.alza > 0.5) dibujarOndas(dt);

    const conAgua = e.p1 > 0.01 && e.patio > 0.01;
    if (conAgua) { // Lo que se ve a través del agua.
      k.sobre(hondo); k.con("DEPTH_TEST", true); k.con("BLEND", false); gl.depthMask(true);
      gl.clearColor(e.tr ** 2.2, e.tg ** 2.2, e.tb ** 2.2, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      cosasCon(P.hondo, e, t, comunes, (c) => c.id === "patio" || c.id === "baranda" || ["flotador", "pelota", "robot", "rodillo", "malla"].includes(c.id));
    }
    const refleja = espejo && conAgua && e.logo < 0.5 && e.nivel > -1.5 && e.alga < 0.9 && Math.abs(e.alto) < 62;
    if (refleja) { // El patio dado vuelta, para el reflejo.
      const z = e.nivel, r = M.nada(); r[10] = -1; r[14] = 2 * z;
      const c2 = { ...comunes, uVP: M.por(cam.vp, r), uOjo: [cam.ojo[0], cam.ojo[1], 2 * z - cam.ojo[2]], uVelo: [-1e5, 1e5, 1e5, 1] };
      k.sobre(espejo); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      cosasCon(P.espejo, e, t, c2, (c) => ["patio", "techo", "cubierta", "mesa", "reposera-0", "reposera-1", "letrero", "filtro"].includes(c.id) || (c.suelto && c.id !== "robot"));
      lasHojas(e, c2);
      comunes.uHayEspejo = 1;
    }

    k.sobre(null, W, H); gl.colorMask(true, true, true, true); gl.depthMask(true);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    k.con("DEPTH_TEST", false); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (e.mapa > 0.002) {
      traerMapa();
      if (mapa) {
        k.con("BLEND", true); k.usar(mapa.Q, comunes); k.dibujar(plano, 6);
        k.con("BLEND", false); k.con("DEPTH_TEST", true); gl.depthMask(true);
        k.usar(mapa.P, comunes, { uAlturas: mapa.tex, uPines: PINES.flatMap(([x, y], i) => [(x - 0.5) * MAPA[0], (0.5 - y) * MAPA[1], 19, entre(1 - Math.hypot(x - e.mx, y - e.my) * 20)]), uColor: [...lin3("#0e5bff"), ...lin3("#12a15a"), ...lin3("#ff7a2f")], uPie: [0.9, -1.3, 20 + e.salto * 0.25, 0.5 * entre(1 - e.salto / 120) * e.patio] });
        k.dibujar(mapa.malla);
        k.con("DEPTH_TEST", false); gl.depthMask(false);
      }
    }
    if (e.patio > 0.01) {
      k.con("BLEND", true); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (e.p0 > 0.02 && e.mapa < 0.98) { k.usar(P.sombra, comunes, fijos, { uMasc: tex.sombra, uTinta: [e.sr, e.sg, e.sb, e.sa * (1 - e.mapa)] }); k.dibujar(plano, 6); }
      k.con("BLEND", false); k.con("DEPTH_TEST", true); gl.depthMask(true);
      cosasCon(P.cosa, e, t, comunes, () => true);
      lasHojas(e, comunes);
      if (e.p2 > 0.02) {
        const por = calidad > 1 ? 9 : 6;
        k.usar(P.pasto, comunes, fijos, { uLuzDia: tex.dia, uLuzTarde: tex.tarde, uLuzLuces: tex.luces, uSiega: tex.siega, uVerde: [e.largo, e.corte * 1.02 - 0.005, por, [0.05, 0.04, 0.03][calidad]] });
        k.dibujar(cesped, por, matas.length / 3);
      }
      if (conAgua) {
        const suya = { uHondo: hondo, uEspejo: espejo || hondo, uOnda: ondas ? ondas[0] : tex.masc, uMasc: tex.masc };
        k.usar(P.costado, comunes, fijos, suya); k.dibujar(costado);
        k.usar(P.agua, comunes, fijos, suya); k.dibujar(agua);
        k.con("BLEND", true); gl.depthMask(false);
        k.usar(P.vidrio, comunes, fijos, { uTapa: 0.2 }); k.dibujar(vidrioDentro); k.dibujar(vidrio);
        gl.depthMask(true); k.con("BLEND", false);
      }
      if (e.alza > 0.5 && e.logo < 0.5) {
        k.con("BLEND", true); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4);
        for (const q of PEGADOS) if (e["p" + q.uGrupo] > 0.9) { k.usar(P.pega, comunes, fijos, q, { uLamina: tex.logo }); k.dibujar(plano, 6); }
        gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); k.con("BLEND", false);
      }
      if (e.riego > 0.01 || e.arena > 0.01) {
        k.con("BLEND", true); gl.depthMask(false);
        const gotas = { uDesde: info.aspersores.flatMap(([x, y]) => [x, y, 0.3]) };
        if (e.riego > 0.01) { k.usar(P.gota, comunes, fijos, gotas, { uChorro: [e.riego, 0, cam.proy[0], cam.proy[5]] }); k.dibujar(vacio, 6, calidad > 0 ? 660 : 330); }
        if (e.arena > 0.01) { k.usar(P.gota, comunes, fijos, gotas, { uChorro: [e.arena, 1, cam.proy[0], cam.proy[5]] }); k.dibujar(vacio, 6, 120); }
        gl.depthMask(true); k.con("BLEND", false);
      }
    }
    listo = true;
  }
  function lasHojas(e, comunes) {
    if (e.p2 < 0.02 || e.alza < 0.2) return;
    const c = suave(0.35, 1, e.alza);
    k.usar(P.forma, comunes, fijos, { uModelo: M.nada(), uCreceForma: c, uSuelta: 0, uPule: 0.25 }); k.dibujar(troncos);
    k.usar(P.hoja, comunes, fijos, { uCrece: [c, e.flores * c, e.poda, e.hojas] }); k.dibujar(hojas, 6, nHojas);
  }

  const enMapa = (x, y, sube) => { const c = corre(E), q = M.punto(cam.vp, [(x - 0.5) * MAPA[0] + c[0], (0.5 - y) * MAPA[1] + c[1], mapa.altura(x, y) * MAPA[2] + c[2] + sube]); return [(q[0] / q[3]) * 0.5 + 0.5, 0.5 - (q[1] / q[3]) * 0.5, q[3]]; };
  const dentroAgua = (x, y) => { let d = false; for (let i = 0, j = piscina.length - 1; i < piscina.length; j = i++) { const [a, b] = piscina[i], [c, f] = piscina[j]; if (b > y !== f > y && x < ((c - a) * (y - b)) / (f - b) + a) d = !d; } return d; };
  return {
    cuadro, gl, info, E: () => E, cam: () => cam, traerTarde, traerMapa,
    /** Los tres pueblos en la pantalla. */
    pueblos: () => (mapa ? PINES.map(([x, y]) => enMapa(x, y, 4)) : null), enMapa, tam: () => [W, H], listo: () => listo,
    escala(x) { escala = x; },
    /** Un toque en la pantalla (de -1 a 1): si cae en el agua, hace ondas. */
    tocar(x, y, fuerza = 0.1, radio = 0.55) {
      if (!cam || !ondas || E.alza < 0.9) return false;
      const inv = M.inversa(cam.vp), q = M.punto(inv, [x, y, 0.5]), p = q.slice(0, 3).map((v) => v / q[3]), d = V.resta(p, cam.ojo), s = (E.nivel - cam.ojo[2]) / d[2];
      if (!(s > 0)) return false;
      const a = cam.ojo[0] + d[0] * s, b = cam.ojo[1] + d[1] * s;
      if (!dentroAgua(a, b)) return false;
      if (sueltas.length < 12) sueltas.push([(a - CAJA[0]) / CAJA[2], (b - CAJA[1]) / CAJA[3], radio, -fuerza]);
      return true;
    },
    gotear(x, y, fuerza = 0.05, radio = 0.4) { if (sueltas.length < 12) sueltas.push([(x - CAJA[0]) / CAJA[2], (y - CAJA[1]) / CAJA[3], radio, -fuerza]); },
    /** De metros a pantalla (0 a 1, con y hacia abajo); z < 0 si queda detrás. */
    proyectar(p) { const q = M.punto(cam.vp, p); return [q[0] / q[3] * 0.5 + 0.5, 0.5 - (q[1] / q[3]) * 0.5, q[3]]; },
    fijarCamara(c) { camaraFija = c; },
  };
}
