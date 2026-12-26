import { COLORES } from "@/lib/paleta";
import { $, $$, guardado, quieto, raiz } from "./comun";

/** Claro, oscuro o daltónico; color de acento; movimiento y tamaño de la letra. */
type Tema = "light" | "dark" | "daltonic";
const TEMAS: Tema[] = ["light", "dark", "daltonic"];
const DE_FABRICA = { palette: "aurora", motion: "full", text: "normal" };
type Preferencia = keyof typeof DE_FABRICA;

const DALTONICO = { rojo: "#d55e00", naranja: "#e69f00", amarillo: "#f0e442", verde: "#009e73", celeste: "#56b4e9", azul: "#0072b2", rojoHondo: "#8f3f00", naranjaClaro: "#f3c55f", amarilloClaro: "#f8f2a0", verdeHondo: "#00664b", celesteClaro: "#b9dff5", azulHondo: "#004b78" };
const VIVOS = { ...COLORES };

const temaActual = () => (TEMAS.includes(raiz.dataset.theme as Tema) ? (raiz.dataset.theme as Tema) : "light");
const meta = () => (temaActual() === "dark" ? 0 : 1);

/** --dia va de 0 (noche) a 1 (día) como un muelle: los colores amanecen y anochecen. */
let dia = meta();
let v = 0;
let cuadro = 0;
let antes = 0;
const oyentes = new Set<(dia: number) => void>();
export const seguirDia = (f: (dia: number) => void) => (oyentes.add(f), f(dia));

function aplicar() {
  raiz.style.setProperty("--dia", dia.toFixed(3));
  oyentes.forEach((f) => f(dia));
}
function paso(ahora: number) {
  cuadro = 0;
  const m = meta();
  const dt = Math.min(0.12, antes ? (ahora - antes) / 1000 : 0.016);
  const pasos = Math.ceil(dt / 0.008);
  antes = ahora;
  for (let i = 0; i < pasos; i++) {
    v += (-110 * (dia - m) - 19 * v) * (dt / pasos);
    dia = Math.min(1, Math.max(0, dia + v * (dt / pasos)));
  }
  if (quieto() || (Math.abs(dia - m) < 0.004 && Math.abs(v) < 0.02)) [dia, v] = [m, 0];
  aplicar();
  if (dia !== m) cuadro = requestAnimationFrame(paso);
  else antes = 0;
}

function alCambiarTema() {
  const t = temaActual();
  // Las cartulinas del 3D también usan los colores del modo.
  Object.assign(COLORES, t === "daltonic" ? DALTONICO : VIVOS);
  $('meta[name="theme-color"]')?.setAttribute("content", t === "dark" ? "#0b1046" : "#ffffff");
  for (const b of $$("[data-modo]")) b.setAttribute("aria-label", (t === "dark" ? b.dataset.claro : b.dataset.oscuro)!);
  cuadro ||= requestAnimationFrame(paso);
  alDia();
}
export function ponerTema(t: Tema) {
  raiz.dataset.theme = t;
  guardado.poner("aurora-theme", t);
}

export function ponerPreferencia(cual: Preferencia, valor: string) {
  // Si el sistema pide menos movimiento, manda el sistema.
  raiz.dataset[cual] = cual === "motion" && sistema.matches ? "reduced" : valor;
  const todas = { palette: raiz.dataset.palette, motion: raiz.dataset.motion, text: raiz.dataset.text, [cual]: valor };
  guardado.poner("aurora-prefs", JSON.stringify(todas));
  alDia();
}
const sistema = matchMedia("(prefers-reduced-motion: reduce)");

/** Marca en el cajón y en las muestras lo que está puesto. */
function alDia() {
  const puesto: Record<string, string | undefined> = { theme: temaActual(), palette: raiz.dataset.palette, motion: raiz.dataset.motion, text: raiz.dataset.text };
  for (const i of $$<HTMLInputElement>("#personalizar input")) i.checked = puesto[i.name] === i.value;
  for (const b of $$("[data-pone]")) b.setAttribute("aria-pressed", String(b.dataset.pone === `palette:${puesto.palette}` && puesto.theme !== "daltonic"));
  const nota = (n: string, ver: boolean) => $$(`[data-nota="${n}"]`).forEach((x) => (x.hidden = !ver));
  nota("daltonico", puesto.theme === "daltonic");
  nota("sistema", sistema.matches);
  for (const i of $$<HTMLInputElement>('#personalizar [name="palette"]')) i.disabled = puesto.theme === "daltonic";
  for (const i of $$<HTMLInputElement>('#personalizar [name="motion"]')) i.disabled = sistema.matches;
}

/** Cierra una ventana con su salida. */
export function cerrar(d: HTMLDialogElement) {
  if (!d.open || d.classList.contains("cierra")) return;
  if (quieto()) return d.close();
  d.classList.add("cierra");
  setTimeout(() => {
    d.classList.remove("cierra");
    d.close();
  }, 230);
}

export function ajustes() {
  new MutationObserver(alCambiarTema).observe(raiz, { attributes: true, attributeFilter: ["data-theme"] });
  alCambiarTema();
  aplicar();
  sistema.addEventListener("change", () => ponerPreferencia("motion", sistema.matches ? "reduced" : "full"));

  const cajon = $<HTMLDialogElement>("#personalizar")!;
  document.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-modo], [data-abre], [data-cerrar-cajon], [data-restablecer], [data-pone]");
    if (!b) return;
    if ("modo" in b.dataset) ponerTema(temaActual() === "dark" ? "light" : "dark");
    else if ("abre" in b.dataset) cajon.showModal();
    else if (b.dataset.pone) {
      if (temaActual() === "daltonic") ponerTema("light");
      ponerPreferencia("palette", b.dataset.pone.split(":")[1]);
    } else if ("cerrarCajon" in b.dataset) {
      e.preventDefault();
      cerrar(cajon);
    } else {
      ponerTema("light");
      for (const [k, x] of Object.entries(DE_FABRICA)) ponerPreferencia(k as Preferencia, x);
      guardado.poner("aurora-prefs", null);
      guardado.poner("aurora-theme", null);
    }
  });
  cajon.addEventListener("change", (e) => {
    const i = e.target as HTMLInputElement;
    if (i.name === "theme") ponerTema(i.value as Tema);
    else ponerPreferencia(i.name as Preferencia, i.value);
  });
  // Fuera del cajón, un toque lo cierra; con Escape, también con su salida.
  cajon.addEventListener("click", (e) => e.target === cajon && cerrar(cajon));
  cajon.addEventListener("cancel", (e) => {
    e.preventDefault();
    cerrar(cajon);
  });
}
