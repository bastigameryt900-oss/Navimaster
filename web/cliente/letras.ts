import { $$, alVer, conRaton, MUELLE, quieto } from "./comun";

/**
 * Los titulares, letra por letra: cada una está recortada y se pone de pie desde el pliegue, como en un
 * libro que se abre. Siguen siendo una sola frase para quien usa lector de pantalla (`aria-label`).
 */
export function letras() {
  const titulares = $$("[data-letras]");
  for (const t of titulares) {
    t.setAttribute("aria-label", t.textContent!);
    let n = 0;
    const partir = (nodo: Node) => {
      for (const hijo of [...nodo.childNodes]) {
        if (hijo.nodeType !== Node.TEXT_NODE) {
          partir(hijo);
          continue;
        }
        const trozos = document.createDocumentFragment();
        for (const palabra of hijo.textContent!.split(/([ \n]+)/)) {
          if (!palabra.trim()) {
            trozos.append(palabra && " ");
            continue;
          }
          const p = Object.assign(document.createElement("span"), { className: "palabra" });
          for (const letra of palabra) {
            const l = Object.assign(document.createElement("span"), { className: "letra", textContent: letra });
            l.style.cssText = `--i:${n};--v:${((n * 7) % 10) / 10 - 0.45}`;
            n++;
            p.append(l);
          }
          trozos.append(p);
        }
        hijo.replaceWith(trozos);
      }
    };
    partir(t);
  }
  alVer(titulares, (t) => t.classList.add("visto"), 0.4);
  if (conRaton.matches) olaDeLetras();
}

/** Donde pasa el ratón, las letras se despegan del papel y vuelven a caer. */
function olaDeLetras() {
  document.addEventListener("pointerover", (e) => {
    const l = (e.target as Element).closest<HTMLElement>(".letra");
    if (!l || quieto()) return;
    const todas = $$(".letra", l.closest("[data-letras]")!);
    const aqui = todas.indexOf(l);
    for (let d = -2; d <= 2; d++) {
      const x = todas[aqui + d];
      if (!x || x.dataset.salta) continue;
      const k = 1 - Math.abs(d) * 0.36;
      x.dataset.salta = "1";
      void x
        .animate([{ transform: "none" }, { transform: `translate(${-0.03 * k}em, ${-0.09 * k}em) rotate(${(d || -1) * 4 * k}deg) scale(${1 + 0.06 * k})`, offset: 0.18, easing: MUELLE }, { transform: "none" }], { duration: 900, delay: Math.abs(d) * 28 })
        .finished.catch(() => {})
        .then(() => delete x.dataset.salta);
    }
  });
}
