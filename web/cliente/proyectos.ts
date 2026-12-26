import { $, $$, alAsomar, conRaton, MUELLE, quieto, recorrer, suave } from "./comun";

/** Lo que se inclina hacia el ratón: deja en `--{a}` y `--{b}` por dónde va, de -0.5 a 0.5. */
export function inclinar(el: HTMLElement, a: string, b: string, clase?: string) {
  if (!conRaton.matches) return;
  let vuelta = 0;
  el.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || quieto()) return;
    cancelAnimationFrame(vuelta);
    const r = el.getBoundingClientRect();
    el.style.setProperty(`--${a}`, (((e.clientX - r.left) / r.width - 0.5) * 1.6).toFixed(3));
    el.style.setProperty(`--${b}`, (((e.clientY - r.top) / r.height - 0.5) * 1.6).toFixed(3));
    if (clase) el.classList.add(clase);
  });
  el.addEventListener("pointerleave", () => {
    if (clase) return el.classList.remove(clase);
    let [x, y] = [a, b].map((n) => Number(el.style.getPropertyValue(`--${n}`)) || 0);
    const volver = () => {
      x *= 0.86;
      y *= 0.86;
      if (Math.abs(x) + Math.abs(y) < 0.01) x = y = 0;
      el.style.setProperty(`--${a}`, x.toFixed(3));
      el.style.setProperty(`--${b}`, y.toFixed(3));
      if (x || y) vuelta = requestAnimationFrame(volver);
    };
    vuelta = requestAnimationFrame(volver);
  });
}

/** El computador y el celular se enderezan al llegar, y las capturas chicas cambian lo que se ve en la pantalla grande. */
export function proyectos() {
  for (const p of $$(".proyecto")) {
    const maqueta = $("[data-maqueta]", p)!;
    recorrer(maqueta, alAsomar, (x) => maqueta.style.setProperty("--p", quieto() ? "1" : suave(x).toFixed(3)));
    inclinar(maqueta, "gx", "gy");

    const pantalla = $(".navegador-pantalla", p)!;
    const portada = $<HTMLImageElement>("img", pantalla)!;
    const botones = $$<HTMLAnchorElement>("[data-captura]", p);
    const mostrar = (img: HTMLImageElement) => {
      const antes = [...pantalla.children].filter((x) => x !== img);
      img.className = quieto() ? "" : "entra";
      pantalla.append(img);
      const listo = () => {
        img.className = "";
        antes.forEach((x) => x.remove());
      };
      if (quieto()) return listo();
      img.addEventListener("animationend", listo, { once: true });
      $(".movil", p)!.animate([{ translate: "0 0" }, { translate: "0 -14px", offset: 0.3 }, { translate: "0 0" }], { duration: 760, easing: MUELLE });
    };
    for (const b of botones) {
      // Sin guion son enlaces al sitio del cliente; con guion, botones que cambian la captura.
      b.setAttribute("role", "button");
      b.setAttribute("aria-pressed", "false");
      b.removeAttribute("target");
      const ver = () => {
        const estaba = b.getAttribute("aria-pressed") === "true";
        botones.forEach((x) => x.setAttribute("aria-pressed", String(x === b && !estaba)));
        if (estaba) return mostrar(portada);
        const chica = $<HTMLImageElement>("img", b)!;
        const img = Object.assign(new Image(), { src: chica.currentSrc || chica.src, alt: $("span:not(.ola-dentro)", b)!.textContent!, draggable: false });
        void img.decode().then(
          () => mostrar(img),
          () => mostrar(img),
        );
        // En el celular la captura grande puede haber quedado arriba.
        const r = pantalla.getBoundingClientRect();
        if (r.top < 0) maqueta.scrollIntoView({ block: "center", behavior: quieto() ? "instant" : "smooth" });
      };
      b.addEventListener("click", (e) => {
        e.preventDefault();
        ver();
      });
      b.addEventListener("keydown", (e) => {
        if (e.key !== " ") return;
        e.preventDefault();
        ver();
      });
    }
  }
}
