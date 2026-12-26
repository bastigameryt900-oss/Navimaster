import { $, $$, alBajar, alVer, entre, mezcla, mientrasSeVe, quieto } from "./comun";
import { avion, HOJA, type EstadoAvion } from "./papel/avion";
import { luzDe } from "./papel/ciudad";
import { montar, pedir } from "./papel/escenas";
import type { Luz } from "./papel/pincel";
import { camara } from "./papel/solo";
import { saltos, traduccion } from "./video";

/** De frente a la luz el papel se ve un poco más claro que de pie; de noche, además, lo alumbra una lámpara. */
const LAMPARA = { sol: [0.68, 0.58, 0.44], cielo: [0.31, 0.3, 0.35] };
const deFrente = (l: Luz, dia: number): Luz => ({ ...l, sol: l.sol.map((x, i) => mezcla(LAMPARA.sol[i], x * 1.22, dia)) as Luz["sol"], cielo: l.cielo.map((x, i) => mezcla(LAMPARA.cielo[i], x * 1.12, dia)) as Luz["cielo"] });

/** La hoja se queda en la mesa mientras pasan los cuatro pasos, y a cada uno le toca algo: dibujarse, marcarse, doblarse y volar. */
export function proceso() {
  const caja = $(".vuelo-mesa")!;
  const pasos = $$(".paso");
  let a: ReturnType<typeof avion> | null = null;
  let meta = -0.2;
  let llego = -1;
  const e: EstadoAvion = { llego: 0, p: -0.2, s: 0, dt: 0, ancho: 10, alto: 8, centro: [0, 0] };
  alVer([caja], () => ((llego = 0), pedir()), 0.5);

  alBajar(({ alto }) => {
    const r = pasos.map((x) => x.getBoundingClientRect());
    if (r[0].top > alto * 2 || r.at(-1)!.bottom < -alto) return;
    // Con sitio al lado manda el medio de la pantalla; en el teléfono, el espacio que queda debajo de la mesa.
    const linea = alto * (innerWidth >= 900 ? 0.52 : 0.74);
    let p = -0.2;
    r.forEach((x, i) => {
      if (linea >= x.top) p = i + entre((linea - x.top) / x.height);
    });
    meta = p;
    const aqui = Math.floor(entre(p, 0, 3.99));
    pasos.forEach((x, i) => x.classList.toggle("toca", i === aqui && p > 0));
    pedir();
  });

  montar(
    caja,
    {
      corta: () => (a ??= avion()).figura,
      imprime: () => a!.imprime(),
      repinta: () => a!.repinta(e),
      cuadro({ t, dt, real, dia, ancho, alto }) {
        if (llego >= 0) llego += dt && real;
        // Nunca más rápido que lo que se alcanza a ver.
        const k = dt ? 1 - Math.exp(-real * 5) : 1;
        const paso = (meta - e.p) * k;
        e.p += dt ? entre(paso, -real * 3.2, real * 2.4) : paso;
        const alLado = innerWidth >= 900;
        const ve = alLado ? Math.max(6.6, (HOJA.ancho * 2.05 * alto) / (ancho * 0.5)) : Math.max(5.5, (4.7 * alto) / ancho);
        Object.assign(e, { llego: Math.max(0, llego), s: t, dt, alto: ve, ancho: (ve * ancho) / alto });
        e.centro = alLado ? [-e.ancho * 0.235, -0.12] : [-0.28, alto > 400 ? -0.3 : -0.2];
        const { vista, ojo } = camara({ w: ancho, h: alto, alto: ve, medio: 0, baja: 0 });
        const [x, y] = [e.ancho, e.alto];
        return {
          matrices: a!.mover(e),
          cuadro: { vista, ojo, luz: deFrente(luzDe(dia), dia), caja: a!.caja(e), blanda: 0.5, atrapa: { puntas: [[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0]], fuerza: 0.4 } },
        };
      },
    },
    "grande",
    "6%",
  );
}

/**
 * El video de «Cómo trabajamos», en su teatro: al reproducirlo se abre el telón, y cada parte se puede ver por separado.
 * Los controles van en el marco de papel; así nada tapa los subtítulos.
 */
export function cine() {
  const c = $("[data-cine]")!;
  const marco = $(".funcion", c)!;
  const pantalla = $(".cine-pantalla", marco)!;
  const video = $<HTMLVideoElement & { webkitSupportsFullscreen?: boolean; webkitEnterFullscreen?(): void }>("video", pantalla)!;
  const boton = $<HTMLButtonElement>(".cine-play", pantalla)!;
  const letrero = $(".cine-play-texto", boton)!;
  const avance = $<HTMLInputElement>("input", marco)!;
  const [pausa, sonido, grande] = ["pausa", "sonido", "grande"].map((n) => $<HTMLButtonElement>(`[data-hace="${n}"]`, marco)!);
  const partes = $$<HTMLButtonElement>("[data-desde]", c);
  const desde = partes.map((b) => Number(b.dataset.desde));
  const dura = Number(avance.max);
  video.controls = false;
  mientrasSeVe(pantalla, (cerca) => cerca && (video.poster ||= video.dataset.poster!), "100% 0px");
  alVer([pantalla], () => pantalla.classList.add("visto"), 0.4);

  const abierto = () => pantalla.dataset.visto !== undefined;
  const salta = saltos(video, { espera: () => (marco.dataset.espera = ""), falla: fallar, sigue: abierto });
  const donde = () => salta.quiere ?? video.currentTime;
  let aqui = -1;
  let arrastra = false;
  const traducir = traduccion(video, () => desde[aqui + 1] ?? Infinity);

  function ver(t?: number) {
    if (pantalla.dataset.falla !== undefined) {
      delete pantalla.dataset.falla;
      letrero.textContent = dice;
      video.load();
    }
    pantalla.dataset.visto = "";
    if (document.activeElement === boton) pausa.focus({ preventScroll: true });
    boton.tabIndex = -1;
    if (t !== undefined) salta.a(t);
    void video.play().catch(() => {});
  }
  const dice = letrero.textContent!;
  function cerrar() {
    delete pantalla.dataset.visto;
    delete marco.dataset.espera;
    boton.tabIndex = 0;
    alDia();
  }
  function fallar() {
    if (!abierto()) return;
    pantalla.dataset.falla = "";
    letrero.textContent = letrero.dataset.otro!;
    video.pause();
    cerrar();
  }
  video.addEventListener("error", fallar);
  video.addEventListener("ended", () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    video.load(); // Vuelve a la portada del video.
    cerrar();
  });

  // ---------- Lo que se ve de cada momento ----------
  const reloj = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  function alDia() {
    const t = abierto() ? donde() : 0;
    const es = abierto() ? Math.max(0, desde.findLastIndex((d) => t >= d - 0.05)) : -1;
    if (es !== aqui) {
      aqui = es;
      partes.forEach((b, i) => (i === es ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
    }
    traducir(abierto() ? t : -1);
    avance.style.setProperty("--v", entre(t / dura).toFixed(4));
    if (!arrastra) avance.value = String(Math.floor(t));
    const lee = `${reloj(t)} / ${reloj(dura)}`;
    if (avance.getAttribute("aria-valuetext") !== lee) avance.setAttribute("aria-valuetext", lee);
  }
  let cuadro = 0;
  const mirar = () => {
    cuadro = video.paused ? 0 : requestAnimationFrame(mirar);
    alDia();
  };
  const nombra = (b: HTMLElement) => {
    const uno = b.getAttribute("aria-label")!;
    return (otro: boolean) => b.setAttribute("aria-label", otro ? b.dataset.otro! : uno);
  };
  const [nombraPausa, nombraSonido, nombraGrande] = [pausa, sonido, grande].map(nombra);
  for (const e of ["play", "pause"])
    video.addEventListener(e, () => {
      marco.dataset.estado = video.paused ? "quieto" : "anda";
      nombraPausa(!video.paused);
      cuadro ||= requestAnimationFrame(mirar);
    });
  for (const e of ["seeked", "timeupdate"]) video.addEventListener(e, alDia);
  video.addEventListener("waiting", () => (marco.dataset.espera = ""));
  for (const e of ["playing", "canplay"]) video.addEventListener(e, () => delete marco.dataset.espera);
  video.addEventListener("volumechange", () => {
    sonido.toggleAttribute("data-mudo", video.muted);
    nombraSonido(video.muted);
  });

  // ---------- Botones ----------
  const alternar = () => (video.paused ? ver() : video.pause());
  boton.addEventListener("click", () => ver());
  pausa.addEventListener("click", alternar);
  video.addEventListener("click", () => abierto() && alternar());
  sonido.addEventListener("click", () => (video.muted = !video.muted));
  avance.addEventListener("input", () => {
    arrastra = true;
    const t = Number(avance.value);
    if (abierto()) salta.a(t);
    else ver(t);
    alDia();
  });
  avance.addEventListener("change", () => (arrastra = false));
  for (const b of partes)
    b.addEventListener("click", () => {
      ver(Number(b.dataset.desde) + 0.05);
      const r = pantalla.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) pantalla.scrollIntoView({ block: "center", behavior: quieto() ? "instant" : "smooth" });
    });

  // En grande va el teatro completo. El iPhone solo sabe agrandar el video, y recién cuando ya lo conoce.
  const sePuede = () => (grande.hidden = !(document.fullscreenEnabled || video.webkitSupportsFullscreen));
  sePuede();
  video.addEventListener("loadedmetadata", sePuede);
  grande.addEventListener("click", () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (document.fullscreenEnabled) void marco.requestFullscreen().catch(() => {});
    else video.webkitEnterFullscreen?.();
  });
  document.addEventListener("fullscreenchange", () => {
    const si = document.fullscreenElement === marco;
    marco.toggleAttribute("data-grande", si);
    nombraGrande(si);
  });
  // Si se sigue bajando, el video no queda hablando solo.
  mientrasSeVe(pantalla, (ve) => !ve && !document.pictureInPictureElement && video.pause());
}
