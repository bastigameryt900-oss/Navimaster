import { $, $$, alPasar, conRaton, entre, medir, quieto, recorrer } from "./comun";

/** Las preguntas se despliegan como una nota doblada, sin dejar de ser un <details> normal. */
export function preguntas() {
  const curva = CSS.supports("transition-timing-function", "linear(0, 1)")
    ? "linear(0, 0.051, 0.171, 0.322, 0.477, 0.62, 0.743, 0.841, 0.916, 0.969, 1.004, 1.025, 1.035, 1.038, 1.037, 1.032, 1.026, 1.02, 1.015, 1.01, 1.006, 1.003, 1.001, 1, 0.999, 0.999, 1)"
    : "cubic-bezier(.22, 1.1, .36, 1)";
  for (const d of $$<HTMLDetailsElement>("details.pregunta")) {
    const cuerpo = $(":scope > div", d)!;
    let anim: Animation | null = null;
    $("summary", d)!.addEventListener("click", (e) => {
      e.preventDefault();
      const abrir = !d.classList.contains("abierta");
      const desde = d.open ? cuerpo.getBoundingClientRect().height : 0;
      anim?.cancel();
      if (abrir) d.open = true;
      // Un cuadro después: la hoja tiene que estar puesta, y doblada, para poder abrirse.
      void cuerpo.offsetHeight;
      d.classList.toggle("abierta", abrir);
      if (quieto()) return void (d.open = abrir);
      anim = cuerpo.animate([{ height: `${desde}px` }, { height: `${abrir ? cuerpo.scrollHeight : 0}px` }], { duration: abrir ? 640 : 300, easing: abrir ? curva : "cubic-bezier(.3,0,.2,1)" });
      anim.onfinish = () => {
        anim = null;
        if (!abrir) d.open = false;
        medir();
      };
    });
    // También se abre solo, por ejemplo al buscar en la página.
    d.addEventListener("toggle", () => !anim && d.classList.toggle("abierta", d.open));
  }

  // El signo es un nicho de papeles: las capas se corren al bajar y al mover el ratón.
  const signo = $(".signo");
  if (!signo) return;
  recorrer(signo, alPasar, (p) => signo.style.setProperty("--my", quieto() ? "0" : (p * 2 - 1).toFixed(3)));
  if (conRaton.matches)
    $("#preguntas")!.addEventListener("pointermove", (e) => {
      if (quieto()) return;
      const r = signo.getBoundingClientRect();
      signo.style.setProperty("--mx", entre((e.clientX - r.left - r.width / 2) / (innerWidth * 0.5), -1, 1).toFixed(3));
    });
}
