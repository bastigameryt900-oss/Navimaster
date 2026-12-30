// La lata gira con el desplazamiento y también con el dedo o el mouse. Son 30 fotos hechas en 3D.
import { $, calma, conCuadros, entre, pide } from "./util.js";

const N = 30;

export function iniciaLata() {
  const caja = $("[data-lata]"), zona = $("[data-coca]"), lienzo = $("canvas", caja), quieta = $("img", caja);
  const c = lienzo.getContext("2d"), fotos = Array(N).fill(null);
  let giro = 0, arrastre = 0, impulso = 0, puesta = -1, desde = null, cerca = false;

  const orden = [...Array(N).keys()].sort((a, b) => ((a * 7) % N) - ((b * 7) % N));
  const carga = async () => {
    if (cerca || navigator.connection?.saveData) return;
    cerca = true;
    const ancho = caja.offsetWidth * Math.min(devicePixelRatio || 1, 2) > 330 ? 536 : 270;
    lienzo.width = ancho; lienzo.height = Math.round(ancho * 993 / 536);
    const trae = async (k) => {
      const i = new Image(); i.decoding = "async"; i.src = `img/giro/${String(k).padStart(2, "0")}-${ancho}.webp`;
      try { await i.decode(); fotos[k] = i; puesta = -1; pide(); } catch { /* se usa la vecina */ }
    };
    for (let k = 0; k < N; k += 5) await Promise.all(orden.slice(k, k + 5).map(trae));
  };
  new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); carga(); } }, { rootMargin: "900px 0px" }).observe(zona);

  const muestra = (g) => {
    const k = ((Math.round(g) % N) + N) % N;
    let mejor = null;
    for (let d = 0; d <= N / 2 && !mejor; d++) mejor = fotos[(k + d) % N] || fotos[(k - d + N) % N];
    if (!mejor || mejor === puesta) return;
    puesta = mejor;
    c.clearRect(0, 0, lienzo.width, lienzo.height); c.drawImage(mejor, 0, 0, lienzo.width, lienzo.height);
    caja.classList.add("lista");
  };

  caja.addEventListener("pointerdown", (e) => { if (e.button) return; desde = { x: e.clientX, a: arrastre, t: e.timeStamp }; impulso = 0; caja.classList.add("agarrada"); caja.setPointerCapture?.(e.pointerId); });
  caja.addEventListener("pointermove", (e) => {
    if (!desde) return;
    const va = desde.a - (e.clientX - desde.x) / caja.offsetWidth * 15, dt = Math.max(e.timeStamp - desde.t, 8);
    impulso = entre((va - arrastre) / dt * 16, -1.6, 1.6); arrastre = va; desde.t = e.timeStamp; pide();
  });
  const suelta = () => { desde = null; caja.classList.remove("agarrada"); pide(); };
  caja.addEventListener("pointerup", suelta); caja.addEventListener("pointercancel", suelta);
  quieta.draggable = false;

  conCuadros(() => {
    const r = zona.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return false;
    const p = entre((innerHeight * .9 - r.top) / (r.height + innerHeight * .4), 0, 1);
    if (!desde) { arrastre += impulso; impulso *= .94; if (Math.abs(impulso) < .01) impulso = 0; }
    // Da dos vueltas y termina de frente, con el logo a la vista
    const q = Math.min(p / .74, 1), meta = calma() ? 0 : -(1 - q) * (1 - q) * N * 2.5;
    giro += (meta - giro) * .16;
    muestra(giro + arrastre);
    zona.style.setProperty("--p", p.toFixed(4));
    return Math.abs(meta - giro) > .05 || impulso !== 0;
  });
}
