import { $, $$, alBajar, alVer, entre, mientrasSeVe, quieto } from "./comun";
import { avion, HOJA, type EstadoAvion } from "./papel/avion";
import { luzDe } from "./papel/ciudad";
import { montar, pedir } from "./papel/escenas";
import type { Luz } from "./papel/pincel";
import { camara } from "./papel/solo";

const deFrente = (l: Luz): Luz => ({ ...l, sol: l.sol.map((x) => x * 1.22) as Luz["sol"], cielo: l.cielo.map((x) => x * 1.12) as Luz["cielo"] });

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
      cuadro({ t, dt, dia, ancho, alto }) {
        if (llego >= 0) llego += dt;
        // Nunca más rápido que lo que se alcanza a ver.
        const k = dt ? 1 - Math.exp(-dt * 5) : 1;
        const paso = (meta - e.p) * k;
        e.p += dt ? entre(paso, -dt * 3.2, dt * 2.4) : paso;
        const alLado = innerWidth >= 900;
        const ve = alLado ? Math.max(6.6, (HOJA.ancho * 2.05 * alto) / (ancho * 0.5)) : Math.max(5.5, (4.7 * alto) / ancho);
        Object.assign(e, { llego: Math.max(0, llego), s: t, dt, alto: ve, ancho: (ve * ancho) / alto });
        e.centro = alLado ? [-e.ancho * 0.235, -0.12] : [-0.28, alto > 400 ? -0.3 : -0.2];
        const { vista, ojo } = camara({ w: ancho, h: alto, alto: ve, medio: 0, baja: 0 });
        const [x, y] = [e.ancho, e.alto];
        return {
          matrices: a!.mover(e),
          // De frente a la luz el papel se ve un poco más claro que de pie.
          cuadro: { vista, ojo, luz: deFrente(luzDe(dia)), caja: a!.caja(e), blanda: 0.5, atrapa: { puntas: [[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0]], fuerza: 0.4 } },
        };
      },
    },
    "grande",
    "6%",
  );
}

/** El video de «Cómo trabajamos»: el telón se abre al reproducirlo, y cada parte se puede ver por separado. */
export function cine() {
  const c = $("[data-cine]")!;
  const pantalla = $(".cine-pantalla", c)!;
  const video = $<HTMLVideoElement>("video", pantalla)!;
  const boton = $<HTMLButtonElement>(".cine-play", pantalla)!;
  const partes = $$<HTMLButtonElement>("[data-desde]", c);
  video.controls = false;
  alVer([pantalla], () => pantalla.classList.add("visto"), 0.4);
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
