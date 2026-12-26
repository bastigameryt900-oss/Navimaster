/**
 * La película con voz de la web: el mundo de papel, cuadro por cuadro. `?cual=servicios` explica cada servicio y
 * `?cual=proceso`, cómo trabajamos. `pintar(n)` deja la página como va en el cuadro `n`; la graba web/videos/grabar.mjs.
 */
import { mezcla, suave } from "../cliente/papel/cuentas";
import { prepararPincel } from "../cliente/papel/pincel";
import { PROCESO, SERVICIOS } from "./escenas";
import { doblador } from "./hoja";
import type { Modelo } from "./modelos";
import { ALTO, ANCHO, type Escena, type Frase } from "./papeles";
import tiempos from "./tiempos.json";

declare global {
  interface Window {
    TOTAL: number;
    /** En qué cuadros hay que retratar la hoja que después se da vuelta. */
    hojas: number[];
    listo: boolean;
    pintar(n: number, limpia?: boolean): Promise<void>;
  }
}
const q = new URLSearchParams(location.search);
const cual = q.get("cual") === "proceso" ? "proceso" : "servicios";
/** Lo que tarda la hoja en darse vuelta: termina justo donde empieza la parte que sigue. */
const VUELTA = 18;

type Guion = { cuadros: number; escenas: (Omit<Escena, "frases" | "mundo"> & { mundo: string; frases: (string | number)[][] })[] };
const enFrases = (x: Guion["escenas"][number]) => ({ ...x, frases: x.frases.map((f) => Array.from({ length: f.length / 2 }, (_, j) => [f[j * 2], f[j * 2 + 1]]) as Frase) }) as Escena;
/**
 * Los dibujos están puestos con los tiempos de tiempos.json. Si se graba otra voz (por ejemplo, porque cambió un precio),
 * esto lleva cada cuadro de la grabación nueva al que le toca aquí: así todo sigue saliendo con su palabra.
 */
function calce(era: Escena, es: Escena) {
  if (era.frases.length !== es.frases.length) throw new Error(`Una parte tenía ${era.frases.length} frases y ahora tiene ${es.frases.length}: hay que acomodarla en web/videos/escenas.tsx.`);
  const hitos: [number, number][] = [[0, 0]];
  era.frases.forEach((antes, j) => {
    const ahora = es.frases[j];
    const comunes = (desde: 0 | 1) => {
      let n = 0;
      const [a, b] = desde ? [antes.toReversed(), ahora.toReversed()] : [antes, ahora];
      while (n < Math.min(a.length, b.length) && a[n][1] === b[n][1]) n++;
      return n;
    };
    const [inicio, final] = [Math.max(1, comunes(0)), comunes(1)];
    for (let k = 0; k < inicio; k++) hitos.push([ahora[k][0], antes[k][0]]);
    for (let k = Math.min(final, ahora.length - inicio, antes.length - inicio); k > 0; k--) hitos.push([ahora.at(-k)![0], antes.at(-k)![0]]);
  });
  hitos.push([es.calla, era.calla], [es.dura, era.dura]);
  return (f: number) => {
    const i = Math.max(1, hitos.findIndex(([x]) => x > f));
    const [[a, b], [c, d]] = f >= es.dura ? hitos.slice(-2) : [hitos[i - 1], hitos[i]];
    return mezcla(b, d, (f - a) / (c - a || 1));
  };
}

await Promise.all(["900 40px Londrina", "700 40px Asap"].map((f) => document.fonts.load(f, "Ñandú")));
const cuerpo = document.body;
/** La voz que se va a poner: la de siempre o, si grabar.mjs trae otra, esa. */
const voz: Guion = (await (await fetch("/voz.json")).json()) ?? tiempos[cual];
const escenas = voz.escenas.map((x, i) => {
  const es = enFrases(x);
  const a = calce(enFrases(tiempos[cual].escenas[i]), es);
  const { calla, dura, mundo } = tiempos[cual].escenas[i];
  const e = { ...es, mundo, calla, dura, frases: es.frases.map((f) => f.map(([en, t]) => [a(en), t])) } as Escena;
  const hoja = cuerpo.appendChild(Object.assign(document.createElement("section"), { className: "cuadro" }));
  hoja.dataset.mundo = e.mundo;
  const sitio = hoja.appendChild(Object.assign(document.createElement("div"), { className: "tres" }));
  sitio.style.zIndex = "2";
  const { pinta, modelo } = (cual === "proceso" ? PROCESO : SERVICIOS)[i](hoja, e);
  hoja.style.display = "none";
  return { e, a, hoja, sitio, pinta, modelo };
});

// ---------- El pincel es uno solo: pasa de una parte a otra ----------
const pincel = prepararPincel(document.createElement("canvas"), 2048)!;
pincel.lienzo.style.cssText = `width:${ANCHO}px;height:${ALTO}px`;
pincel.medir(ANCHO, ALTO, Number(q.get("fino")) || 1.5);
type Puesto = { m: Modelo; subida: ReturnType<typeof pincel.subir>; tinta: WebGLTexture | null };
const puestos = new Map<number, Puesto>();
function modeloDe(i: number) {
  const { modelo } = escenas[i];
  if (!modelo) return null;
  let p = puestos.get(i);
  if (!p) {
    const m = modelo();
    puestos.set(i, (p = { m, subida: pincel.subir(m.figura), tinta: m.estampa ? pincel.estampar(m.estampa) : null }));
  }
  return p;
}

function mostrar(i: number, cuadro: number) {
  escenas.forEach((x, j) => (x.hoja.style.display = i === j ? "" : "none"));
  const x = escenas[i];
  const f = x.a(cuadro);
  x.pinta(f);
  const p = modeloDe(i);
  if (!p) return;
  if (pincel.lienzo.parentElement !== x.sitio) x.sitio.append(pincel.lienzo);
  const { matrices, cuadro: como, estampa } = p.m.pinta(f);
  if (estampa) p.tinta = pincel.estampar(estampa, p.tinta);
  pincel.pinta(p.subida, matrices, como, p.tinta);
}

// ---------- La hoja que se da vuelta ----------
const fino = devicePixelRatio;
const vuelta = doblador(ANCHO * fino, ALTO * fino);
vuelta.lienzo.className = "vuelta";
cuerpo.append(vuelta.lienzo);
const retratos = new Map<number, Promise<HTMLImageElement>>();
const retrato = (n: number) => {
  let r = retratos.get(n);
  if (!r) {
    const img = new Image();
    img.src = `/hojas/${n}.png`;
    retratos.set(n, (r = img.decode().then(() => img)));
  }
  return r;
};

window.TOTAL = voz.cuadros;
window.hojas = escenas.slice(1).map((x) => x.e.desde - VUELTA);
window.pintar = async (n, limpia = false) => {
  const i = escenas.findLastIndex((x) => n >= x.e.desde);
  const sigue = escenas[i + 1];
  const pasa = sigue && !limpia && n >= sigue.e.desde - VUELTA;
  mostrar(pasa ? i + 1 : i, n - (pasa ? sigue : escenas[i]).e.desde);
  vuelta.lienzo.style.display = pasa ? "" : "none";
  if (pasa) vuelta.dobla(await retrato(sigue.e.desde - VUELTA), suave((n - (sigue.e.desde - VUELTA) + 0.5) / VUELTA) * 0.94 + 0.06 * ((n - (sigue.e.desde - VUELTA) + 0.5) / VUELTA));
};
window.listo = true;
