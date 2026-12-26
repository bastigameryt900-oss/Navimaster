import { $, $$, alBajar, entre, medir, quieto } from "./comun";
import { alturaDe } from "./telon";

/** Los servicios son cartas: cada una se queda quieta al terminar de verse y la siguiente le sube por encima. */
export function servicios() {
  const pila = $(".pila")!;
  const paneles = $$(".panel", pila);
  const dentro = paneles.map((p) => $(".panel-dentro", p)!);
  const bucles = paneles.map((p) => $<HTMLVideoElement>("[data-bucle]", p)!);
  const ruleta = $(".ruleta", pila)!;
  const gajos = $$(".ruleta-anillo path", ruleta);
  const numero = $(".ruleta-numero", ruleta)!;

  const o = new ResizeObserver(() => {
    for (const p of paneles) p.style.setProperty("--alto", `${p.offsetHeight}px`);
    medir();
  });
  paneles.forEach((p) => o.observe(p));

  let actual = "";
  const tapas = paneles.map(() => -1);
  alBajar(({ alto }) => {
    pila.classList.toggle("apila", !quieto());
    const caja = pila.getBoundingClientRect();
    const cerca = caja.top < alto * 1.5 && caja.bottom > -alto * 0.5;
    const tops = cerca ? paneles.map((p) => p.getBoundingClientRect().top) : [];
    let aqui = -1;
    tops.forEach((t, i) => t < alto * 0.55 && (aqui = i));
    if (!cerca || caja.bottom < alto * 0.2) aqui = -1;
    tops.forEach((_, i) => {
      const tapa = i + 1 < tops.length && !quieto() ? Math.round(entre(1 - tops[i + 1] / alto) * 500) / 500 : 0;
      if (tapa !== tapas[i]) dentro[i].style.setProperty("--tapa", String((tapas[i] = tapa)));
    });
    ruleta.toggleAttribute("data-en", aqui >= 0 && caja.top < alto * 0.3 && caja.bottom > alto * 0.75);
    if (`${aqui} ${cerca}` === actual) return;
    actual = `${aqui} ${cerca}`;
    // Solo se mueve el que se está viendo, y el siguiente ya se va bajando.
    bucles.forEach((b, i) => {
      if (i === aqui && !quieto()) void b.play().catch(() => {});
      else b.pause();
      if (!cerca) return;
      if (i <= aqui + 2) b.poster ||= b.dataset.poster!;
      if (i === aqui + 1) b.preload = "auto";
    });
    if (aqui < 0) return;
    gajos.forEach((g, i) => g.toggleAttribute("data-activo", i === aqui));
    numero.textContent = String(aqui + 1);
    numero.animate([{ transform: "scale(1.7) rotate(-14deg)" }, { transform: "none" }], { duration: quieto() ? 0 : 420, easing: "cubic-bezier(.2,1.4,.4,1)" });
  });

  // Con el teclado se puede volver a una carta que ya quedó tapada: la página la trae de vuelta.
  pila.addEventListener("focusin", (e) => {
    const el = e.target as HTMLElement;
    const i = paneles.findIndex((p) => p.contains(el));
    if (i < 0 || !paneles[i + 1] || !el.matches(":focus-visible")) return;
    const abajo = el.getBoundingClientRect().bottom + 110;
    if (paneles[i + 1].getBoundingClientRect().top > abajo) return;
    const falta = abajo + 20 - paneles[i].getBoundingClientRect().top - innerHeight;
    scrollTo({ top: alturaDe(paneles[i]) + Math.max(0, falta), behavior: quieto() ? "instant" : "smooth" });
  });

  // Cada cifra es una columna de números que rueda hasta el suyo. El precio sigue entero para quien no la ve.
  for (const dd of $$("[data-cifras]", pila)) {
    const precio = dd.textContent!;
    const visible = document.createElement("span");
    visible.ariaHidden = "true";
    let k = 0;
    for (const letra of precio) {
      if (!/\d/.test(letra)) {
        visible.append(letra);
        continue;
      }
      const cifra = Object.assign(document.createElement("span"), { className: "cifra" });
      const columna = document.createElement("i");
      columna.textContent = Array.from({ length: Number(letra) + 1 }, (_, i) => i).join("\n");
      columna.style.cssText = `--n:${letra};--k:${k++}`;
      cifra.append(columna);
      visible.append(cifra);
    }
    const entero = Object.assign(document.createElement("span"), { className: "sr-only", textContent: precio });
    dd.replaceChildren(entero, visible);
  }
}
