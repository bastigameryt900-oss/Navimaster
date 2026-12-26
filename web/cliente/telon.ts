import { COLORES, type Mundo } from "@/lib/paleta";
import { anillo, flecos, SUBE, TAPA, telon, TURNOS, type Punto } from "@/lib/telon";
import { $, medir, quieto, raiz } from "./comun";

/**
 * El telón de la app, aquí para ir lejos: a otra sección, a otro idioma o a otra página.
 * Del dedo sale un anillo de gajos que lo tapa todo; detrás se cambia, y el color sube.
 */
let lienzo: HTMLCanvasElement | null = null;
function preparar() {
  lienzo ??= Object.assign(document.createElement("canvas"), { className: "telon", ariaHidden: "true" });
  document.body.append(lienzo);
  const [ancho, alto] = [lienzo.clientWidth, lienzo.clientHeight];
  const escala = Math.min(2, devicePixelRatio || 1);
  [lienzo.width, lienzo.height] = [ancho * escala, alto * escala];
  const c = lienzo.getContext("2d")!;
  c.setTransform(escala, 0, 0, escala, 0, 0);
  return { c, ancho, alto };
}
/** Pinta `ms` milisegundos. Si el equipo se atasca, el viaje espera un poco en vez de saltarse un trozo. */
const animar = (ms: number, pintar: (t: number) => void) =>
  new Promise<void>((listo) => {
    let [antes, t] = [0, 0];
    const paso = (ahora: number) => {
      t += antes ? Math.min(48, ahora - antes) : 0;
      antes = ahora;
      pintar(Math.min(ms, t));
      if (t < ms) requestAnimationFrame(paso);
      else listo();
    };
    requestAnimationFrame(paso);
  });

export async function tapar(desde: Punto, mundo: Mundo) {
  const { c, ancho, alto } = preparar();
  await animar(TAPA, (t) => {
    c.clearRect(0, 0, ancho, alto);
    anillo(c, t, desde, COLORES[mundo], ancho, alto);
  });
  c.fillStyle = COLORES[mundo];
  c.fillRect(0, 0, ancho, alto);
}
export async function destapar(desde: Punto, mundo: Mundo) {
  const { c, ancho, alto } = preparar();
  const tela = flecos(null, ancho);
  delete raiz.dataset.telon;
  await animar(SUBE + TURNOS, (t) => {
    c.clearRect(0, 0, ancho, alto);
    telon(c, t, desde, COLORES[mundo], tela, -110, ancho, alto);
  });
  lienzo?.remove();
}

let ocupado = false;
const visible = (el: HTMLElement) => scrollY + el.getBoundingClientRect().top;
/** La altura de la página a la que hay que bajar para ver algo. Los paneles de servicios se apilan: cuentan por lo que miden, no por dónde están. */
export function alturaDe(el: HTMLElement) {
  const panel = el.closest<HTMLElement>(".panel");
  const pila = panel?.parentElement;
  if (panel && pila?.classList.contains("apila")) {
    let y = visible(pila);
    for (let p = panel.previousElementSibling as HTMLElement | null; p; p = p.previousElementSibling as HTMLElement | null) if (p.matches(".panel")) y += p.offsetHeight;
    return Math.round(y) + 3;
  }
  // A una sección se llega por su principio; a lo que va dentro, dejando ver la cabecera.
  const seccion = el.matches("main > section");
  const aire = seccion ? (el.matches("#cotizar, #proceso, #app, .color, .noche") ? 0 : -20) : 110;
  return Math.max(0, Math.round(visible(el) - aire));
}
/** Deja el foco donde se llegó, para seguir con el teclado o el lector de pantalla. */
function enfocar(el: HTMLElement) {
  const a = el.matches("section") ? ($("h1, h2", el) ?? el) : el;
  if (!a.matches("a, button, input, textarea, summary, [tabindex]")) a.tabIndex = -1;
  a.focus({ preventScroll: true });
}

export async function irA(id: string, desde: Punto, mundo: Mundo, directo = false) {
  const el = document.getElementById(id);
  if (!el || ocupado) return;
  const y = alturaDe(el);
  if (el instanceof HTMLDetailsElement && !el.open) $("summary", el)?.click();
  const lejos = Math.abs(y - scrollY) > innerHeight * 1.6;
  if (quieto() || directo || !lejos) {
    scrollTo({ top: y, behavior: quieto() ? "instant" : "smooth" });
    return enfocar(el);
  }
  ocupado = true;
  await tapar(desde, mundo);
  scrollTo({ top: y, behavior: "instant" });
  medir();
  enfocar(el);
  // Un respiro para que la sección cargue y se pinte detrás.
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)));
  if (Math.abs(alturaDe(el) - scrollY) > 4) scrollTo({ top: alturaDe(el), behavior: "instant" });
  await destapar(desde, mundo);
  ocupado = false;
}

/** A otra página del sitio: el telón queda puesto y la página nueva lo levanta. */
export async function irAPagina(url: string, desde: Punto, mundo: Mundo) {
  if (quieto() || ocupado) return location.assign(url);
  ocupado = true;
  await tapar(desde, mundo);
  location.assign(url);
  setTimeout(() => (ocupado = false), 4000);
}

/** Al llegar con el telón puesto (lo decide el guion de la cabecera), se levanta. */
export function levantar() {
  addEventListener("pageshow", (e) => {
    if (e.persisted) {
      lienzo?.remove();
      ocupado = false;
    }
  });
  if (raiz.dataset.telon) void destapar({ x: innerWidth / 2, y: innerHeight / 2 }, (raiz.dataset.mundo ?? "azul") as Mundo);
}
