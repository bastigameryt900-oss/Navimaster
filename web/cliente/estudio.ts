import { $, $$, alAsomar, entre, medir, mientrasSeVe, quieto, recorrer, suave } from "./comun";
import { perseguir } from "./gl/escenario";
import { inclinar } from "./proyectos";

/** La bola rueda por el camino a medida que se baja, y al pasar por cada paso lo despierta. */
export function camino() {
  const c = $("[data-camino]")!;
  const [pista, hecho] = $$<SVGPathElement>(".camino-linea path", c);
  const pasos = $$(".paso", c);
  const numeros = $$(".paso-numero", c);
  c.classList.add("vivo");
  let largo = 1;
  let metas: number[] = [];

  const trazar = () => {
    const r = c.getBoundingClientRect();
    const ps = numeros.map((n) => ({ x: n.offsetLeft + n.offsetParent!.getBoundingClientRect().left - r.left + n.offsetWidth / 2, y: n.getBoundingClientRect().top - r.top + n.offsetHeight / 2 }));
    let d: string;
    if (ps[1].x - ps[0].x > 120) {
      // A lo ancho: entra por la izquierda de la pantalla y sale por la derecha. Sube y baja entre columna y columna, para no pisar los textos.
      d = `M${-r.left - 60} ${ps[0].y}H${ps[0].x}`;
      for (let i = 1; i < ps.length; i++) {
        const [a, b] = [ps[i - 1], ps[i]];
        const x = b.x - 128;
        d += `H${x}C${x + 44} ${a.y} ${x + 30} ${b.y} ${x + 74} ${b.y}H${b.x}`;
      }
      d += `H${r.width + r.left + 60}`;
    } else {
      d = `M${ps[0].x} ${ps[0].y - 90}V${ps[0].y}`;
      for (let i = 1; i < ps.length; i++) {
        const [a, b] = [ps[i - 1], ps[i]];
        const [h, lado] = [(b.y - a.y) / 3, i % 2 ? 26 : -26];
        d += `C${a.x + lado} ${a.y + h} ${b.x + lado} ${b.y - h} ${b.x} ${b.y}`;
      }
    }
    for (const p of [pista, hecho]) p.setAttribute("d", d);
    largo = pista.getTotalLength();
    // Cuánto camino hay hasta cada número.
    const muestras = Array.from({ length: 240 }, (_, i) => pista.getPointAtLength((i / 239) * largo));
    metas = ps.map((p) => {
      let [mejor, donde] = [Infinity, 0];
      muestras.forEach((m, i) => {
        const lejos = Math.hypot(m.x - p.x, m.y - p.y);
        if (lejos < mejor) [mejor, donde] = [lejos, i / 239];
      });
      return donde;
    });
    poner(va);
  };

  let meta = 0;
  let va = 0;
  let cuadro = 0;
  let antes = 0;
  const sigue = perseguir(0, 80, 17);
  const poner = (p: number) => {
    const q = pista.getPointAtLength(p * largo);
    c.style.setProperty("--bx", `${q.x.toFixed(1)}px`);
    c.style.setProperty("--by", `${q.y.toFixed(1)}px`);
    c.style.setProperty("--hecho", p.toFixed(4));
    c.style.setProperty("--rueda-bola", `${((p * largo) / 29).toFixed(2)}rad`);
    pasos.forEach((x, i) => x.classList.toggle("llego", p >= metas[i] - 0.035));
  };
  const paso = (ahora: number) => {
    const dt = Math.min(0.05, antes ? (ahora - antes) / 1000 : 0.016);
    antes = ahora;
    va = quieto() ? 1 : entre(sigue(meta, dt));
    poner(va);
    if (!quieto() && Math.abs(meta - va) > 0.0004) cuadro = requestAnimationFrame(paso);
    else cuadro = antes = 0;
  };
  new ResizeObserver(trazar).observe(c);
  document.fonts?.ready.then(trazar);
  trazar();
  recorrer(
    c,
    ({ top, alto, pantalla }) => [top - pantalla * 0.7, top + alto - pantalla * 0.6],
    (p) => {
      meta = p;
      cuadro ||= requestAnimationFrame(paso);
    },
  );
}

/** El video de «Cómo trabajamos»: la bola le da a reproducir, y cada parte se puede ver por separado. */
export function cine() {
  const c = $("[data-cine]")!;
  const pantalla = $(".cine-pantalla", c)!;
  const video = $("video", pantalla) as HTMLVideoElement;
  const boton = $(".cine-play", pantalla)!;
  const partes = $$<HTMLButtonElement>("[data-desde]", c);
  video.controls = false;
  recorrer(pantalla, alAsomar, (p) => pantalla.style.setProperty("--p", quieto() ? "1" : suave(p).toFixed(3)));
  const ver = async (desde?: number) => {
    pantalla.dataset.visto = "";
    boton.tabIndex = -1;
    video.controls = true;
    if (desde !== undefined) {
      if (!video.readyState) {
        video.preload = "metadata";
        await new Promise((r) => {
          video.addEventListener("loadedmetadata", r, { once: true });
          video.load();
        });
      }
      video.currentTime = desde + 0.05;
    }
    video.focus({ preventScroll: true });
    await video.play().catch(() => {});
  };
  boton.addEventListener("click", () => void ver());
  for (const b of partes)
    b.addEventListener("click", () => {
      void ver(Number(b.dataset.desde));
      const r = pantalla.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) pantalla.scrollIntoView({ block: "center", behavior: quieto() ? "instant" : "smooth" });
    });
  const marcar = () => {
    let aqui = -1;
    if (pantalla.dataset.visto !== undefined) partes.forEach((b, i) => video.currentTime >= Number(b.dataset.desde) - 0.05 && (aqui = i));
    partes.forEach((b, i) => (i === aqui ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
  };
  video.addEventListener("timeupdate", marcar);
  video.addEventListener("ended", () => {
    delete pantalla.dataset.visto;
    boton.tabIndex = 0;
    video.controls = false;
    video.load(); // Vuelve a la portada del video.
    marcar();
  });
  // Si se sigue bajando, el video no queda hablando solo.
  mientrasSeVe(pantalla, (ve) => !ve && !document.pictureInPictureElement && video.pause());
}

/** Parte una frase en palabras y a cada una le dice qué lugar tiene. */
function palabras(el: HTMLElement, clase: string) {
  const todas = el.textContent!.trim().split(/\s+/);
  el.replaceChildren(...todas.flatMap((p, i) => {
    const s = Object.assign(document.createElement("span"), { className: clase, textContent: p });
    s.style.setProperty("--i", String(i));
    return i ? [" ", s] : [s];
  }));
  el.style.setProperty("--total", String(todas.length + 3));
}
export function nosotros() {
  for (const el of $$("[data-enciende]")) {
    palabras(el, "palabra-luz");
    recorrer(el, ({ top, alto, pantalla }) => [top - pantalla * 0.82, top + alto - pantalla * 0.48], (p) => el.style.setProperty("--p", quieto() ? "2" : String(p)));
  }
  for (const el of $$("[data-palabras]")) palabras(el, "palabra-sube");
  for (const el of $$("[data-inclina]")) inclinar(el, "mx", "my", "inclinada");
  medir();
}

/** Las preguntas se abren como un muelle, sin dejar de ser un <details> normal. */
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
      d.classList.toggle("abierta", abrir);
      if (abrir) d.open = true;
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
}
