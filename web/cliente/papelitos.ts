import { quieto } from "./comun";

const COLORES = ["rojo", "naranja", "amarillo", "verde", "celeste", "azul", "blanco"];
/** Recortes que saltan de un sitio y caen girando, como al sacudir la mesa. */
export function papelitos(de: Element, n = 14) {
  if (quieto()) return;
  const r = de.getBoundingClientRect();
  const caja = Object.assign(document.createElement("span"), { className: "papelitos", ariaHidden: "true" });
  caja.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
  document.body.append(caja);
  const vuelos = Array.from({ length: n }, (_, i) => {
    const p = document.createElement("i");
    const [w, h] = [7 + Math.random() * 9, 9 + Math.random() * 13];
    const color = COLORES[(i + Math.floor(Math.random() * 3)) % COLORES.length];
    p.style.cssText = `width:${w}px;height:${h}px;--c:${color === "blanco" ? "#fff" : `var(--${color})`};${i % 3 === 0 ? "clip-path:polygon(50% 0,100% 100%,0 100%)" : ""}`;
    caja.append(p);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5;
    const v = 260 + Math.random() * 330;
    const [vx, vy] = [Math.cos(a) * v, Math.sin(a) * v];
    const [rx, ry, rz] = [0, 0, 0].map(() => (Math.random() - 0.5) * 1500);
    const [sx, sy] = [(Math.random() - 0.5) * r.width * 0.7, (Math.random() - 0.5) * r.height * 0.6];
    const dura = 1.2 + Math.random() * 0.7;
    const pasos = Array.from({ length: 12 }, (_, k) => {
      const t = (k / 11) * dura;
      // El papel pierde fuerza en el aire y termina planeando.
      const roza = (1 - Math.exp(-2.2 * t)) / 2.2;
      const x = sx + vx * roza + Math.sin(t * 7 + i) * 14 * t;
      const y = sy + vy * roza + 230 * t * t;
      return { transform: `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate3d(1,0,0,${(rx * t).toFixed(0)}deg) rotate3d(0,1,0,${(ry * t).toFixed(0)}deg) rotate(${(rz * t * 0.4).toFixed(0)}deg)`, opacity: k > 9 ? (11 - k) / 2 : 1 };
    });
    return p.animate(pasos, { duration: dura * 1000, easing: "linear", fill: "forwards" }).finished;
  });
  void Promise.allSettled(vuelos).then(() => caja.remove());
}
