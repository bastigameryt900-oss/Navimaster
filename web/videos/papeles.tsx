import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { COLORES, NOCHE, type Color } from "@/lib/paleta";
import { azarDe, entre, frena, mezcla, muelle, suave, tramo } from "../cliente/papel/cuentas";
import { Icono } from "../partes/piezas";
import type { Mundo as Color6 } from "../datos";

/** Lo que va en la película además de los modelos: titulares, cintas, etiquetas y subtítulos, todo de papel. */
export const [ANCHO, ALTO] = [720, 1280];
/** Los seis vivos y la hoja blanca. */
export type Mundo = Color6 | "blanco";
/** Una frase: el cuadro en que se dice cada palabra, y la palabra. */
export type Frase = [number, string][];
export type Escena = { desde: number; dura: number; calla: number; mundo: Mundo; servicio?: string; frases: Frase[] };
/** Algo que se dibuja según el cuadro, contado desde que empieza la parte. */
export type Pinta = (f: number) => void;

export const salta = (f: number, en: number, w = 13, z = 0.44) => muelle((f - en) / 30, w, z);
export const html = (n: ReactNode) => renderToStaticMarkup(<>{n}</>);
export function el(padre: Element, clase: string, dentro: ReactNode = null, estilo: Record<string, string | number> = {}, tipo = "div") {
  const e = document.createElement(tipo);
  e.className = clase;
  e.innerHTML = html(dentro);
  for (const [k, v] of Object.entries(estilo)) e.style.setProperty(k, typeof v === "number" && !/^--|z-index/.test(k) ? `${v}px` : String(v));
  return padre.appendChild(e);
}
export const de = (e: Element, mundo: Mundo) => (e.setAttribute("data-mundo", mundo), e as HTMLElement);
export const ver = (e: HTMLElement, si: boolean) => (e.style.visibility = si ? "visible" : "hidden");
export const mover = (e: HTMLElement, x: number, y: number, giro = 0, k = 1) => (e.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${giro.toFixed(3)}deg) scale(${k.toFixed(4)})`);

/** #rrggbb a medio camino de otro. */
export function entreColores(a: string, b: string, k: number) {
  const [x, y] = [a, b].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  return `#${x.map((v, i) => Math.round(mezcla(v, y[i], entre(k))).toString(16).padStart(2, "0")).join("")}`;
}

// ---------- El titular ----------
/** Cada palabra se pone de pie cuando se dice, letra por letra. */
export function titular(hoja: Element, frase: Frase, { arriba = 40, alto = 246, ancho = 636, lineas = 2, tope = 172, corre = 0 } = {}): Pinta {
  const h = el(hoja, "titulo", null, { left: 0, width: ANCHO }, "h1");
  const palabras = frase.map(([en, t], i) => ({ en, t: i === frase.length - 1 ? t.replace(/\.$/, "") : t.replace(/,$/, "") }));
  // Las líneas quedan lo más parejas que se pueda.
  const largo = (g: typeof palabras) => g.reduce((s, p) => s + p.t.length + 1, -1);
  let grupos = [palabras];
  if (lineas > 1 && palabras.length > 1) {
    const cortes = palabras.slice(1).map((_, i) => [palabras.slice(0, i + 1), palabras.slice(i + 1)]);
    grupos = cortes.reduce((a, b) => (Math.max(...b.map(largo)) < Math.max(...a.map(largo)) ? b : a));
  }
  const letras: { e: HTMLElement; en: number; v: number }[] = [];
  let n = 0;
  h.append(
    ...grupos.map((g) => {
      const b = document.createElement("b");
      g.forEach((p, i) => {
        const w = Object.assign(document.createElement("span"), { className: "palabra" });
        [...p.t].forEach((c, j) => {
          const e = Object.assign(document.createElement("span"), { className: "letra", textContent: c });
          letras.push({ e, en: p.en - 3 + j * 0.75, v: ((n++ * 7) % 10) / 10 - 0.45 });
          w.append(e);
        });
        b.append(i ? " " : "", w);
      });
      return b;
    }),
  );
  h.style.fontSize = "100px";
  const mide = Math.max(...[...h.children].map((b) => { const r = document.createRange(); r.selectNodeContents(b); return r.getBoundingClientRect().width; }));
  const talla = Math.min(tope, (ancho / mide) * 100, alto / grupos.length / 0.88);
  h.style.fontSize = `${talla}px`;
  h.style.left = `${corre}px`;
  h.style.top = `${arriba + (alto - grupos.length * 0.88 * talla) / 2}px`;
  return (f) => {
    for (const { e, en, v } of letras) {
      const k = salta(f, en, 14, 0.4);
      e.style.opacity = f > en ? "1" : "0";
      e.style.transform = k > 0.999 && f > en + 60 ? "none" : `perspective(5em) rotateX(${(k - 1) * 96}deg) rotateZ(${(v * 26 * (1 - k)).toFixed(2)}deg)`;
    }
  };
}

// ---------- La roseta ----------
const punto = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
/** Un anillo de papel plisado que se abre como un abanico, con un disco al medio: delante se arma el modelo. */
export function roseta(hoja: Element, { anillo, disco, x = 360, y = 588, r0 = 204, r1 = 298, pliegues = 44 }: { anillo: [Color, Color]; disco: Color | "blanco"; x?: number; y?: number; r0?: number; r1?: number; pliegues?: number }): (f: number, dia?: number) => void {
  const s = el(hoja, "", null, { inset: 0, "z-index": 1 });
  s.innerHTML = `<svg class="lamina" viewBox="0 0 720 1280"><defs><pattern id="grano" width="256" height="256" patternUnits="userSpaceOnUse"><image href="/img/grano.png" width="256" height="256"/></pattern></defs>
    <g style="filter:drop-shadow(1px 1px 0 #0b104640) drop-shadow(5px 12px 11px #0b104659)">${'<path class="p"/><path class="q" fill="#fff"/>'.repeat(pliegues)}<circle class="g" r="${r1}" fill="none"/></g>
    <g style="filter:drop-shadow(1px 1px 0 #0b104640) drop-shadow(3px 7px 7px #0b104659)"><circle class="d" r="${r0 + 14}"/><circle r="${r0 + 14}" fill="url(#grano)"/><circle class="b" r="${r0 - 4}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 13" stroke-linecap="round" opacity=".85"/></g></svg>`;
  const [aro, medio] = s.querySelectorAll<SVGGElement>("svg > g");
  const [p, q] = [".p", ".q"].map((c) => [...s.querySelectorAll<SVGPathElement>(c)]);
  const [d, borde] = [".d", ".b"].map((c) => s.querySelector<SVGCircleElement>(c)!);
  const colores = anillo.map((c) => COLORES[c]);
  const delDisco = disco === "blanco" ? "#ffffff" : COLORES[disco];
  return (f, dia = 1) => {
    const abre = frena(tramo(f, 0, 24)) * 0.94 + 0.06 * suave(tramo(f, 10, 34));
    const gira = -Math.PI / 2 + f * 0.0035 + (1 - abre) * 2;
    const oscuro = (c: string) => entreColores(c, NOCHE, (1 - dia) * 0.62);
    ver(s, f > 0);
    aro.setAttribute("transform", `translate(${x} ${y})`);
    for (let i = 0; i < pliegues; i++) {
      const paso = (Math.PI * 2 * abre) / pliegues;
      const [a, b] = [gira + i * paso, gira + (i + 1.02) * paso];
      // Un pliegue mira a la luz y el siguiente le da la espalda.
      const lado = i % 2 ? 1 : -1;
      const luz = lado * (-Math.sin((a + b) / 2) * -0.62 + Math.cos((a + b) / 2) * -0.78);
      const tono = colores[(i >> 1) % 2];
      const [fa, fb] = [i % 2 ? r1 : r1 - 7, i % 2 ? r1 - 7 : r1];
      p[i].setAttribute("d", `M${punto(r0, a)}L${punto(fa, a)}L${punto(fb, b)}L${punto(r0, b)}Z`);
      p[i].setAttribute("fill", oscuro(luz > 0 ? entreColores(tono, "#ffffff", luz * 0.2) : entreColores(tono, NOCHE, -luz * 0.24)));
      q[i].setAttribute("d", `M${punto(fa - 5, a)}L${punto(fa, a)}L${punto(fb, b)}L${punto(fb - 5, b)}Z`);
      q[i].setAttribute("fill", oscuro("#ffffff"));
    }
    const k = salta(f, 7, 11, 0.5);
    medio.setAttribute("transform", `translate(${x} ${y}) scale(${Math.max(0.0001, k)}) rotate(${(f * -0.12).toFixed(2)})`);
    d.setAttribute("fill", oscuro(delDisco));
    borde.setAttribute("stroke", oscuro("#ffffff"));
  };
}

// ---------- La banda de abajo ----------
export type Corte = "ola" | "punta" | "fiesta" | "roto";
/** El borde de arriba de una banda que ocupa todo el ancho, cortado con tijera. */
function filo(corte: Corte, y: number, corre: number) {
  const p: string[] = [];
  const paso = { ola: 120, punta: 60, fiesta: 90, roto: 24 }[corte];
  const x0 = -paso * 2 + (((corre % (paso * 2)) + paso * 2) % (paso * 2));
  const a = azarDe(7);
  for (let x = x0; x < ANCHO + paso * 2; x += paso) {
    if (corte === "ola") p.push(`q${paso / 2} ${Math.round((x - x0) / paso) % 2 ? -30 : 30} ${paso} 0`);
    else if (corte === "punta") p.push(`l${paso / 2} -26l${paso / 2} 26`);
    else if (corte === "fiesta") p.push(`a${paso / 2} ${paso / 2.4} 0 0 1 ${paso} 0`);
    else p.push(`l${paso / 2} ${a.de(-15, -4).toFixed(1)}l${paso / 2} ${a.de(5, 14).toFixed(1)}L${x + paso} ${(y + a.de(-5, 5)).toFixed(1)}`);
  }
  return `M${x0} ${y}${p.join("")}`;
}
export function banda(hoja: Element, colores: [Color | "blanco", Color | "blanco"], corte: Corte, y = 1012): Pinta {
  const s = el(hoja, "banda lamina");
  const tono = (c: Color | "blanco") => (c === "blanco" ? "#ffffff" : COLORES[c]);
  s.innerHTML = `<svg class="lamina" viewBox="0 0 720 1280"><defs><pattern id="grano" width="256" height="256" patternUnits="userSpaceOnUse"><image href="/img/grano.png" width="256" height="256"/></pattern></defs>${colores
    .map((c) => `<g style="filter:drop-shadow(0 -2px 0 #0b10461f) drop-shadow(0 -7px 8px #0b104652)"><path fill="${tono(c)}" stroke="#fff" stroke-width="3.5"/><path fill="url(#grano)"/></g>`)
    .join("")}</svg>`;
  const g = [...s.querySelectorAll("g")];
  return (f) =>
    g.forEach((x, i) => {
      const d = `${filo(corte, y + i * 34, (i ? 1 : -1) * f * 0.28 + i * 37)}V1300H-300Z`;
      for (const q of x.children) q.setAttribute("d", d);
    });
}

// ---------- Subtítulos ----------
/** Una frase larga se parte donde se respira, en trozos de dos líneas cuando mucho. */
function trozar(f: Frase, tope = 58): Frase[] {
  const largo = (g: Frase) => g.reduce((s, [, t]) => s + t.length + 1, -1);
  if (largo(f) <= tope) return [f];
  let [mejor, nota] = [1, Infinity];
  for (let i = 1; i < f.length; i++) {
    const [a, b] = [largo(f.slice(0, i)), largo(f.slice(i))];
    const respira = /[,;:]$/.test(f[i - 1][1]) ? 0 : 40;
    const cuelga = /^(de|del|la|el|los|las|un|una|en|a|y|o|con|por|para|que|tu|tus|lo|se|te|nos)$/i.test(f[i - 1][1]) ? 30 : 0;
    const n = Math.abs(a - b) + respira + cuelga;
    if (n < nota) [mejor, nota] = [i, n];
  }
  return [...trozar(f.slice(0, mejor), tope), ...trozar(f.slice(mejor), tope)];
}
export function subtitulos(hoja: Element, e: Escena, frases: Frase[]): Pinta {
  const trozos = frases.flatMap((f) => trozar(f));
  const dichas = e.frases.flat();
  const cajas = trozos.map((g, i) => {
    const caja = el(hoja, "dicho", <p>{g.map(([, t], j) => [j ? " " : "", <i key={j}>{t}</i>])}</p>);
    const sigue = (en: number) => dichas.find(([x]) => x > en)?.[0] ?? e.calla + 6;
    const palabras = [...caja.querySelectorAll("i")].map((x, j) => ({ x, en: g[j][0], hasta: sigue(g[j][0]) }));
    // Dura hasta el siguiente; si después hay silencio, un poco más que la última palabra.
    const fin = palabras.at(-1)!.hasta;
    const hasta = Math.min(trozos[i + 1]?.[0][0] ?? 1e9, fin + 14);
    return { caja, papel: caja.firstElementChild as HTMLElement, palabras, desde: g[0][0] - 3, hasta: hasta - 3, giro: i % 2 ? 0.5 : -0.5 };
  });
  return (f) => {
    for (const { caja, papel, palabras, desde, hasta, giro } of cajas) {
      const va = f >= desde && f < hasta;
      ver(caja, va);
      if (!va) continue;
      const k = salta(f, desde - 1, 17, 0.6);
      mover(papel, 0, (1 - k) * 40, giro + (1 - k) * -3);
      for (const w of palabras) {
        const v = entre((f - w.en + 1.5) / 4) * (1 - entre((f - w.hasta - 1) / 5));
        w.x.style.setProperty("--v", v.toFixed(3));
        w.x.style.backgroundPositionX = f > w.hasta ? "100%" : "0";
      }
    }
  };
}

// ---------- Las cintas con lo que incluye ----------
type Cinta = { texto: string; en: number; listo: number; y: number; mundo: Mundo; lado?: 1 | -1; icono?: ReactNode };
/** Una tira que llega desde un costado, recibe su timbre, y al final cae detrás de la banda. */
export function cintas(hoja: Element, lista: Cinta[], sale: number): Pinta {
  const todas = lista.map((c, i) => {
    const e = de(el(hoja, "cinta", <><span className="timbre">{c.icono ?? <Icono nombre="visto" />}</span>{c.texto}</>, { left: 0, top: 0 }), c.mundo);
    const lado = c.lado ?? (i % 2 ? 1 : -1);
    const [w, h] = [e.offsetWidth, e.offsetHeight];
    // Cada una se apoya un poco hacia su lado.
    const x = (ANCHO - w) / 2 + lado * Math.min(34, Math.max(0, (ANCHO - w) / 2 - 26));
    return { ...c, e, timbre: e.firstElementChild as HTMLElement, lado, x, w, h, giro: lado * -1.5 };
  });
  return (f) => {
    for (const [i, c] of todas.entries()) {
      const cae = tramo(f, sale + i * 2, sale + i * 2 + 17);
      ver(c.e, f > c.en - 6 && cae < 1);
      if (f <= c.en - 6 || cae >= 1) continue;
      const k = salta(f, c.en - 5, 11, 0.62);
      const golpe = f > c.listo ? Math.exp(-(f - c.listo) * 0.26) * Math.sin((f - c.listo) * 0.9) : 0;
      mover(c.e, c.x + c.lado * (1 - k) * 640, c.y + cae * cae * 420 + golpe * 3, c.giro + c.lado * (1 - k) * 14 + cae * c.lado * 13 + golpe * 0.8);
      const t = entre((f - c.listo + 3) / 3);
      c.timbre.style.opacity = t ? "1" : "0";
      c.timbre.style.transform = `scale(${(mezcla(2.1, 1, t) + golpe * 0.12).toFixed(3)}) rotate(${mezcla(-40, -8, t)}deg)`;
    }
  };
}

// ---------- Globos y letreros ----------
type Letrero = { x?: number; derecha?: number; y: number; mundo: Mundo; en: number; sale: number; dentro: ReactNode; punta?: 1 | -1 | 0; clase?: string; talla?: number };
/** Un globo que se infla desde su punta y al irse cae detrás de la banda. */
export function globo(hoja: Element, { x, derecha, y, mundo, en, sale, dentro, punta = -1, clase = "", talla = 1 }: Letrero): ((f: number, golpe?: number) => void) & { e: HTMLElement; x: number; w: number } {
  const e = de(el(hoja, `globo ${punta > 0 ? "de-vuelta" : punta ? "" : "sin-punta"} ${clase}`, dentro, { left: 0, top: 0 }), mundo);
  const w = e.offsetWidth;
  const aqui = x ?? (derecha === undefined ? (ANCHO - w) / 2 : ANCHO - derecha - w);
  e.style.transformOrigin = punta > 0 ? `${w - 40}px 110px` : punta ? "40px 110px" : "50% 60%";
  const pinta = (f: number, golpe = 0) => {
    const cae = tramo(f, sale, sale + 16);
    ver(e, f > en - 3 && cae < 1);
    const k = salta(f, en - 3, 15, 0.42);
    mover(e, aqui, y + cae * cae * 400, (1 - k) * punta * 22 + Math.sin(f * 0.09 + y) * 0.7 + cae * punta * 16, Math.max(0.001, k * (talla - golpe)));
  };
  return Object.assign(pinta, { e, x: aqui, w });
}

// ---------- Los precios ----------
export type Etiqueta = { nombre: string; precio: string; mundo: Mundo; en: number; rueda: number; precioEn: number };
/** Etiquetas de cartulina que cuelgan de un hilo: al caer se mecen, y las cifras corren hasta la que se dice. */
export function etiquetas(hoja: Element, lista: Etiqueta[], y = 794): Pinta {
  const hilo = el(hoja, "lamina", null, { "z-index": 3 });
  hilo.innerHTML = '<svg class="lamina" viewBox="0 0 720 1280"><g fill="none" stroke-linecap="round" style="filter:drop-shadow(2px 5px 3px #0b104659)"><path stroke="#fff" stroke-width="5"/></g></svg>';
  const linea = hilo.querySelector("path")!;
  const sola = lista.length === 1;
  const todas = lista.map((c, i) => {
    const e = de(el(hoja, `etiqueta${sola ? " grande" : ""}`, <><span>{c.nombre}</span><b>{[...c.precio].map((x, j) => (/\d/.test(x) ? <i key={j} data-n={x}>{x}</i> : <u key={j} style={{ textDecoration: "none", whiteSpace: "pre" }}>{x}</u>))}</b></>, { left: 0, top: 0 }), c.mundo);
    return { ...c, e, x: sola ? (ANCHO - 430) / 2 : i ? 376 : 40, cifras: [...e.querySelectorAll<HTMLElement>("[data-n]")], i };
  });
  // Al dar el precio saltan papelitos.
  const COLOR: Mundo[] = ["amarillo", "rojo", "celeste", "verde", "naranja", "azul"];
  const a = azarDe(11);
  const papelitos = todas.flatMap((t) => Array.from({ length: 14 }, (_, j) => ({ t, e: de(el(hoja, "papelito", null, { "clip-path": j % 3 ? "polygon(0 0, 100% 20%, 40% 100%)" : "inset(10% 20%)" }), COLOR[(j + t.i) % 6]), r: a.de(-2.6, -0.5), v: a.de(9, 19), g: a.de(-14, 14) })));
  const primera = Math.min(...lista.map((c) => c.en));
  return (f) => {
    const baja = salta(f, primera - 6, 11, 0.5);
    ver(hilo, f > primera - 6);
    const alto = mezcla(-160, 0, baja);
    // El hilo se hunde donde cuelga cada una.
    const peso = todas.map((t) => salta(f, t.en - 1, 12, 0.34));
    const hunde = (i: number) => 9 + 10 * (peso[i] ?? peso[0]);
    linea.setAttribute("d", sola ? `M-10 ${y - 22 + alto}Q360 ${y - 22 + alto + hunde(0) * 2.1} 730 ${y - 22 + alto}` : `M-10 ${y - 26 + alto}Q96 ${y - 14 + alto + hunde(0)} 192 ${y - 14 + alto + hunde(0) * 0.6}T528 ${y - 14 + alto + hunde(1) * 0.6}T730 ${y - 26 + alto}`);
    todas.forEach((t, i) => {
      ver(t.e, f > t.en - 5);
      if (f <= t.en - 5) return;
      const k = salta(f, t.en - 5, 10, 0.5);
      const mece = 24 * Math.exp(-(f - t.en) * 0.055) * Math.cos((f - t.en) * 0.26) * (i ? 1 : -1);
      const golpe = f > t.precioEn ? Math.exp(-(f - t.precioEn) * 0.2) * Math.cos((f - t.precioEn) * 0.72) : 0;
      mover(t.e, t.x, y + mezcla(-520, 0, k) + hunde(i) * 0.3, (i ? 1.4 : -1.4) + mece + Math.sin(f * 0.07 + i * 2) * 0.8, 1 + golpe * 0.085);
      t.cifras.forEach((c, j) => {
        const para = t.precioEn - (t.cifras.length - 1 - j) * 1.6;
        const n = f < t.rueda ? "0" : f >= para ? c.dataset.n! : String((Number(c.dataset.n) + Math.round((f - para) * 1.4) + 700) % 10);
        if (c.textContent !== n) c.textContent = n;
        c.style.transform = f >= t.rueda && f < para ? `scaleY(${f % 2 ? 0.9 : 1.04})` : "none";
      });
    });
    for (const p of papelitos) {
      const u = f - p.t.precioEn;
      ver(p.e, u > 0 && u < 24);
      if (u <= 0 || u >= 24) continue;
      const [x, z] = [p.t.x + (sola ? 215 : 152) + Math.cos(p.r) * p.v * u * 0.92, y + 88 + Math.sin(p.r) * p.v * u + 0.52 * u * u];
      p.e.style.transform = `translate(${x - 10}px, ${z - 11}px) rotate(${p.g * u}deg) scaleY(${Math.cos(u * 0.5 + p.v).toFixed(2)}) scale(${1 - tramo(u, 17, 24)})`;
    }
  };
}
