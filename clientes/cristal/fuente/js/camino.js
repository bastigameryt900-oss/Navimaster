// Une la página con el patio: según dónde va la lectura decide qué vista toca, y lleva el patio de una a otra sin saltos.
import { BASE, crearMundo } from "./mundo.js";
import { VISTAS } from "./vistas.js";
import { entre, mezcla, suave } from "./gl.js";

const $$ = (s, d = document) => [...d.querySelectorAll(s)], CLAVES = Object.keys(BASE);
export const angosta = matchMedia("(max-width: 899px)"), quieta = matchMedia("(prefers-reduced-motion: reduce)");
// Qué tan rápido sigue cada cosa a lo que pide la vista. Vaciar o teñir la piscina toma más que mover la cámara.
const PRISA = { nivel: 1.9, alga: 2, mugre: 2, tarde: 3, luces: 3.4, techo: 3, llave: 3, mapa: 2.9, abre: 3, mx: 2.6, my: 2.6, flores: 5, pintura: 7, corte: 12, riego: 2.5, hojas: 2 };
export const mando = { luces: null, pueblo: 2, cubierto: false, salta: null, movil: 0, mundo: null, estado: null };
const PUEBLOS = [[0.2239, 0.3532], [0.7045, 0.2255], [0.4836, 0.7149]];

const hechas = new Map();
function vista(id, s) {
  const movil = angosta.matches, k = id + (movil ? "·m" : "");
  let v = hechas.get(k);
  if (!v) { const { m, vive, ...resto } = VISTAS[id] || VISTAS.inicio; v = { e: { ...BASE, ...resto, ...(movil ? m : {}) }, vive }; hechas.set(k, v); }
  if (!v.vive) return v.e;
  const e = { ...v.e }; v.vive(e, s); return e;
}

/** Arranca el patio. Devuelve enseguida: el modelo llega por detrás y el logo plano espera en su lugar. */
export async function iniciaCamino(lienzo, carga, info) {
  const movil = angosta.matches, poca = (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 3;
  const pedida = PRUEBA && new URLSearchParams(location.search).get("calidad");
  const calidad = pedida ? +pedida : movil ? (poca ? 0 : 1) : poca ? 1 : 2;
  const mundo = (mando.mundo = await crearMundo(lienzo, { info, carga, calidad, tope: movil ? 2 : 1.75 }));

  // ---------- paradas: qué parte de la página pide qué vista ----------
  let paradas = [], alto = innerHeight;
  const medir = () => {
    alto = innerHeight;
    const y = scrollY, chica = angosta.matches, l = [];
    for (const el of $$("[data-vista]")) {
      if (chica && el.closest("[data-pasos]")) continue;
      const r = el.getBoundingClientRect(); if (!r.height) continue;
      l.push({ el, a: r.top + y + (el.hasAttribute("data-tarde") ? alto * 0.72 : 0), b: r.bottom + y });
    }
    l.sort((p, q) => p.a - q.a);
    paradas = l;
  };
  addEventListener("resize", medir); new ResizeObserver(medir).observe(document.body); medir();

  const desde = new Map(); let ahora = 0;
  const seg = (id) => { if (!desde.has(id)) desde.set(id, ahora); return quieta.matches ? 6 : ahora - desde.get(id); };
  /** El estado que corresponde a este punto de la página. */
  function pide() {
    const f = scrollY + alto * 0.5; let i = 0;
    while (i < paradas.length - 1 && f >= paradas[i + 1].a) i++;
    const uno = paradas[i], id = uno.el.dataset.vista, ids = [id];
    let otro = null, u = 0;
    const ancho = (p, q) => Math.min(alto * 0.34, (q.a - p.a) * 0.45, (q.b - q.a) * 0.45);
    if (i < paradas.length - 1) { const q = paradas[i + 1], w = ancho(uno, q); if (f > q.a - w) { otro = q.el.dataset.vista; u = suave(q.a - w, q.a + w, f); } }
    if (!otro && i > 0) { const w = ancho(paradas[i - 1], uno); if (f < uno.a + w) { otro = paradas[i - 1].el.dataset.vista; u = 1 - suave(uno.a - w, uno.a + w, f); } }
    if (quieta.matches) u = 0;
    if (otro && otro !== id && u > 0) ids.push(otro);
    for (const k of desde.keys()) if (!ids.includes(k)) desde.delete(k);
    const A = vista(id, seg(id));
    if (ids.length < 2) return A;
    const B = vista(otro, seg(otro)), e = {};
    for (const k of CLAVES) e[k] = A[k] === B[k] ? A[k] : k === "giro" ? A[k] + ((((B[k] - A[k] + 540) % 360) + 360) % 360 - 180) * u : k === "radio" ? Math.exp(mezcla(Math.log(A[k]), Math.log(B[k]), u)) : mezcla(A[k], B[k], u);
    return e;
  }

  // ---------- el seguimiento ----------
  const E = { ...BASE, ...vista("logo", 0) }, vel = Object.fromEntries(CLAVES.map((k) => [k, 0])); mando.estado = E;
  let prisa = 1, lejosPueblo = 0, mX = 0, mY = 0, raton = [0, 0];
  function sigue(meta, dt) {
    let mueve = 0;
    for (const k of CLAVES) {
      let m = meta[k], x = E[k];
      if (k === "salto") continue;
      if (k === "giro") m += Math.round((x - m) / 360) * 360;
      if (k === "radio") { m = Math.log(m); x = Math.log(x); }
      const w = (PRISA[k] || 5) * prisa, d = x - m;
      if (Math.abs(d) < 1e-5 && Math.abs(vel[k]) < 1e-5) { E[k] = meta[k] === undefined ? E[k] : k === "giro" ? m : meta[k]; vel[k] = 0; continue; }
      const t = (vel[k] + w * d) * dt, e = Math.exp(-w * dt);
      vel[k] = (vel[k] - w * t) * e; const n = m + (d + t) * e;
      E[k] = k === "radio" ? Math.exp(n) : n; mueve += Math.abs(vel[k]) * (k === "giro" || k === "alto" ? 0.02 : 0.2);
    }
    const [px, py] = PUEBLOS[mando.pueblo], d = Math.hypot(E.mx - px, E.my - py), q = lejosPueblo ? entre(d / lejosPueblo) : 0;
    E.salto = E.mapa > 0.5 ? 130 * q * (1 - q) * Math.min(1, lejosPueblo * 3) : 0; if (d < 0.001) lejosPueblo = 0;
    return mueve;
  }
  /** Sin viaje: para cuando la ola tapa la pantalla o la persona prefiere menos movimiento. */
  const salta = (mando.salta = () => { desde.clear(); const m = { ...pide(), ...propios() }; for (const k of CLAVES) { vel[k] = 0; if (k !== "salto") E[k] = m[k]; } });
  const propios = () => { const [mx, my] = PUEBLOS[mando.pueblo]; return { mx, my }; };
  mando.viaja = (i) => { if (i === mando.pueblo) return; mando.pueblo = i; const [x, y] = PUEBLOS[i]; lejosPueblo = Math.hypot(E.mx - x, E.my - y); };

  // ---------- el agua responde ----------
  const aPantalla = (ev) => { const r = lienzo.getBoundingClientRect(); return [((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2]; };
  const libre = (ev) => !ev.target.closest?.("a, button, input, textarea, label, summary, dialog, .tapa, .servicio, .ficha, .barra, .muelle");
  let ultimo = [0, 0], tocada = false; const pista = document.querySelector(".pista");
  addEventListener("pointermove", (ev) => {
    if (ev.pointerType === "touch") return;
    raton = [(ev.clientX / innerWidth) * 2 - 1, (ev.clientY / innerHeight) * 2 - 1];
    if (mando.cubierto || Math.hypot(ev.clientX - ultimo[0], ev.clientY - ultimo[1]) < 14) return;
    ultimo = [ev.clientX, ev.clientY];
    if (libre(ev) && mundo.tocar(...aPantalla(ev), 0.03, 0.42)) { tocada = true; }
  }, { passive: true });
  addEventListener("pointerdown", (ev) => { if (!mando.cubierto && libre(ev) && mundo.tocar(...aPantalla(ev), 0.16, 0.62)) { tocada = true; despierta(); } }, { passive: true });

  // ---------- el cuadro ----------
  const tapas = $$(".tapa"), pines = document.querySelector(".pines"), pin = Object.fromEntries($$("[data-pin]").map((p) => [p.dataset.pin, p]));
  let antes = 0, tiempo = 0, gota = 2, lentos = 0, cuadros = 0, media = 16, escala = 1, calma = 0, par = false, inicio = 0, primero = true;
  const despierta = () => { calma = 0; }; addEventListener("scroll", despierta, { passive: true }); addEventListener("pointermove", despierta, { passive: true });
  const tapado = () => document.documentElement.classList.contains("con-menu") || tapas.some((t) => { const r = t.getBoundingClientRect(); return r.top <= 0 && r.bottom >= alto; });
  function cuadro(ms) {
    requestAnimationFrame(cuadro);
    const dt = entre((ms - antes) / 1000, 0, 0.06), real = ms - antes; antes = ms;
    if (document.hidden) return;
    ahora += dt; mando.cubierto = tapado();
    if (!inicio) inicio = ms;
    const abriendo = ms - inicio < 420 && scrollY < alto * 0.4 && !quieta.matches;
    if (abriendo) { mundo.cuadro(E, tiempo); return; }
    if (primero) { primero = false; if (scrollY > alto * 0.4 || quieta.matches) salta(); else { prisa = 0.46; setTimeout(() => { prisa = 1; }, 2600); } }
    const meta = { ...pide(), ...propios() }; if (mando.luces !== null && meta.tarde > 0.9) meta.luces *= mando.luces;
    if (quieta.matches) { for (const k of CLAVES) { if (k !== "salto") E[k] = meta[k]; vel[k] = 0; } } 
    const mueve = quieta.matches ? 0 : sigue(meta, dt);
    calma = mueve > 0.02 ? 0 : calma + dt;
    if (mando.cubierto) { pines.classList.remove("se-ve"); return; }
    if (angosta.matches && calma > 3 && (par = !par)) return; // Nada cambia: en el teléfono basta con la mitad de los cuadros.
    if (!quieta.matches) tiempo += angosta.matches && calma > 3 ? dt * 2 : dt;
    mX += (raton[0] * 3.4 - mX) * (1 - Math.exp(-dt * 3)); mY += (raton[1] * 1.9 - mY) * (1 - Math.exp(-dt * 3));
    E.mueveX = quieta.matches ? 0 : mX + 1.7 * Math.sin(tiempo * 0.23); E.mueveY = quieta.matches ? 0 : mY + 0.5 * Math.sin(tiempo * 0.31);
    if (!quieta.matches && (gota -= dt) < 0) { gota = 1.6 + Math.random() * 2.2; mundo.gotear(-4 + Math.random() * 6, 5.6 + Math.random() * 5, 0.045, 0.34); }
    mundo.cuadro(E, tiempo);
    // Si el equipo no alcanza, se dibuja con menos puntos; si le sobra, vuelve a subir.
    if (!PRUEBA || !pedida) { media = mezcla(media, real, 0.06); if (++cuadros > 50) { if (media > 25 && escala > 0.5) { escala = Math.max(0.5, escala * 0.84); cuadros = 0; } else if (media < 17.6 && escala < 1 && ++lentos > 400) { escala = Math.min(1, escala * 1.12); cuadros = lentos = 0; } mundo.escala(escala); } }
    // Lo que va pegado al 3D.
    const marca = E.mapa > 0.9; pines.classList.toggle("se-ve", marca);
    if (marca) {
      const p = mundo.pueblos(), r = lienzo.getBoundingClientRect();
      if (p) { ["concon", "quillota", "villa-alemana"].forEach((id, i) => ponga(pin[id], p[i], r, i === mando.pueblo ? 30 : 15)); ponga(pin.mar, mundo.enMapa(0.085, 0.3, 2), r, 0); }
    }
    const ve = !tocada && !abriendo && ms - inicio > 3200 && scrollY < alto * 0.25; pista.classList.toggle("se-ve", ve);
    if (ve) { const q = mundo.proyectar([-4.3, 9.9, 0.06]), r = lienzo.getBoundingClientRect(); pista.style.transform = `translate(${(q[0] * r.width).toFixed(1)}px, ${(q[1] * r.height + r.top).toFixed(1)}px)`; }
  }
  const ponga = (el, p, r, sube) => { el.style.transform = `translate(${(p[0] * r.width).toFixed(1)}px, ${(p[1] * r.height + r.top - sube).toFixed(1)}px) translate(-50%, -100%)`; };
  mundo.cuadro(E, 0);
  requestAnimationFrame((ms) => { antes = ms; cuadro(ms); });
  if (PRUEBA) window.__cristal = { mundo, mando, E, salta, paradas: () => paradas.map((p) => [p.el.id || p.el.className, p.el.dataset.vista, Math.round(p.a)]), corre: (s) => { const n = Math.round(s * 30); for (let i = 0; i < n; i++) { ahora += 1 / 30; tiempo += 1 / 30; sigue({ ...pide(), ...propios() }, 1 / 30); } mando.cubierto = false; E.mueveX = E.mueveY = 0; mundo.cuadro(E, tiempo); } };
  return mundo;
}
