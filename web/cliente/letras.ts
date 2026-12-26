import { $, $$, alVer, conRaton, espera, MUELLE, quieto } from "./comun";

/**
 * Los titulares, letra por letra: entran saltando, se levantan como la ola cuando pasa el ratón
 * y siguen siendo una sola frase para quien usa lector de pantalla (`aria-label`).
 */
export function letras() {
  const titulares = $$("[data-letras]");
  for (const t of titulares) {
    t.setAttribute("aria-label", t.textContent!);
    let n = 0;
    const partir = (nodo: Node) => {
      for (const hijo of [...nodo.childNodes]) {
        if (hijo.nodeType !== Node.TEXT_NODE) {
          (hijo as HTMLElement).style.setProperty("--i", String(n));
          partir(hijo);
          continue;
        }
        const trozos = document.createDocumentFragment();
        // Un espacio duro mantiene dos palabras en la misma línea.
        let juntas: HTMLElement | undefined;
        for (const palabra of hijo.textContent!.split(/(\s+)/)) {
          if (!palabra.trim()) {
            if (palabra === "\u00a0") {
              const previa = trozos.lastChild as HTMLElement;
              juntas = Object.assign(document.createElement("span"), { className: "juntas" });
              previa.replaceWith(juntas);
              juntas.append(previa, " ");
              continue;
            }
            trozos.append(palabra && " ");
            juntas = undefined;
            continue;
          }
          const p = Object.assign(document.createElement("span"), { className: "palabra" });
          for (const letra of palabra) {
            const l = Object.assign(document.createElement("span"), { className: "letra", textContent: letra });
            l.style.cssText = `--i:${n};--v:${((n * 7) % 10) / 10}`;
            n++;
            p.append(l);
          }
          (juntas ?? trozos).append(p);
        }
        hijo.replaceWith(trozos);
      }
    };
    partir(t);
  }
  alVer(
    titulares.filter((t) => !t.matches(".portada-titulo")),
    (t) => t.classList.add("visto"),
    0.5,
  );
  const portada = $(".portada-titulo");
  portada?.classList.add("visto");
  if (portada) bolaDelTitulo(portada);
  if (conRaton.matches) olaDeLetras();
}

/** Donde pasa el ratón, las letras se levantan y empujan a sus vecinas. */
function olaDeLetras() {
  document.addEventListener("pointerover", (e) => {
    const l = (e.target as Element).closest<HTMLElement>(".letra");
    if (!l || quieto()) return;
    const todas = $$(".letra", l.closest("[data-letras]")!);
    const aqui = todas.indexOf(l);
    for (let d = -2; d <= 2; d++) {
      const x = todas[aqui + d];
      if (!x || x.dataset.salta) continue;
      const fuerza = 1 - Math.abs(d) * 0.36;
      x.dataset.salta = "1";
      const sube = x.animate([{ transform: "none" }, { transform: `translateY(${-0.13 * fuerza}em) scale(${1 - 0.1 * fuerza}, ${1 + 0.3 * fuerza}) rotate(${d * 5}deg)` }], { duration: 130, delay: Math.abs(d) * 26, easing: "ease-out", fill: "both" });
      void sube.finished
        .then(() => {
          const baja = x.animate([{ transform: getComputedStyle(x).transform }, { transform: "none" }], { duration: 760, easing: MUELLE });
          sube.cancel();
          return baja.finished;
        })
        .catch(() => {})
        .then(() => delete x.dataset.salta);
    }
  });
}

/** La bola entra saltando de palabra en palabra, aplasta las letras donde cae y se queda de punto final. */
async function bolaDelTitulo(t: HTMLElement) {
  const punto = $$(".letra", t).at(-1);
  if (punto?.textContent !== "." || quieto()) return;
  punto.classList.add("punto");
  t.dataset.bola = "";
  const bola = Object.assign(document.createElement("span"), { className: "bola-titulo", ariaHidden: "true" });
  t.append(bola);
  await document.fonts?.ready;
  await espera(620);
  /** Dónde va el punto: abajo de su caja. */
  const caja = () => t.getBoundingClientRect();
  const lado = bola.offsetWidth;
  const base = (l: Element) => {
    const [r, c] = [l.getBoundingClientRect(), caja()];
    return { x: r.left - c.left + (r.width - lado) / 2, y: r.top - c.top, alto: r.height };
  };
  const palabras = $$(".palabra", t);
  const paradas = palabras.map((p) => {
    const ls = $$(".letra", p);
    return ls[Math.floor((ls.length - 1) / 2)];
  });
  const poner = (x: number, y: number, sx = 1, sy = 1) => `translate(${x}px, ${y}px) scale(${sx}, ${sy})`;
  let [x, y] = [-lado * 4, -lado * 7];
  const vuelo = (a: number, b: number, salto: number) => {
    // Una parábola en trozos: el navegador la mueve sin ocupar el hilo principal.
    const [x0, y0] = [x, y];
    const pasos = Array.from({ length: 13 }, (_, i) => {
      const u = i / 12;
      const alto = 4 * salto * u * (1 - u);
      return { transform: poner(x0 + (a - x0) * u, y0 + (b - y0) * u - alto, 1, 1 + 0.16 * Math.abs(u - 0.5)) };
    });
    [x, y] = [a, b];
    return bola.animate(pasos, { duration: 330 + salto * 0.9, easing: "linear", fill: "forwards" }).finished;
  };
  try {
    for (const l of paradas) {
      const d = base(l);
      await vuelo(d.x, d.y + d.alto * 0.12 - lado * 0.6, Math.min(120, d.alto * 0.95));
      const vecinas = $$(".letra", l.parentElement!);
      const aqui = vecinas.indexOf(l);
      vecinas.forEach((v, i) => {
        const lejos = Math.abs(i - aqui);
        if (lejos < 4) v.animate([{ transform: "none" }, { transform: `scale(${1 + 0.16 / (1 + lejos)}, ${1 - 0.42 / (1 + lejos)})`, offset: 0.16 }, { transform: "none" }], { duration: 720, easing: MUELLE, delay: lejos * 22 });
      });
    }
    const f = punto.getBoundingClientRect();
    const c = caja();
    // Al final cae al lado de la última letra, da un bote chico y descansa en la línea.
    const suelo = f.bottom - c.top - f.height * 0.2 - lado * 0.98;
    const donde = f.left - c.left + (f.width - lado) / 2;
    await vuelo(donde, suelo, f.height * 0.9);
    await vuelo(donde, suelo, f.height * 0.22);
    bola.style.transform = poner(donde, suelo);
    bola.getAnimations().forEach((a) => a.cancel());
    const recolocar = () => {
      const [r, k] = [punto.getBoundingClientRect(), caja()];
      bola.style.transform = poner(r.left - k.left + (r.width - lado) / 2, r.bottom - k.top - r.height * 0.2 - lado * 0.98);
    };
    new ResizeObserver(recolocar).observe(t);
  } catch {
    bola.remove();
    delete t.dataset.bola;
  }
}
