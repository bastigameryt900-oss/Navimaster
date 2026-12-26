import { cerrar } from "./ajustes";
import { $, $$, entre, MUELLE, quieto } from "./comun";

/** Cada parte termina con la hoja que se da vuelta (0,6 s): se detiene justo antes, con los precios a la vista. */
const AIRE = 0.64;

/**
 * La explicación de los servicios. «Ver explicación» abre la parte de ese servicio y se detiene al terminarla, con
 * los precios a la vista y los botones para seguir; la de la cabecera de la sección se ve entera.
 * Con el dedo: a la derecha pasa a la siguiente, a la izquierda vuelve, y mantener apretado la detiene.
 */
export function relato() {
  const hoja = $<HTMLDialogElement>("#relato")!;
  const video = $<HTMLVideoElement>("video", hoja)!;
  const caja = $(".relato-caja", hoja)!;
  const partes = $$<HTMLButtonElement>("[data-parte]", hoja).map((el) => ({ el, desde: Number(el.dataset.desde), hasta: Number(el.dataset.hasta) }));
  const hace = (n: string) => $(`[data-hace="${n}"]`, hoja)!;
  const [final, falla, texto] = [$(".relato-fin", hoja)!, $(".relato-falla", hoja)!, $(".relato-texto", hoja)!];
  let aqui = 0;
  let solo = false;
  let cuadro = 0;
  let antes = -1;
  let quiere: number | null = null;

  // ---------- Saltar a una parte ----------
  const archivo = video.src;
  let entero: Promise<string> | null = null;
  async function saltar(t: number) {
    // Antes de saber cuánto dura no se puede saltar: queda pedido para apenas se sepa.
    if (!video.readyState) return void (quiere = t);
    quiere = null;
    const llega = video.seekable.length ? video.seekable.end(video.seekable.length - 1) : 0;
    if (t < 0.1 || llega > t) return void (video.currentTime = t);
    // El servidor no entrega videos por partes: se trae entero y se salta en esa copia.
    quiere = t;
    caja.dataset.espera = "";
    const copia = await (entero ??= fetch(archivo).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then(URL.createObjectURL));
    if (video.src === copia) return;
    video.src = copia;
    if (hoja.open) void video.play().catch(() => {});
  }
  video.addEventListener("loadedmetadata", () => quiere !== null && saltar(quiere).catch(fallar));

  function ir(i: number) {
    aqui = entre(i, 0, partes.length - 1);
    // El saludo y el cierre no son de ningún servicio: desde ahí sigue de largo.
    solo &&= !!partes[aqui].el.dataset.suyo;
    final.hidden = falla.hidden = true;
    pintar();
    void saltar(partes[aqui].desde + (aqui ? 0.02 : 0)).catch(fallar);
    void video.play().catch(() => {});
  }
  function fallar() {
    if (!hoja.open) return;
    entero = null;
    delete caja.dataset.espera;
    final.hidden = true;
    falla.hidden = false;
  }

  // ---------- Lo que se ve de cada momento ----------
  const pasa = $(".relato-pasa", hoja)!;
  let mueve: Animation | null = null;
  function pintar() {
    const [era, es] = [hoja.dataset.mundo!, partes[aqui].el.dataset.mundo!];
    // La hoja de la parte que termina se da vuelta y deja ver la que sigue.
    if (era !== es && hoja.open && !quieto()) {
      mueve?.cancel();
      pasa.dataset.mundo = era;
      pasa.hidden = false;
      mueve = pasa.animate([{ transform: "none" }, { transform: "translateX(-112%) rotate(-7deg)" }], { duration: 760, easing: "cubic-bezier(.6, 0, .3, 1)" });
      mueve.onfinish = () => (pasa.hidden = true);
    }
    hoja.dataset.mundo = es;
    partes.forEach((p, i) => (i === aqui ? p.el.setAttribute("aria-current", "step") : p.el.removeAttribute("aria-current")));
  }
  function mirar() {
    cuadro = requestAnimationFrame(mirar);
    const t = quiere ?? video.currentTime;
    if (t === antes) return;
    antes = t;
    if (quiere === null) delete caja.dataset.espera;
    if (!solo && final.hidden && quiere === null) {
      const nueva = Math.max(0, partes.findLastIndex((p) => t >= p.desde - 0.03));
      if (nueva !== aqui) {
        aqui = nueva;
        pintar();
      }
    }
    partes.forEach((p, i) => p.el.style.setProperty("--v", (solo && i !== aqui ? 0 : entre((t - p.desde) / (p.hasta - p.desde - AIRE))).toFixed(4)));
    if (solo && final.hidden && !video.seeking && quiere === null && t >= partes[aqui].hasta - AIRE) terminar();
  }

  /** Lo que se ofrece al terminar: cotizar o preguntar por ese servicio, y el que sigue. */
  function terminar() {
    if (!final.hidden) return;
    video.pause();
    const { suyo, pide } = partes[aqui].el.dataset;
    const [cotiza, escribe, sigue] = [hace("cotizar"), hace("escribir") as HTMLAnchorElement, hace("siguiente")];
    const letrero = $("span span", cotiza)!;
    letrero.dataset.uno ??= letrero.textContent!;
    letrero.textContent = suyo ? letrero.dataset.uno : cotiza.dataset.otro!;
    if (suyo) cotiza.dataset.servicio = suyo;
    else delete cotiza.dataset.servicio;
    escribe.dataset.uno ??= escribe.href;
    escribe.href = pide ?? escribe.dataset.uno;
    const siguiente = solo && partes[aqui + 1]?.el.dataset.suyo ? partes[aqui + 1].el : null;
    sigue.hidden = !siguiente;
    if (siguiente) $("span", sigue)!.textContent = hoja.dataset.siguiente!.replace("{n}", siguiente.textContent!);
    final.hidden = false;
    alDia();
  }
  video.addEventListener("ended", terminar);

  const [pausa, sonido] = [hace("pausa"), hace("sonido")];
  const [seDetiene, seCalla] = [pausa.getAttribute("aria-label")!, sonido.getAttribute("aria-label")!];
  function alDia() {
    const estado = !final.hidden ? "fin" : video.paused ? "quieto" : "anda";
    caja.dataset.estado = estado;
    pausa.setAttribute("aria-label", estado === "fin" ? pausa.dataset.deNuevo! : estado === "anda" ? seDetiene : pausa.dataset.otro!);
    sonido.setAttribute("aria-label", video.muted ? sonido.dataset.otro! : seCalla);
    sonido.toggleAttribute("data-mudo", video.muted);
  }
  for (const e of ["play", "pause", "volumechange"]) video.addEventListener(e, alDia);
  video.addEventListener("waiting", () => (caja.dataset.espera = ""));
  video.addEventListener("error", fallar);

  // Los subtítulos en el idioma de la página van en su propia losa, encima de los que trae el video.
  const pista = video.textTracks[0];
  if (pista) {
    pista.mode = "hidden";
    pista.addEventListener("cuechange", () => {
      const linea = pista.activeCues?.[0] as VTTCue | undefined;
      texto.hidden = !linea;
      if (!linea || texto.textContent === linea.text) return;
      texto.textContent = linea.text;
      if (!quieto()) texto.animate([{ transform: "translateY(35%) rotate(-1.2deg)" }, { transform: "none" }], { duration: 420, easing: MUELLE });
    });
  }

  // ---------- Abrir y cerrar ----------
  function abrir(i: number | null) {
    solo = i !== null;
    video.poster ||= video.dataset.poster!;
    hoja.showModal();
    document.documentElement.style.overflow = "hidden";
    video.muted = false;
    antes = -1;
    ir(i ?? 0);
    cuadro ||= requestAnimationFrame(mirar);
    pausa.focus({ preventScroll: true });
    if (quieto()) return;
    // Sube la hoja, y el video cae encima y se acomoda.
    hoja.animate([{ transform: "translateY(106%) rotate(4deg)" }, { transform: "none" }], { duration: 560, easing: "cubic-bezier(.2, .8, .25, 1)" });
    caja.animate([{ transform: "translateY(-115vh) rotate(-13deg)" }, { transform: "none" }], { duration: 900, delay: 200, easing: MUELLE, fill: "backwards" });
  }
  hoja.addEventListener("close", () => {
    cancelAnimationFrame(cuadro);
    cuadro = 0;
    video.pause();
    document.documentElement.style.overflow = "";
  });
  hoja.addEventListener("cancel", (e) => {
    e.preventDefault();
    cerrar(hoja);
  });
  for (const a of $$<HTMLAnchorElement>("[data-relato]")) {
    a.setAttribute("role", "button");
    a.setAttribute("aria-haspopup", "dialog");
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      abrir(a.dataset.relato === "todo" ? null : Number(a.dataset.relato));
    });
    a.addEventListener("keydown", (e) => e.key === " " && (e.preventDefault(), a.click()));
  }

  // ---------- Botones, teclas y dedo ----------
  const alternar = () => (!final.hidden ? ir(solo ? aqui : 0) : video.paused ? void video.play().catch(() => {}) : video.pause());
  hoja.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button, a");
    if (!b) return;
    if (b.dataset.parte) return ir(Number(b.dataset.parte));
    switch (b.dataset.hace) {
      case "pausa":
        return alternar();
      case "sonido":
        return void (video.muted = !video.muted);
      case "siguiente":
        return ir(aqui + 1);
      case "otra":
        return ir(solo ? aqui : 0);
      case "reintentar": {
        const t = video.currentTime;
        quiere = t || partes[aqui].desde;
        final.hidden = falla.hidden = true;
        video.load();
        return void video.play().catch(() => {});
      }
      case "cotizar": // El enlace sigue su camino: esto solo deja libre la página.
        return hoja.close();
      case "cerrar":
        return cerrar(hoja);
    }
  });
  hoja.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") ir(aqui + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") ir(aqui - 1);
    else return;
    e.preventDefault();
  });
  document.addEventListener("visibilitychange", () => document.hidden && video.pause());

  const toque = $(".relato-toque", hoja)!;
  type Dedo = { x: number; reloj: number; detuvo: boolean };
  let dedo: Dedo | null = null;
  toque.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    toque.setPointerCapture(e.pointerId);
    const d: Dedo = (dedo = { x: e.clientX, reloj: 0, detuvo: false });
    if (e.pointerType !== "mouse")
      d.reloj = window.setTimeout(() => {
        if (video.paused) return;
        d.detuvo = true;
        video.pause();
      }, 260);
  });
  const soltar = (e: PointerEvent) => {
    const d = dedo;
    dedo = null;
    if (!d) return;
    clearTimeout(d.reloj);
    if (d.detuvo) return void video.play().catch(() => {});
    if (e.type !== "pointerup" || Math.abs(e.clientX - d.x) > 24) return;
    if (e.pointerType === "mouse" || !final.hidden) return alternar();
    const r = toque.getBoundingClientRect();
    if (e.clientX - r.left > r.width * 0.32) return aqui < partes.length - 1 ? ir(aqui + 1) : void (video.currentTime = video.duration);
    ir(video.currentTime - partes[aqui].desde > 1.6 ? aqui : aqui - 1);
  };
  toque.addEventListener("pointerup", soltar);
  toque.addEventListener("pointercancel", soltar);
  toque.addEventListener("contextmenu", (e) => e.preventDefault());
}
