// La línea de kétchup que sale de la foto y corre por el mesón, por debajo de los platos.
// Se pinta de a poco en lienzos chicos, uno por tramo: grosor irregular, borde oscuro y brillos, como en la foto.
import { $, $$, entre, calma, conCuadros, pide } from "./util.js";

const PASO = 1.8;
const ondas = (s, a) => Math.sin(s * .029 + a) * .5 + Math.sin(s * .071 + a * 2.3) * .3 + Math.sin(s * .173 + a * 5.1) * .2;
// color, radio, corrido en x, corrido en y (todo en anchos de la línea) y dónde aparece
const CAPAS = [
  ["#560A0D", .50, 0, 0],
  ["#731014", .475, -.012, -.016],
  ["#8A1519", .44, -.030, -.040],
  ["#991A1E", .38, -.055, -.070],
  ["#A61E22", .31, -.080, -.100],
  ["#B22B2E", .235, -.105, -.135],
  ["#C04446", .16, -.135, -.170, (s) => ondas(s, 1.3) + .55],
  ["#D26C6A", .095, -.160, -.200, (s) => ondas(s, 4.1) + .2],
  ["#EFB5AE", .050, -.180, -.222, (s) => ondas(s, 4.1) - .12],
  ["#FFF3EE", .027, -.187, -.232, (s) => ondas(s, 4.1) - .3],
];

export function iniciaSalsa() {
  const mesa = $("[data-mesa]"), capa = $("[data-salsa]"), foto = $("[data-m-foto]"), menu = $("[data-menu]");
  if (!mesa || !capa) return;
  const sombra = capa.firstElementChild, cuerpo = capa.lastElementChild;
  let marcas = [], tramos = [], X = [], Y = [], G = [], hechos = 0, actual = 0, largoTotal = 0, medida = "";

  /** Puntos por donde pasa, con su dirección. s = a qué altura de la página tiene que ir llegando. */
  function ruta() {
    const b = mesa.getBoundingClientRect(), caja = (e) => { const r = e.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height, r: r.right - b.left, a: r.bottom - b.top }; };
    const f = caja(foto), m = caja(menu), ancho = Math.max(14, f.w * .053), p = [];
    const pon = (x, y, dx, dy, s = y) => p.push({ x, y, dx, dy, s });
    const platos = (sel) => $$(sel, menu).map((e) => { const o = caja(e); return { ...o, cx: o.x + o.w / 2, cy: o.y + o.h / 2 }; });
    pon(f.x + 4, f.y + f.h * .691, -1, -.24);
    if (matchMedia("(min-width: 900px)").matches) {
      const t = caja($("[data-m-texto]")), alto = f.w * .10, y = Math.max(f.y + f.h * .74, t.a + alto + 36), x0 = f.x - 46, x1 = Math.max(m.x + 30, 50), n = Math.max(4, Math.round((x0 - x1) / 92));
      for (let i = 0; i < n; i++) pon(x0 - (x0 - x1) * (i + .5) / n, y + (i % 2 ? alto : -alto) * (1 - .12 * (i % 3)), -1, i % 2 ? .1 : -.1, f.y + f.h * .7 + i * 22);
      const orilla = Math.max(ancho * .7, m.x - 46), der = m.r + (matchMedia("(min-width: 1120px)").matches ? 30 : Math.min(30, (b.width - m.r) * .6));
      const [s1, s2, s3] = platos(".grupo--sandwiches .plato"), [c1, c2] = platos(".grupo--bebidas .plato"), [q] = platos(".grupo--papas .plato"), d = caja($(".bandeja", menu));
      pon(orilla, y + (s1.y - y) * .45, .05, 1);
      pon(s1.cx, s1.cy + 6, 1, -.08, s1.cy - 60); pon(s2.cx, s2.cy - 12, 1, .06, s1.cy + 10); pon(s3.cx, s3.cy + 8, 1, .05, s1.cy + 80);
      pon(der, (s3.a + d.y) / 2 + 20, 0, 1);
      pon(d.x + d.w * .6, d.y + d.h * .5, -1, .5); pon(d.x + d.w * .3, d.a + (q.y - d.a) * .45, .2, 1);
      pon(q.cx + 22, q.cy - 30, .4, 1, q.cy - 110); pon(q.cx - 24, q.cy + 14, -1, 0, q.cy - 50); pon(c2.cx, c2.cy - 10, -1, .06, q.cy + 10); pon(c1.cx, c1.cy + 8, -1, .05, q.cy + 70);
      pon(orilla, c1.cy + c1.h * .95, .05, 1, q.cy + 170); pon(Math.max(orilla + 24, m.x + m.w * .15), b.height + 30, .25, 1);
    } else {
      const orilla = ancho * .22, eje = platos(".prod .plato"), pr = platos(".grupo__cabeza .precio"), d = caja($(".bandeja", menu)), t = caja($(".carta__cabeza", menu));
      pon(orilla + 5, f.y + f.h * .85, -.1, 1); pon(orilla, t.y + t.h * .5, 0, 1);
      const pasa = (o, i) => o && pon(o.cx + (i % 2 ? 7 : -7), o.cy, 0, 1);
      [pr[0], eje[0], eje[1], eje[2], pr[1]].forEach(pasa);
      pon(d.x + d.w * .16, d.y + d.h * .3, 0, 1); pon(orilla + 4, d.a - 12, -.16, 1); pon(orilla, d.a + 70, 0, 1); pon(orilla, pr[2].y - 100, 0, 1);
      [pr[2], eje[3], eje[4], pr[3], eje[5]].forEach(pasa);
      pon(orilla + 3, eje[5].a + 70, -.1, 1); pon(b.width * .26, b.height + 30, .2, 1);
    }
    return { p, ancho, alto: b.height };
  }

  function traza() {
    const { p, ancho, alto } = ruta(), dpr = Math.min(devicePixelRatio || 1, 2);
    X = []; Y = []; G = []; marcas = []; tramos = []; hechos = 0; sombra.replaceChildren(); cuerpo.replaceChildren();
    let s = -1e9, l = 0, falta = 0;
    for (let i = 0; i < p.length; i++) {
      s = Math.max(s + 1, p[i].s); marcas.push([s, l]);
      if (i === p.length - 1) break;
      const a = p[i], z = p[i + 1], k = Math.min(Math.hypot(z.x - a.x, z.y - a.y) * .46, 280), na = Math.hypot(a.dx, a.dy), nz = Math.hypot(z.dx, z.dy);
      const c = [a.x, a.y, a.x + a.dx / na * k, a.y + a.dy / na * k, z.x - z.dx / nz * k, z.y - z.dy / nz * k, z.x, z.y];
      const N = 90, pt = (t) => { const u = 1 - t, q = u * u * u, w = 3 * u * u * t, e = 3 * u * t * t, r = t * t * t; return [q * c[0] + w * c[2] + e * c[4] + r * c[6], q * c[1] + w * c[3] + e * c[5] + r * c[7]]; };
      const desde = X.length;
      let ant = pt(0);
      for (let j = 1; j <= N; j++) {
        const q = pt(j / N), dd = Math.hypot(q[0] - ant[0], q[1] - ant[1]);
        for (; falta < dd; falta += PASO) { X.push(ant[0] + (q[0] - ant[0]) * falta / dd); Y.push(ant[1] + (q[1] - ant[1]) * falta / dd); G.push(ancho * (1 + .10 * ondas(l + falta, 2.2))); }
        falta -= dd; l += dd; ant = q;
      }
      // el lienzo de este tramo, justo de su tamaño
      const xs = X.slice(desde), ys = Y.slice(desde), m = Math.ceil(ancho * 1.1), x0 = Math.floor(Math.min(...xs) - m), y0 = Math.floor(Math.min(...ys) - m), w = Math.ceil(Math.max(...xs) + m - x0), h = Math.ceil(Math.min(Math.max(...ys), alto + ancho) + m - y0);
      const [cs, cc] = [sombra, cuerpo].map((e) => { const o = document.createElement("canvas"); o.width = Math.round(w * dpr); o.height = Math.round(h * dpr); Object.assign(o.style, { left: x0 + "px", top: y0 + "px", width: w + "px", height: h + "px" }); e.append(o); const g = o.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr); return g; });
      tramos.push({ cs, cc, desde, hasta: X.length });
    }
    largoTotal = l; marcas.push([alto + 1, l]);
  }

  function discos(g, color, a, b, radio, dx, dy, si) {
    g.fillStyle = color; g.beginPath();
    for (let i = a; i < b; i++) {
      const f = si ? entre(si(i * PASO) * 2.6, 0, 1) : 1;
      if (f < .12) continue;
      const w = G[i], r = w * radio * f, x = X[i] + w * dx, y = Y[i] + w * dy;
      g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832);
    }
    g.fill();
  }
  /** Pinta lo nuevo, de la vuelta `hechos` hasta `n`. Cada capa se repasa hacia atrás lo justo para tapar el borde redondo que dejó la de abajo. */
  function pinta(n) {
    for (const t of tramos) {
      const a = Math.max(hechos, t.desde), b = Math.min(n, t.hasta);
      if (a >= b) continue;
      discos(t.cs, "#1B0A04", a, b, .5, .10, .20);
      let atras = 0;
      CAPAS.forEach(([color, r, dx, dy, si]) => { discos(t.cc, color, Math.max(0, a - Math.ceil(G[a] * atras / PASO)), b, r, dx, dy, si); atras += r + .14; });
    }
    hechos = Math.max(hechos, n);
  }

  function hasta(y) {
    for (let i = 1; i < marcas.length; i++) if (y < marcas[i][0]) { const [a, la] = marcas[i - 1], [b, lb] = marcas[i]; return la + (lb - la) * entre((y - a) / (b - a), 0, 1); }
    return largoTotal;
  }
  const rehace = () => {
    const m = [mesa.offsetWidth, menu.offsetHeight, foto.offsetHeight, foto.offsetTop].join();
    if (m === medida) return;
    const parte = largoTotal ? actual / largoTotal : 0;
    medida = m; traza(); actual = parte * largoTotal; pinta(Math.floor(actual / PASO)); pide();
  };
  new ResizeObserver(rehace).observe(mesa);
  document.fonts?.ready.then(() => { medida = ""; rehace(); });
  rehace();
  conCuadros(() => {
    if (!largoTotal || actual >= largoTotal) return false;
    const meta = calma() ? largoTotal : hasta(innerHeight * .76 - mesa.getBoundingClientRect().top);
    // La salsa que ya cayó, ahí queda: no se devuelve
    if (meta <= actual) return false;
    actual = calma() ? meta : Math.min(meta, actual + Math.max((meta - actual) * .10, 2.4));
    pinta(Math.floor(actual / PASO));
    return actual < meta;
  });
}
