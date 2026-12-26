/** Lo que comparten todos los guiones de la página. */
export const raiz = document.documentElement;
export const $ = <T extends Element = HTMLElement>(s: string, en: ParentNode = document) => en.querySelector<T>(s);
export const $$ = <T extends Element = HTMLElement>(s: string, en: ParentNode = document) => [...en.querySelectorAll<T>(s)];
export const entre = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const suave = (n: number) => ((n = entre(n)), n * n * (3 - 2 * n));
export const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
export const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Menos movimiento: lo pide el sistema o se eligió en Personalizar. */
export const quieto = () => raiz.dataset.motion === "reduced";
export const conRaton = matchMedia("(hover: hover) and (pointer: fine)");
export const MUELLE = CSS.supports("transition-timing-function", "linear(0, 1)")
  ? "linear(0, 0.147, 0.467, 0.805, 1.063, 1.203, 1.232, 1.187, 1.109, 1.032, 0.977, 0.95, 0.947, 0.959, 0.978, 0.995, 1.007, 1.012, 1.012, 1.009, 1.004, 1, 0.998, 0.997, 0.997, 0.998, 1)"
  : "cubic-bezier(.34, 1.56, .64, 1)";

/** Una sección que falla no puede dejar sin guion a las demás. */
export function probar(...partes: (() => void)[]) {
  for (const f of partes)
    try {
      f();
    } catch (e) {
      console.error(e);
    }
}

// ---------- Al bajar por la página ----------
type Cuadro = { y: number; ancho: number; alto: number; ahora: number };
type Medida = { top: number; alto: number; pantalla: number };
type Tramo = { el: HTMLElement; donde: (m: Medida) => [number, number]; f: (p: number) => void; de: number; a: number; p: number };
const oyentes = new Set<(c: Cuadro) => void>();
const tramos: Tramo[] = [];
let pedido = 0;
let sinMedir = true;

function cuadro(ahora: number) {
  pedido = 0;
  const [y, alto] = [scrollY, innerHeight];
  if (sinMedir) {
    sinMedir = false;
    // Primero se mide todo y después se pinta: así el navegador no recalcula la página a cada paso.
    for (const t of tramos) {
      const r = t.el.getBoundingClientRect();
      [t.de, t.a] = t.donde({ top: r.top + y, alto: r.height, pantalla: alto });
    }
  }
  oyentes.forEach((f) => f({ y, ancho: raiz.clientWidth, alto, ahora }));
  for (const t of tramos) {
    const p = Math.round(entre((y - t.de) / (t.a - t.de || 1)) * 1000) / 1000;
    if (p !== t.p) t.f((t.p = p));
  }
}
const pedir = () => void (pedido ||= requestAnimationFrame(cuadro));
export const medir = () => ((sinMedir = true), pedir());
addEventListener("scroll", pedir, { passive: true });
addEventListener("resize", medir);
addEventListener("load", medir);
document.fonts?.ready.then(medir);
new ResizeObserver(medir).observe(document.body);

export const alBajar = (f: (c: Cuadro) => void) => (oyentes.add(f), pedir());
/** Llama a `f` con lo que se lleva recorrido (0..1) entre dos alturas de la página, que da `donde` a partir de lo que mide el elemento. */
export function recorrer(el: HTMLElement | null, donde: Tramo["donde"], f: (p: number) => void) {
  if (!el) return;
  tramos.push({ el, donde, f, de: 0, a: 1, p: -1 });
  medir();
}
/** Los tramos que más se usan: mientras asoma por abajo, y desde que asoma hasta que se va. */
export const alAsomar = ({ top, alto, pantalla }: Medida): [number, number] => [top - pantalla * 0.96, top - pantalla * 0.5 + Math.min(alto * 0.3, pantalla * 0.2)];
export const alPasar = ({ top, alto, pantalla }: Medida): [number, number] => [top - pantalla, top + alto];

// ---------- Al verse ----------
/** Una sola vez, cuando asoma lo suficiente. */
export function alVer(els: Element[], f: (el: Element) => void, cuanto = 0.35) {
  const o = new IntersectionObserver(
    (xs) =>
      xs.forEach((x) => {
        // Lo que es más alto que la pantalla nunca llega a verse entero.
        if (!x.isIntersecting || (x.intersectionRatio < cuanto && x.intersectionRect.height < innerHeight * 0.3)) return;
        o.unobserve(x.target);
        f(x.target);
      }),
    { threshold: [0, cuanto, 0.6] },
  );
  els.forEach((e) => o.observe(e));
}
/** Avisa cada vez que entra o sale, con el margen que haga falta para prepararse. */
export function mientrasSeVe(el: Element, f: (dentro: boolean) => void, margen = "0px") {
  const o = new IntersectionObserver((xs) => f(xs.at(-1)!.isIntersecting), { rootMargin: margen });
  o.observe(el);
}

/** Lo guardado en este navegador. Puede estar bloqueado: entonces se sigue sin guardar. */
export const guardado = {
  leer(clave: string) {
    try {
      return localStorage.getItem(clave);
    } catch {
      return null;
    }
  },
  poner(clave: string, valor: string | null) {
    try {
      if (valor === null) localStorage.removeItem(clave);
      else localStorage.setItem(clave, valor);
    } catch {}
  },
};
