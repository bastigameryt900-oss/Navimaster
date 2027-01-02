// Todo lo verde del patio se arma aquí, hoja por hoja, con un azar que siempre da lo mismo.
import { V, azar, entre, mezcla } from "./gl.js";

const TAU = Math.PI * 2, SOL = V.unidad([-0.6, 0.36, 0.72]);
const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const tinta = (a, b, t) => a.map((x, i) => mezcla(x, b[i], t));
const esfera = (r) => { const z = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - z * z); return [Math.cos(a) * s, Math.sin(a) * s, z]; };
export const HOJA = 21; // números por hoja

/** Devuelve las hojas (para dibujarlas todas de una vez) y los troncos, limones y brotes como una sola malla. */
export function plantas(info, calidad) {
  const r = azar(7), hojas = [], forma = { p: [], n: [], c: [], i: [] };
  const hoja = (p, dir, n, largo, ancho, c, sol, ao, { desp = [0, 0, 0], clase = 0, nace = r() } = {}) => hojas.push(...p, ...dir, ...n, largo, ancho, ...c, sol, ao, ...desp, clase, nace);

  function palo(pts, radios, color, lados = 9) {
    const base = forma.p.length / 3;
    pts.forEach((p, i) => {
      const d = V.unidad(V.resta(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])), x = V.unidad(V.cruz(d, [0.3, 1, 0.1])), y = V.cruz(d, x);
      for (let k = 0; k < lados; k++) {
        const a = (TAU * k) / lados, n = [0, 1, 2].map((j) => x[j] * Math.cos(a) + y[j] * Math.sin(a));
        forma.p.push(...V.suma(p, n, radios[i])); forma.n.push(...n); forma.c.push(...color(i / (pts.length - 1)));
      }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < lados; k++) { const a = base + i * lados + k, b = base + i * lados + ((k + 1) % lados); forma.i.push(a, b, b + lados, a, b + lados, a + lados); }
  }
  function bola(c, radio, color, achata = 1) {
    const base = forma.p.length / 3, M = 7, N = 10;
    for (let i = 0; i <= M; i++) for (let k = 0; k < N; k++) {
      const t = (Math.PI * i) / M, a = (TAU * k) / N, n = [Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)];
      forma.p.push(c[0] + n[0] * radio, c[1] + n[1] * radio, c[2] + n[2] * radio * achata); forma.n.push(...n); forma.c.push(...color, 0.75 + 0.25 * n[2]);
    }
    for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) { const a = base + i * N + k, b = base + i * N + ((k + 1) % N); forma.i.push(a, a + N, b + N, a, b + N, b); }
  }
  // En la malla el color va como se ve; en las hojas, ya en luz lineal.
  const corteza = (a, b) => (t) => [...tinta(a.map((x) => x ** (1 / 2.2)), b.map((x) => x ** (1 / 2.2)), t), 0.55 + 0.45 * t];

  function copa(c, R, achata, n, tonos, { largo, ancho, cuelga = 0.25, desp = 0, nace } = {}) {
    for (let k = 0; k < n; k++) {
      const d = esfera(r), f = 0.55 + 0.45 * Math.cbrt(r()), p = [c[0] + d[0] * R * f, c[1] + d[1] * R * f, c[2] + d[2] * R * f * achata];
      if (p[2] < 0.1) continue;
      const rel = V.resta(p, c), b = V.punto(rel, SOL), dentro = Math.sqrt(Math.max(b * b - V.punto(rel, rel) + R * R, 0)) - b; // Cuánta copa hay entre la hoja y el sol.
      const sol = Math.exp((-dentro * 1.35) / Math.max(R, 0.5)), ao = entre(mezcla(0.3, 1, (f - 0.55) / 0.45) * (0.72 + 0.28 * d[2]), 0.2, 1);
      const dir = V.unidad([d[0] + (r() - 0.5) * 1.3, d[1] + (r() - 0.5) * 1.3, d[2] - cuelga + (r() - 0.5) * 0.9]), nn = V.unidad([d[0] + (r() - 0.5) * 0.8, d[1] + (r() - 0.5) * 0.8, d[2] + 0.45 + (r() - 0.5) * 0.5]);
      const u = r(), tono = tinta(tonos[0], tonos[1], u * u * (0.5 + 0.5 * f)), e = 0.75 + 0.5 * r();
      const sale = desp ? Math.max(0, Math.sin(d[0] * 7.1 + 1.3) * Math.sin(d[1] * 6.3) + Math.sin(d[2] * 8 + d[0] * 3)) * desp * (0.3 + r()) : 0;
      hoja(p, dir, nn, largo * e, ancho * e, tono, sol, ao, { desp: [d[0] * sale, d[1] * sale, Math.abs(d[2]) * sale], nace: nace ?? r() });
    }
  }

  const q = calidad >= 2 ? 1 : calidad === 1 ? 0.62 : 0.4, grande = calidad >= 2 ? 1 : 1.28;
  const VERDE = [rgb("#2c6b1f"), rgb("#7fbf3a")], OSCURO = [rgb("#1c4f22"), rgb("#4f9a38")], LIMA = [rgb("#3f8a22"), rgb("#a6e34f")];
  for (const p of info.plantas) {
    const { x, y, alto: h, r: R } = p;
    if (p.que === "palma") {
      const cae = (t) => [x + 0.35 * t * t, y - 0.25 * t * t, h * t];
      palo(Array.from({ length: 14 }, (_, i) => cae(i / 13)), Array.from({ length: 14 }, (_, i) => mezcla(0.27, 0.15, i / 13) * (i % 2 ? 1 : 1.13)), corteza(rgb("#7a5a3c"), rgb("#b08a5f")), 10);
      const c = cae(1), N = calidad >= 2 ? 24 : 17, K = calidad >= 2 ? 20 : 13;
      for (let k = 0; k < N; k++) {
        const a = k * 2.39996 + r() * 0.2, sube = mezcla(1.15, -0.5, k / N) + r() * 0.15, L = R * (0.92 + 0.22 * r());
        let q0 = [...c], d = V.unidad([Math.cos(a), Math.sin(a), sube]);
        for (let i = 1; i <= K; i++) {
          const t = i / K;
          d = V.unidad([d[0], d[1], d[2] - 0.155 * (20 / K)]);
          q0 = V.suma(q0, d, L / K * 1.12);
          const lado = V.unidad(V.cruz(d, [0, 0, 1])), sol = k < N * 0.55 ? mezcla(0.75, 1, r()) : mezcla(0.15, 0.6, r()), ao = mezcla(0.55, 1, 1 - k / N);
          const largo = 0.66 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.86)) ** 0.7 * (calidad >= 2 ? 1 : 1.1), tono = tinta(VERDE[0], VERDE[1], 0.25 + 0.5 * r() * t);
          for (const s of [-1, 1]) hoja(q0, V.unidad([lado[0] * s + d[0] * 0.75, lado[1] * s + d[1] * 0.75, lado[2] * s + d[2] * 0.75 - 0.28]), V.unidad([d[0] * 0.2, d[1] * 0.2, 1]), largo, 0.042 * (calidad >= 2 ? 1 : 1.5), tono, sol, ao, { nace: 0.35 + 0.5 * t });
          if (i < K) hoja(q0, d, [lado[0], lado[1], 0.6], (L / K) * 1.3, 0.03, tinta(rgb("#8f9a3e"), VERDE[1], 0.5), sol, ao, { nace: 0.35 + 0.5 * t });
        }
      }
      for (let k = 0; k < 7; k++) bola([c[0] + Math.cos(k * 2.4) * 0.22, c[1] + Math.sin(k * 2.4) * 0.22, c[2] - 0.2 - 0.1 * (k % 3)], 0.11, [0.72, 0.44, 0.16]);
    } else if (p.que === "cipres") {
      for (let k = 0, n = 620 * q; k < n; k++) {
        const z = r() ** 0.85, a = r() * TAU, f = 0.6 + 0.4 * Math.sqrt(r()), rr = R * (1 - z) ** 0.62 * Math.min(1, 0.55 + z * 3) * f, d = [Math.cos(a), Math.sin(a), 0];
        hoja([x + d[0] * rr, y + d[1] * rr, 0.2 + z * h], V.unidad([d[0] * 0.45, d[1] * 0.45, 1]), V.unidad([d[0], d[1], 0.3]), 0.26 * grande, 0.07 * grande, tinta(OSCURO[0], OSCURO[1], r() * 0.8), entre(0.5 + 0.6 * V.punto(d, SOL), 0.08, 1) * f, mezcla(0.5, 1, f) * (0.6 + 0.4 * z), { nace: z * 0.8 });
      }
    } else if (p.que === "arbusto") {
      bola([x, y, h + R * 0.6], R * 0.84, [0.13, 0.33, 0.09], 0.84);
      copa([x, y, h + R * 0.62], R, 0.86, Math.round(1150 * R * R * q + 120), LIMA, { largo: 0.135 * grande, ancho: 0.05 * grande, cuelga: 0, desp: 0.62 });
    } else {
      const ramas = p.que === "palto" ? 5 : 4, c = [x, y, h];
      palo([[x, y, 0], [x + 0.05, y + 0.03, h * 0.3], [x, y, h * 0.62]], [0.19, 0.14, 0.12].map((v) => v * (R / 2 + 0.15)), corteza(rgb("#5f4630"), rgb("#8d6a48")));
      for (let k = 0; k < ramas; k++) { const a = (k / ramas) * TAU + 0.4; palo([[x, y, h * 0.55], [x + Math.cos(a) * R * 0.3, y + Math.sin(a) * R * 0.3, h * 0.82], [x + Math.cos(a) * R * 0.62, y + Math.sin(a) * R * 0.62, h + R * 0.15]], [0.1, 0.07, 0.035].map((v) => v * (R / 2 + 0.2)), corteza(rgb("#7a5a3e"), rgb("#8d6a48")), 6); }
      bola([x, y, h + R * 0.02], R * 0.76, p.que === "palto" ? [0.09, 0.24, 0.1] : [0.13, 0.32, 0.1], 0.8);
      copa(c, R, 0.86, Math.round((p.que === "palto" ? 430 : 560) * R * R * q), p.que === "palto" ? OSCURO : VERDE, { largo: (p.que === "palto" ? 0.33 : 0.23) * grande, ancho: (p.que === "palto" ? 0.095 : 0.07) * grande });
      if (p.que === "limon") for (let k = 0; k < 13; k++) { const d = esfera(r), z = d[2] * 0.6 - 0.12; bola([x + d[0] * R * 0.97, y + d[1] * R * 0.97, h + z * R], 0.105, [1, 0.8, 0.12], 1.18); }
    }
  }
  // Los maceteros: matas con flores. El último queda adentro, junto al ventanal.
  for (const [i, [x, y, R, h]] of [...info.maceteros, [2.95, 0.55, 0.24, 0.5]].entries()) {
    const color = [rgb("#ff5d7d"), rgb("#7b5cff"), rgb("#ffc83d"), rgb("#a6e34f")][i];
    for (let k = 0; k < 46 * q + 8; k++) {
      const a = r() * TAU, e = r() ** 0.6, d = V.unidad([Math.cos(a) * e, Math.sin(a) * e, 1.05 - e * 0.5]), L = (i === 3 ? 0.62 : 0.36) * (0.7 + 0.5 * r());
      hoja([x + Math.cos(a) * R * 0.4 * e, y + Math.sin(a) * R * 0.4 * e, h - 0.07], d, V.unidad([-d[0], -d[1], 1.2]), L, 0.05 * grande, tinta(VERDE[0], VERDE[1], r()), entre(0.45 + 0.6 * V.punto(d, SOL), 0.15, 1), 0.85, { nace: 0.6 + 0.3 * r() });
      if (i < 3 && k % 3 === 0) flor([x + Math.cos(a) * R * 0.4 * e + d[0] * L, y + Math.sin(a) * R * 0.4 * e + d[1] * L, h - 0.07 + d[2] * L], 0.085, color, 0, 0.9);
    }
  }
  function flor(c, R, color, clase, nace) {
    const giro = r() * TAU, sol = 0.55 + 0.45 * r();
    for (let k = 0; k < 5; k++) { const a = giro + (TAU * k) / 5; hoja(c, V.unidad([Math.cos(a), Math.sin(a), 0.38]), [0, 0, 1], R, R * 0.44, tinta(color, [1, 1, 1], 0.12 * r()), sol, 1, { clase, nace }); }
    hoja([c[0] - R * 0.16, c[1], c[2] + 0.03], [1, 0, 0.05], [0, 0, 1], R * 0.34, R * 0.17, rgb("#ffc83d"), sol, 1, { clase, nace });
  }
  // El jardín que se diseña: flores en la hojita blanca del logo, por corridas de color.
  const COLORES = ["#ff5d7d", "#ffc83d", "#7b5cff", "#ffffff", "#ff7a2f"].map(rgb), eje = [[-9.0, -5.9], [-4.35, -10.9]];
  const interior = interiorHoja(info.hoja);
  for (let k = 0, n = 0; k < 900 && n < (calidad >= 2 ? 150 : 95); k++) {
    const x = mezcla(-9.5, -3.6, r()), y = mezcla(-11.4, -4.9, r());
    if (!interior(x, y, 0.3)) continue;
    const u = V.unidad([eje[1][0] - eje[0][0], eje[1][1] - eje[0][1], 0]), t = ((x - eje[0][0]) * u[0] + (y - eje[0][1]) * u[1]) / 6.84, d = (x - eje[0][0]) * u[1] - (y - eje[0][1]) * u[0];
    const color = COLORES[((Math.floor((d + 8) / 0.62) % 5) + 5) % 5], nace = entre(t * 0.85 + r() * 0.12), z = 0.16 + 0.2 * r();
    flor([x, y, z], 0.17 * (calidad >= 2 ? 1 : 1.15), color, 1, nace);
    for (let j = 0; j < 4; j++) { const a = r() * TAU; hoja([x, y, 0.01], V.unidad([Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.9]), [0, 0, 1], 0.26, 0.05, tinta(VERDE[0], VERDE[1], r()), 0.7, 0.9, { clase: 1, nace: nace * 0.9 }); }
    n++;
  }
  // Las hojas que caen al agua, para que el sacahojas tenga trabajo.
  const OTONO = ["#c8821e", "#9a5a1c", "#d9a62b", "#6f8f2a"].map(rgb);
  for (let k = 0; k < 34; k++) hoja([mezcla(-6.4, 2.6, r()), mezcla(5.4, 9.6, r()), 0], [1, 0, 0], [0, 0, 1], 0.24, 0.085, OTONO[k % 4], 0.95, 1, { clase: 2, nace: k / 34 });
  return { hojas: new Float32Array(hojas), forma };
}

/** ¿El punto está en la hojita blanca de adentro? Es decir, rodeado por el pasto, pero no en el pasto. */
export function interiorHoja(hoja) {
  const pasto = enPoligono(hoja);
  return (x, y, m = 0) => {
    const libre = [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].every(([a, b]) => !pasto(x + a, y + b));
    if (!libre) return false;
    let lados = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let s = 0.2; s < 6; s += 0.2) if (pasto(x + dx * s, y + dy * s)) { lados++; break; }
    return lados === 4;
  };
}

export function enPoligono(pts) {
  return (x, y) => {
    let d = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d; }
    return d;
  };
}

/** Las matas de pasto: una cada `paso` metros, corridas al azar, sin salirse del jardín. */
export function pasto(hoja, paso) {
  const r = azar(21), dentro = enPoligono(hoja), sal = [], xs = hoja.map((p) => p[0]), ys = hoja.map((p) => p[1]);
  for (let y = Math.min(...ys); y < Math.max(...ys); y += paso) for (let x = Math.min(...xs); x < Math.max(...xs); x += paso) {
    const a = x + (r() - 0.5) * paso * 1.5, b = y + (r() - 0.5) * paso * 1.5;
    if (dentro(a, b)) sal.push(a, b, r());
  }
  return new Float32Array(sal);
}

/** El polígono en triángulos (recorte de orejas): alcanza de sobra para la superficie del agua. */
export function triangular(pts) {
  const area = pts.reduce((s, [x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; return s + x * b - a * y; }, 0), idx = pts.map((_, i) => i), sal = [];
  if (area < 0) idx.reverse();
  const giro = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let vueltas = 0;
  while (idx.length > 3 && vueltas++ < 20000) {
    let hubo = false;
    for (let i = 0; i < idx.length; i++) {
      const A = idx[(i + idx.length - 1) % idx.length], B = idx[i], C = idx[(i + 1) % idx.length], a = pts[A], b = pts[B], c = pts[C];
      if (giro(a, b, c) <= 1e-9) continue;
      if (idx.some((k) => k !== A && k !== B && k !== C && giro(a, b, pts[k]) >= 0 && giro(b, c, pts[k]) >= 0 && giro(c, a, pts[k]) >= 0)) continue;
      sal.push(A, B, C); idx.splice(i, 1); hubo = true; break;
    }
    if (!hubo) idx.splice(0, 1);
  }
  if (idx.length === 3) sal.push(...idx);
  return sal;
}
