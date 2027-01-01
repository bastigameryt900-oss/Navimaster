/**
 * Las etiquetas de los envases: qué es cada servicio, qué trae y cuánto cuesta. Los textos están en data/guion-letras.json
 * y los precios, en data/catalogo.json. Se ven iguales impresas en los envases (giros.py) y de cerca en el video (letras.html).
 */
import { acota, el, LOGO, mezcla, NOCHE, suave, tramo } from "/scripts/video/piezas.js";
import catalogo from "/data/catalogo.json" with { type: "json" };
import guion from "/data/guion-letras.json" with { type: "json" };

export const ANCHO = 960, ALTO = 1480;
export const SERVICIOS = Object.keys(guion.etiquetas);
export const pesos = (n) => "$" + String(n).replace(/\B(?=(\d{3})+$)/g, ".");
export const servicio = (id) => catalogo.servicios.find((s) => s.id === id);
/** Lo que se dice y lo que se lee, sin tildes ni signos, para emparejarlos. */
export const pelar = (t) => t.toLowerCase().normalize("NFD").replace(/[^a-z0-9ñ]/g, "");

/** El sello negro que en Chile llevan los alimentos, pero con lo bueno de cada servicio. */
export function sello(palabra) {
  const oct = (r) => Array.from({ length: 8 }, (_, i) => { const a = ((22.5 + 45 * i) * Math.PI) / 180; return `${(100 + r * Math.cos(a)).toFixed(1)},${(100 + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
  const letra = 'font-family="Anybody" font-weight="900" fill="#fff" text-anchor="middle"';
  return `<svg viewBox="0 0 200 200"><polygon points="${oct(95)}" fill="#0a0a0a"/><polygon points="${oct(87)}" fill="none" stroke="#fff" stroke-width="2.6"/><text ${letra} x="100" y="88" font-size="36">ALTO EN</text><text ${letra} x="100" y="130" font-size="38" textLength="${Math.min(150, palabra.length * 23)}" lengthAdjust="spacingAndGlyphs">${palabra}</text></svg>`;
}
/** Un código de barras de adorno, con la misma semilla que el de las cajas. */
export function barras(tinta = NOCHE) {
  let s = 20260101, x = 0, d = "";
  const azar = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  while (x < 95) { const b = 1 + Math.floor(azar() * 3), e = 1 + Math.floor(azar() * 2.4); d += `<rect x="${x}" width="${b}" height="44"/>`; x += b + e; }
  return `<svg class="barras" viewBox="0 0 ${x - 1} 44" preserveAspectRatio="none" fill="${tinta}">${d}</svg>`;
}

/** Estira la letra de un renglón hasta llenar el ancho; entre `min` y `max` por ciento. Devuelve si cupo. */
function estirar(e, ancho, min = 62, max = 128) {
  let a = min, b = max;
  const mide = (w) => ((e.style.fontStretch = `${w}%`), e.offsetWidth);
  if (mide(min) > ancho) return false;
  if (mide(max) > ancho) for (let i = 0; i < 11; i++) mide((a + b) / 2) > ancho ? (b = (a + b) / 2) : (a = (a + b) / 2);
  else a = max;
  mide(a);
  return true;
}

export class Ficha {
  constructor(padre, id) {
    const t = guion.etiquetas[id], s = servicio(id);
    Object.assign(this, { id, t });
    const iman = ([icono, color]) => `<span class="iman"><img class="sombra" src="/3d/iman-${icono}-${color}.webp"><img class="pieza" src="/3d/iman-${icono}-${color}.webp"></span>`;
    const hueco = (nombre, valor, clase = "") => `<div class="hueco ${clase}">${nombre && `<div class="previo">${nombre}</div>`}<div class="pegatina">${nombre && `<span>${nombre}</span>`}<b>${valor}</b></div></div>`;
    const palabras = (linea) => linea.split(" ").map((p, i, todas) => `<i class="palabra${i < todas.length - 1 ? " sigue" : ""}"><u></u>${p}</i>`).join(" ");
    const cuesta = t.hacemos && s.opciones.length ? "" : `<div class="raya"></div><div class="cuesta"><h3>¿Cuánto cuesta?</h3>${s.opciones.length ? `<div class="precios">${s.opciones.map((o) => hueco(o.nombre, pesos(o.precio))).join("")}</div><p class="nota">${t.nota}</p>` : `<div class="precios">${hueco("Precio", s.precioTexto, "solo")}<p class="nota">${t.nota}</p></div>`}</div>`;
    this.e = el("ficha", `
      <div class="arriba"><span>Información del servicio <b>${SERVICIOS.indexOf(id) + 1}/${SERVICIOS.length}</b></span><span class="firma">${LOGO}<span><b>aurora</b>studios</span></span></div>
      <div class="nombre"><h2>${t.nombre}</h2>${sello(t.sello)}</div>
      <div class="raya gorda"></div>
      <div class="es"><h3>¿Qué es?</h3><div class="lineas">${t.es.map((l) => `<span class="linea">${palabras(l)}</span>`).join("")}</div></div>
      <div class="raya"></div>
      ${t.trae ? `<div class="trae"><h3>¿Qué trae?</h3><ul>${t.trae.map(([i, c, texto]) => `<li>${iman([i, c])}<span class="renglon">${texto}</span></li>`).join("")}</ul></div>` : ""}
      ${t.hacemos ? `<div class="trae${s.opciones.length ? "" : " sin-precio"}"><h3>${s.opciones.length ? "¿Qué hacemos y cuánto cuesta?" : "¿Qué hacemos?"}</h3>${t.hacemos.map(([i, c, nombre, texto], k) => `<div class="obra">${iman([i, c])}<div><h4>${nombre}</h4><p>${texto}</p></div>${s.opciones.length ? hueco("", pesos(s.opciones[k].precio)) : ""}</div>`).join("")}${cuesta ? "" : `<p class="nota">${t.nota}</p>`}</div>` : ""}
      ${cuesta}
      <div class="raya"></div>
      <div class="abajo">${barras()}<p>Contenido neto: 1 ${{ web: "página web", apps: "app", bots: "bot", reels: "reel", video: "video", medida: "proyecto" }[id]}<br>aurorastudios.shop</p></div>
      <i class="laser"></i>`, padre);
    const q = (c) => [...this.e.querySelectorAll(c)];
    Object.assign(this, { palabras: q(".palabra"), imanes: q(".iman"), pegatinas: q(".pegatina"), laser: q(".laser")[0], filas: q("li, .obra") });
    // Los títulos llenan su espacio y «qué es» crece hasta donde alcance la etiqueta.
    const nombre = q(".nombre h2")[0];
    for (let n = 142; n > 60 && !estirar(nombre, 676, 60, 118); n -= 4) nombre.style.fontSize = `${n}px`;
    const lineas = q(".lineas")[0], libre = () => this.e.offsetHeight - 66 - [...this.e.children].reduce((a, x) => a + (x === this.laser ? 0 : x.offsetHeight), 0);
    const aire = 9 * (this.e.children.length - 2); // Entre una parte y otra queda al menos este espacio.
    for (let n = 156; n > 60; n -= 2) {
      lineas.style.fontSize = `${n}px`;
      if (libre() >= aire && q(".linea").map((l) => estirar(l, 864, 62, 126)).every(Boolean)) break;
    }
    for (const r of q(".renglon")) for (let n = 52; n > 36 && r.offsetWidth > 756; n--) r.style.fontSize = `${n - 1}px`;
    for (const h of q(".obra h4")) estirar(h, h.parentElement.offsetWidth, 62, 104);
    for (const p of this.pegatinas) estirar(p.querySelector("b"), p.offsetWidth - (p.closest(".obra") ? 36 : 48), 62, 112);
    this.pinta(1e6, {});
  }

  /** Cuándo pasa cada cosa: la voz dice las palabras de «qué es», y las marcas del guion, lo demás. En cuadros de la escena. */
  sincronizar(escena) {
    const dichas = escena.palabras.map((p) => [pelar(p.t), p.en - escena.desde]);
    let j = 0;
    this.cuando = { palabras: this.palabras.map((p) => {
      const i = dichas.findIndex(([t], k) => k >= j && t === pelar(p.textContent));
      if (i < 0) throw new Error(`${this.id}: «${p.textContent}» no se dice`);
      j = i + 1;
      return dichas[i][1];
    }) };
    this.t.marcas.forEach((m, i) => m && (this.cuando[m] = escena.marcas[i].en - escena.desde));
    return this.cuando;
  }

  /** `f`: el cuadro de la escena. Con un número enorme y sin tiempos, todo puesto; con uno negativo, sin nada. */
  pinta(f, { laser } = {}) {
    const c = this.cuando, en = (k) => (c ? (c[k] ?? 1e9) : 0);
    this.palabras.forEach((p, i) => (p.firstChild.style.transform = `scaleX(${suave(tramo(f, (c ? c.palabras[i] : 0) - 2, (c ? c.palabras[i] : 0) + 5))})`));
    this.imanes.forEach((e, i) => {
      const n = f - en(`${this.t.trae ? "trae" : "hacemos"}-${i}`) + 3, [sombra, pieza] = e.children, cae = tramo(n, 0, 5), h = (1 - cae * cae) * 1;
      e.style.setProperty("--va", 0);
      pieza.style.visibility = sombra.style.visibility = n >= 0 ? "visible" : "hidden";
      const rebota = n > 5 ? 0.12 * Math.exp(-(n - 5) / 4) * Math.abs(Math.sin((n - 5) / 2.2)) : 0;
      pieza.style.transform = `translateY(${-70 * h}px) rotate(${mezcla(-28, [-4, 5, -3][i % 3], cae)}deg) scale(${1 + 1.5 * h + rebota})`;
      sombra.style.transform = `translate(${6 + 40 * h}px,${8 + 80 * h}px) scale(${1 + 0.9 * h})`;
      sombra.style.opacity = 0.34 * (1 - 0.75 * h);
    });
    this.pegatinas.forEach((e, i) => {
      const n = f - en(`precio-${i}`) + 4, cae = tramo(n, 0, 5), h = 1 - cae * cae;
      e.style.visibility = n >= 0 ? "visible" : "hidden";
      const queda = [-2.2, 1.6][i % 2], tiembla = n > 5 ? Math.exp(-(n - 5) / 3) * Math.sin((n - 5) * 1.5) * 1.6 : 0;
      e.style.transform = `rotate(${queda + tiembla + 14 * h}deg) scale(${1 + 1.1 * h + (n > 5 ? 0.05 * Math.exp(-(n - 5) / 2.4) : 0)})`;
      e.style.opacity = tramo(n, 0, 2);
    });
    const l = laser ?? -1;
    this.laser.style.visibility = l >= 0 && l <= 1 ? "visible" : "hidden";
    this.laser.style.top = `${mezcla(20, ALTO - 20, acota(l))}px`;
  }
}
