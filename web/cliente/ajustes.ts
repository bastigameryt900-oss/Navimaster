import { COLORES } from "@/lib/paleta";
import { $, $$, conRaton, guardado, quieto, raiz } from "./comun";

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
  // Los gajos que saltan y el telón también usan los colores del modo.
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

/** La bola que acompaña al ratón y se hincha sobre lo que se puede tocar. */
export function seguidor() {
  if (!conRaton.matches) return;
  const bola = Object.assign(document.createElement("span"), { className: "seguidor", ariaHidden: "true" });
  document.body.append(bola);
  const b = { x: 0, y: 0, vx: 0, vy: 0, mx: 0, my: 0, talla: 1, meta: 1 };
  let cuadro = 0;
  let antes = 0;
  const paso = (ahora: number) => {
    const dt = Math.min(0.03, antes ? (ahora - antes) / 1000 : 0.016);
    antes = ahora;
    b.vx += (420 * (b.mx - b.x) - 27 * b.vx) * dt;
    b.vy += (420 * (b.my - b.y) - 27 * b.vy) * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.talla += (b.meta - b.talla) * Math.min(1, dt * 14);
    const v = Math.min(0.55, Math.hypot(b.vx, b.vy) / 2600);
    bola.style.transform = `translate(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px) rotate(${Math.atan2(b.vy, b.vx).toFixed(2)}rad) scale(${(b.talla * (1 + v)).toFixed(3)}, ${(b.talla * (1 - v * 0.6)).toFixed(3)})`;
    if (Math.abs(b.mx - b.x) + Math.abs(b.my - b.y) + Math.abs(b.vx) + Math.abs(b.vy) > 0.6 || Math.abs(b.meta - b.talla) > 0.01) cuadro = requestAnimationFrame(paso);
    else cuadro = antes = 0;
  };
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || quieto()) return bola.classList.remove("vivo");
    if (!bola.classList.contains("vivo")) [b.x, b.y] = [e.clientX, e.clientY];
    bola.classList.add("vivo");
    // Se queda abajo a la derecha del puntero: acompaña sin tapar.
    [b.mx, b.my] = [e.clientX + 17, e.clientY + 21];
    b.meta = (e.target as Element).closest?.("a, button, label, summary, input, textarea") ? 1.7 : 1;
    cuadro ||= requestAnimationFrame(paso);
  });
  raiz.addEventListener("pointerleave", () => bola.classList.remove("vivo"));
}
