/**
 * La película con voz de la web: el mundo de papel, cuadro por cuadro. `?cual=servicios` explica cada servicio y
 * `?cual=proceso`, cómo trabajamos. `pintar(n)` deja la página como va en el cuadro `n`; la graba web/videos/grabar.mjs.
 */
import { suave } from "../cliente/papel/cuentas";
import { prepararPincel } from "../cliente/papel/pincel";
import { calce, enFrases, type Guion } from "./calce";
import { PROCESO, SERVICIOS } from "./escenas";
import { doblador } from "./hoja";
import type { Modelo } from "./modelos";
import { ALTO, ANCHO, type Escena } from "./papeles";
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
