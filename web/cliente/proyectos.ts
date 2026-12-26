import { $, $$, alVer, espera, quieto, recorrer, suave } from "./comun";

/** El dojo se abre al llegar; el food truck entra rodando. Al tocar una foto del cordel, se cierran, cambian y vuelven a abrir. */
export function proyectos() {
  for (const p of $$(".proyecto")) {
    const lugar = $("[data-maqueta]", p)!;
    const ventana = $(".ventana", lugar)!;
    const portada = $<HTMLImageElement>("img", ventana)!;
    const puertas = lugar.dataset.maqueta === "puertas";
    if (puertas)
      recorrer(
        lugar,
        ({ top, alto, pantalla }) => [top + alto * 0.55 - pantalla, top + alto * 0.62 - pantalla * 0.52],
        (x) => lugar.style.setProperty("--abre", quieto() ? "1" : suave(x).toFixed(3)),
      );
    else alVer([lugar], () => lugar.classList.add("visto"), 0.45);

    const tapan = puertas ? $$(".shoji", lugar) : [$(".cortina", lugar)!];
    /** Las puertas se juntan, o la cortina baja. */
    const mover = (cierra: boolean) =>
      Promise.all(
        tapan.map((h) => {
          const abierta = puertas ? `translateX(calc(var(--va) * 100% * var(--abre, 1)))` : "translateY(-101%)";
          const pasos = [{ transform: abierta }, { transform: "translate(0, 0)" }];
          return h.animate(cierra ? pasos : pasos.reverse(), { duration: cierra ? 360 : 560, easing: cierra ? "cubic-bezier(.5, 0, .6, 1)" : "cubic-bezier(.3, .8, .3, 1)", fill: "both" }).finished;
        }),
      );
    const soltar = () => tapan.forEach((h) => h.getAnimations().forEach((a) => a.effect && a.playState === "finished" && a.cancel()));

    let ocupado = false;
    const mostrar = async (img: HTMLImageElement) => {
      const cambiar = () => $("img", ventana)!.replaceWith(img);
      if (quieto()) return cambiar();
      ocupado = true;
      await mover(true);
      cambiar();
      await Promise.race([img.decode().catch(() => {}), espera(900)]);
      await mover(false);
      soltar();
      ocupado = false;
    };
    const fotos = $$<HTMLAnchorElement>("[data-captura]", p);
    for (const b of fotos) {
      // Sin guion son enlaces al sitio del cliente; con guion, botones que cambian lo que se ve adentro.
      b.setAttribute("role", "button");
      b.setAttribute("aria-pressed", "false");
      b.removeAttribute("target");
      const ver = () => {
        if (ocupado) return;
        const estaba = b.getAttribute("aria-pressed") === "true";
        fotos.forEach((x) => x.setAttribute("aria-pressed", String(x === b && !estaba)));
        if (estaba) return void mostrar(portada);
        const de = $<HTMLImageElement>("img", b)!;
        void mostrar(Object.assign(new Image(), { src: de.currentSrc || de.src, alt: b.textContent!.trim() }));
        const r = lugar.getBoundingClientRect();
        if (r.top < -r.height * 0.3) lugar.scrollIntoView({ behavior: quieto() ? "instant" : "smooth", block: "center" });
      };
      b.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        ver();
      });
      b.addEventListener("keydown", (e) => e.key === " " && (e.preventDefault(), ver()));
    }
  }
}
