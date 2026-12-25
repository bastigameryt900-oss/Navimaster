/**
 * Una cámara para filmar la app de verdad. El reloj de la página avanza un cuadro cada vez que se
 * le pide, así que la película sale igual de fluida en una máquina rápida que en una lenta.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";

/** Lo que hace falta para mandar cada cuadro desde fuera (HeadlessExperimental.beginFrame). */
const OPCIONES = [
  "--deterministic-mode", "--enable-begin-frame-control", "--run-all-compositor-stages-before-draw", "--disable-new-content-rendering-timeout",
  "--disable-threaded-animation", "--disable-threaded-scrolling", "--disable-checker-imaging", "--disable-image-animation-resync", "--enable-surface-synchronization",
  "--hide-scrollbars", "--font-render-hinting=none",
];

/** Corre dentro de la página: sus relojes siguen a la cámara. El de las animaciones ya va con los cuadros. */
function relojes() {
  const pedir = requestAnimationFrame.bind(window);
  let ahora = 0, n = 1, cola = new Map();
  const plazos = new Map();
  window.requestAnimationFrame = (f) => (cola.set(n, f), n++);
  window.cancelAnimationFrame = (i) => cola.delete(i);
  window.setTimeout = (f, ms = 0, ...a) => (plazos.set(n, { f: () => f(...a), en: ahora + Math.max(0, +ms || 0) }), n++);
  window.setInterval = (f, ms = 0, ...a) => (plazos.set(n, { f: () => f(...a), en: ahora + Math.max(1, +ms || 0), cada: Math.max(1, +ms || 0) }), n++);
  window.clearTimeout = window.clearInterval = (i) => plazos.delete(i);
  const inicio = Date.now();
  performance.now = () => ahora;
  Date.now = () => inicio + ahora;
  const cuadro = (t) => {
    ahora = t;
    for (const [i, p] of [...plazos])
      if (p.en <= t && plazos.has(i)) {
        if (p.cada) p.en = t + p.cada;
        else plazos.delete(i);
        p.f();
      }
    const toca = cola;
    cola = new Map();
    for (const f of toca.values()) f(t);
    pedir(cuadro);
  };
  pedir(cuadro);
}

/**
 * Este Chromium no trae el códec de los videos de la app: en su sitio se ponen los cuadros originales,
 * que entrega el servidor en /cuadros/bots/0000.png. `window.cargarBucles` los deja listos.
 */
function videosPorCuadros(inicio) {
  const listos = {}, corriendo = new Map();
  window.cargarBucles = async (ids) => {
    for (const id of ids)
      listos[id] = await Promise.all(Array.from({ length: 96 }, async (_, i) => createImageBitmap(await (await fetch(`/cuadros/${id}/${String(i).padStart(4, "0")}.png`)).blob())));
  };
  HTMLMediaElement.prototype.play = function () {
    const id = this.getAttribute("src")?.match(/(\w+)\.mp4/)?.[1];
    if (!listos[id]) return Promise.reject(new Error("sin cuadros"));
    let c = corriendo.get(this)?.c;
    if (!c) {
      c = Object.assign(document.createElement("canvas"), { width: 720, height: 720 });
      c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover";
      this.after(c);
    }
    corriendo.set(this, { c, id, desde: performance.now(), va: true });
    return Promise.resolve();
  };
  HTMLMediaElement.prototype.pause = function () {
    if (corriendo.has(this)) corriendo.get(this).va = false;
  };
  const pinta = (t) => {
    for (const { c, id, desde, va } of corriendo.values())
      if (va && c.isConnected) c.getContext("2d").drawImage(listos[id][(Math.floor(((t - desde) * 30) / 1000) + inicio[id]) % 96], 0, 0, 720, 720);
    requestAnimationFrame(pinta);
  };
  requestAnimationFrame(pinta);
}

/** Abre una dirección como en un teléfono y entrega los mandos de la cámara. */
export async function abrir({ url, ancho = 390, alto = 844, escala = 1, luz = "dia", inicio = {}, margenes }) {
  const { chromium } = createRequire(import.meta.url)("playwright");
  const paso = 1000 / 30;
  const navegador = await chromium.launch({ args: [...OPCIONES, `--force-device-scale-factor=${escala}`] });
  const contexto = await navegador.newContext({ viewport: { width: ancho, height: alto }, deviceScaleFactor: escala, isMobile: true, hasTouch: true, locale: "es-CL" });
  const p = await contexto.newPage();
  const cdp = await contexto.newCDPSession(p);
  p.on("pageerror", (e) => console.error(e.stack));
  await p.addInitScript(relojes);
  await p.addInitScript(videosPorCuadros, inicio);
  await p.addInitScript((l) => localStorage.setItem("aurora:luz", l), luz);
  if (margenes) await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { ...margenes, topMax: margenes.top, bottomMax: margenes.bottom } });
  await cdp.send("HeadlessExperimental.enable");
  let hora = Number(readFileSync("/proc/uptime", "utf8").split(" ")[0]) * 1000 + 500;
  let ultima;
  const cuadro = async (foto) => {
    hora += paso;
    const r = await cdp.send("HeadlessExperimental.beginFrame", { frameTimeTicks: hora, interval: paso, ...(foto && { screenshot: { format: "jpeg", quality: 93 } }) });
    if (r.screenshotData) ultima = Buffer.from(r.screenshotData, "base64");
  };
  /** Espera algo de la página sin dejar de darle cuadros: sin ellos no avanza. */
  const mientras = async (promesa) => {
    let lista = false;
    const fin = promesa.finally(() => (lista = true));
    while (!lista) {
      await cuadro();
      await new Promise((sigue) => setTimeout(sigue, 4));
    }
    return fin;
  };
  await mientras(p.goto(url, { waitUntil: "load" }));
  const pendientes = [];
  return {
    p,
    mientras,
    pasar: async (cuadros) => {
      for (let i = 0; i < cuadros; i++) await cuadro();
    },
    /** Avanza un cuadro y lo guarda. Si nada cambió, repite el anterior. */
    async foto(archivo) {
      await cuadro(true);
      mkdirSync(dirname(archivo), { recursive: true });
      writeFileSync(archivo, ultima);
    },
    /** El centro de un elemento que se está viendo. */
    donde: (selector, n = 0) =>
      p.evaluate(([s, i]) => {
        const e = [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length)[i];
        if (!e) throw new Error(`No se ve ${s}`);
        const r = e.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, ancho: r.width, alto: r.height };
      }, [selector, n]),
    /** No se espera la respuesta: llega recién con el cuadro siguiente. */
    dedo: (tipo, { x, y } = {}) => void pendientes.push(cdp.send("Input.dispatchTouchEvent", { type: tipo, touchPoints: tipo === "touchEnd" ? [] : [{ x, y }] })),
    async cerrar() {
      await mientras(Promise.all(pendientes));
      await navegador.close();
    },
  };
}
