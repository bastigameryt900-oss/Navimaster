import { $, MUELLE, quieto, raiz } from "./comun";

type Avisos = { espera(): void; falla(): void; sigue(): boolean };
/**
 * Salta a un momento del video, aunque todavía no se sepa cuánto dura. Hay servidores que no entregan los videos por
 * partes y ahí no se puede saltar: se trae entero y se salta en esa copia.
 */
export function saltos(video: HTMLVideoElement, { espera, falla, sigue }: Avisos) {
  const archivo = video.src;
  let entero: Promise<string> | null = null;
  const s = {
    /** El momento pedido, mientras no se llega a él. */
    quiere: null as number | null,
    a(t: number) {
      void saltar(t).catch(() => {
        entero = null;
        falla();
      });
    },
  };
  async function saltar(t: number) {
    s.quiere = t;
    if (!video.readyState) return;
    const llega = video.seekable.length ? video.seekable.end(video.seekable.length - 1) : 0;
    if (t < 0.1 || llega > t || video.src.startsWith("blob:")) {
      s.quiere = null;
      video.currentTime = t;
      return;
    }
    espera();
    video.src = await (entero ??= fetch(archivo).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then(URL.createObjectURL));
    if (sigue()) void video.play().catch(() => {});
  }
  video.addEventListener("loadedmetadata", () => s.quiere !== null && s.a(s.quiere));
  return s;
}

/**
 * Los subtítulos en el idioma de la página van en su propia tira de papel, encima de los que trae el video. Esos salen un
 * poco antes que la palabra y se quedan un momento después: la tira también, y al moverse nunca los deja ver.
 * Devuelve la función que los pone al día; `hasta` dice cuándo termina la parte que se ve, porque con su hoja se va la tira.
 */
export function traduccion(video: HTMLVideoElement, hasta: () => number) {
  const texto = $(".traduccion", video.parentElement!);
  const pista = [...video.textTracks].find((x) => x.language === raiz.dataset.idioma);
  if (!texto || !pista) return () => {};
  pista.mode = "hidden";
  // El iPhone muestra el video en grande con su propio reproductor: ahí van los subtítulos de siempre.
  video.addEventListener("webkitbeginfullscreen", () => (pista.mode = "showing"));
  video.addEventListener("webkitendfullscreen", () => (pista.mode = "hidden"));
  let lineas: VTTCue[] = [];
  let dicho = "";
  return (t: number) => {
    if (!lineas.length && pista.cues?.length) lineas = Array.from(pista.cues) as VTTCue[];
    const linea = lineas.findLast((x) => t >= x.startTime - 0.15);
    const dice = linea && t < Math.max(linea.endTime, Math.min(linea.endTime + 0.65, hasta() - 0.58)) ? linea.text : "";
    if (dice === dicho) return;
    dicho = dice;
    texto.hidden = !dice;
    if (!dice) return;
    texto.textContent = dice;
    if (!quieto()) texto.animate([{ transform: "scale(1.06, 1.16) rotate(-1.2deg)" }, { transform: "none" }], { duration: 420, easing: MUELLE });
  };
}
