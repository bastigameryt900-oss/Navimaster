/**
 * La señalética de «En caso de…»: letreros de esmalte atornillados a un muro, la persona de los pictogramas
 * y las palabras que se encienden con la voz.
 * Como en todos los videos, nada tiene reloj propio: cada pieza se pinta para el cuadro que se le pida.
 */
import { acota, BLANCO, COLORES as C, el, llega, mezcla, muelle, NOCHE, titulo, tramo } from "./piezas.js";

/** Un golpecito que se apaga. */
export const pulso = (n, cuando, vida = 2.6) => (n >= cuando ? Math.exp(-(n - cuando) / vida) : 0);
/** Un temblor que se apaga, para lo que queda vibrando. */
export const tiembla = (n, cuando, vida = 5, ritmo = 1.9) => (n >= cuando ? Math.exp(-(n - cuando) / vida) * Math.cos((n - cuando) * ritmo) : 0);
export const ver = (e, si) => (e.style.display = si ? "" : "none");
const grados = Math.PI / 180;
/** Cuánto corre la sombra por cada píxel que algo se despega del muro: el mismo sol de la caja de emergencia. */
const SOL = [0.74, 1.17];

// ---------- los letreros ----------
/** Dónde está mirando la cámara: con eso se mueve el brillo del esmalte. */
export const mirada = { x: 540, y: 960, s: 1 };
/**
 * Un letrero centrado en (x, y). `forma` puede ser "rect", "disco", o los puntos de un polígono en porcentajes.
 * `pon()` lo mueve: dx, dy y dz (cuánto se despega), giros y tamaño; la sombra lo sigue sola.
 */
export class Placa {
  constructor(padre, { x, y, w, h, color = BLANCO, tinta = NOCHE, filete = tinta, borde = 12, margen = 20, r = 56, grosor = 24, tornillos = true, forma = "rect", eje = "50% 50%", clase = "" }) {
    Object.assign(this, { x, y, w, h, grosor });
    // Dónde está la bisagra, en píxeles: con eso se sabe cuánto se hundiría en el muro al girar.
    this.bisagra = eje.split(" ").map((v, i) => (v.endsWith("%") ? (parseFloat(v) / 100) * [w, h][i] : parseFloat(v)));
    const radio = forma === "disco" ? "50%" : `${r}px`, corte = Array.isArray(forma) ? `polygon(${forma.map(([a, b]) => `${a}% ${b}%`).join(",")})` : "";
    this.e = el(`placa ${clase}`, "", padre);
    Object.assign(this.e.style, { left: `${x - w / 2}px`, top: `${y - h / 2}px`, width: `${w}px`, height: `${h}px` });
    const capa = (clase_, donde) => {
      const c = el(clase_, "", donde);
      c.style.borderRadius = radio;
      c.style.clipPath = corte;
      return c;
    };
    this.sombra = el("placa__sombra", "", this.e);
    capa("placa__tapa", this.sombra);
    this.cuerpo = el("placa__cuerpo", "", this.e);
    this.cuerpo.style.transformOrigin = this.sombra.style.transformOrigin = eje;
    for (let i = 0; i < 4; i++) {
      const c = capa("placa__canto", this.cuerpo);
      c.style.background = `color-mix(in oklab, ${color}, #000 ${34 - i * 4}%)`;
      c.style.transform = `translateZ(${(grosor * i) / 4}px)`;
    }
    this.cara = capa("placa__cara", this.cuerpo);
    Object.assign(this.cara.style, { background: color, color: tinta, transform: `translateZ(${grosor}px)` });
    if (borde && !corte) {
      const f = el("placa__filete", "", this.cara);
      Object.assign(f.style, { inset: `${margen}px`, borderRadius: forma === "disco" ? "50%" : `${Math.max(8, r - margen)}px`, boxShadow: `inset 0 0 0 ${borde}px ${filete}` });
    }
    this.brillo = el("placa__brillo", "", this.cara);
    if (tornillos) {
      const m = margen + borde + 26;
      for (const [i, [a, b]] of (Array.isArray(tornillos) ? tornillos : [[m, m], [w - m, m], [m, h - m], [w - m, h - m]]).entries()) {
        const t = el("tornillo", "", this.cara);
        Object.assign(t.style, { left: `${a}px`, top: `${b}px`, transform: `rotate(${(i * 67 + x) % 90}deg)` });
      }
    }
    this.pon();
  }
  /** Un dibujo SVG del tamaño de la cara. */
  dibujo(html = "", { arriba = false } = {}) {
    const d = el("placa__dibujo", `<svg viewBox="0 0 ${this.w} ${this.h}">${html}</svg>`);
    arriba ? this.cara.append(d) : this.cara.insertBefore(d, this.brillo);
    return d.firstChild;
  }
  pon({ dx = 0, dy = 0, dz = 0, gira = 0, rx = 0, ry = 0, k = 1, si = true } = {}) {
    ver(this.e, si);
    if (!si) return;
    // Nada atraviesa el muro: lo que gira se despega lo justo.
    const [bx, by] = this.bisagra, [sy, sx] = [Math.sin(ry * grados), Math.sin(rx * grados)];
    dz += Math.max(0, sy > 0 ? (this.w - bx) * sy : bx * -sy) + Math.max(0, sx > 0 ? by * sx : (this.h - by) * -sx);
    const alto = this.grosor + 12 + dz;
    this.cuerpo.style.transform = `translate3d(${dx}px,${dy}px,${dz + 8}px) rotate(${gira}deg) rotateX(${rx}deg) rotateY(${ry}deg) scale(${k})`;
    Object.assign(this.sombra.style, {
      transform: `translate(${dx + alto * SOL[0]}px,${dy + alto * SOL[1]}px) rotate(${gira}deg) scale(${k * Math.max(0.03, Math.abs(Math.cos(ry * grados)))},${k * Math.max(0.03, Math.abs(Math.cos(rx * grados)))})`,
      filter: `blur(${(2.5 + alto * 0.085).toFixed(1)}px)`, opacity: 0.44 / (1 + Math.max(0, dz) / 420),
    });
    // El reflejo del esmalte corre cuando la cámara pasa o el letrero se ladea.
    const donde = ((this.x + dx - mirada.x) * mirada.s) / 1080 + 0.5 + ry / 60 + gira / 90;
    this.brillo.style.backgroundPosition = `${(donde * 100).toFixed(1)}% 0`;
  }
  /** Cae desde arriba, se clava y queda vibrando. `f` son los cuadros desde que toca. */
  cae(f, { desde = -760, lado = 1, gira = 9 } = {}) {
    const c = tramo(f, -7, 0), k = 1 - c * c;
    this.pon({ si: f > -7, dy: desde * k, dz: 260 * k, gira: gira * lado * k + 2.2 * lado * tiembla(f, 0, 3.4, 1.5), rx: 5 * tiembla(f, 0, 4, 1.2) });
  }
  /** Gira sobre su alto hasta quedar de frente. */
  voltea(f, { lado = 1, desde = 100 } = {}) {
    const a = muelle(f, 2.0, 0.5);
    this.pon({ si: f > 0, ry: desde * lado * (1 - a), k: mezcla(0.8, 1, llega(tramo(f, 0, 8))) });
  }
  /** Se abre como una tapa, con la bisagra arriba. */
  abre(f) {
    const a = muelle(f, 2.3, 0.48);
    this.pon({ si: f > 0, rx: 96 * (1 - a) });
  }
  /** Llega de un lado y se pasa un poco antes de quedarse. */
  desliza(f, { dx = 900, dy = 0, gira = 0 } = {}) {
    const a = muelle(f, 2.2, 0.62);
    this.pon({ si: f > 0, dx: dx * (1 - a), dy: dy * (1 - a), gira: gira * (1 - a), dz: 60 * (1 - Math.min(1, a)) });
  }
  /** Aparece creciendo desde su centro. */
  brota(f, { gira = -14 } = {}) {
    const a = muelle(f, 2.7, 0.5);
    this.pon({ si: f > 0, k: Math.max(0.01, a), gira: gira * (1 - a), dz: 90 * (1 - Math.min(1, a)) });
  }
}

/** Un teléfono de frente, hecho como los letreros: tiene canto, sombra y brillo, y se mueve igual. En `.pantalla` va lo que muestra. */
export function telefono(padre, { w = 480, h = 860, fondo = BLANCO, ...mas }) {
  const p = new Placa(padre, { w, h, color: "#161b3d", r: w * 0.17, borde: 0, tornillos: false, grosor: 32, ...mas });
  p.pantalla = el("pantalla", "", p.cara);
  Object.assign(p.pantalla.style, { inset: `${w * 0.036}px`, borderRadius: `${w * 0.137}px`, background: fondo });
  p.cara.append(p.brillo);
  return p;
}

/**
 * Las palabras de una frase, en líneas que se estiran hasta medir lo mismo. Las que faltan por decir se ven apenas,
 * y cada una se enciende cuando suena. `cuando` son los cuadros de cada palabra; `fuertes`, las que van en el color de acento.
 */
export class Leyenda {
  constructor(padre, lineas, cuando, { x = 60, y = 50, ancho = 760, alto = 92, tope = 124, tinta, acento, fuertes = [], apagada = 0.24, aire = 1.0 } = {}) {
    this.t = titulo(padre, lineas, { x, y, ancho, alto, tope });
    Object.assign(this.t.t.style, { lineHeight: aire, color: tinta ?? "inherit" });
    Object.assign(this, { cuando, apagada });
    if (this.t.palabras.length !== cuando.length) throw new Error(`«${lineas.join(" ")}» tiene ${this.t.palabras.length} palabras y la voz dice ${cuando.length}.`);
    if (acento) fuertes.forEach((i) => (this.t.palabras[i].style.color = acento));
  }
  pinta(n) {
    this.t.palabras.forEach((p, i) => {
      const f = n - this.cuando[i] + 1, m = tramo(f, 0, 3);
      p.style.opacity = mezcla(this.apagada, 1, m);
      p.style.transform = m > 0 ? `translateY(${-0.07 * pulso(f, 0, 3.4)}em) scale(${1 + 0.12 * pulso(f, 0, 3.4)})` : "";
    });
  }
}

// ---------- la persona de los pictogramas ----------
/**
 * Las posturas. Los ángulos parten de colgar derecho y crecen hacia adelante (la derecha):
 * tor, el torso; h y c, hombro y codo de cada brazo; p y r, muslo y rodilla de cada pierna.
 * `ancho` es 1 de frente y cerca de 0 de perfil.
 */
export const POSES = {
  pie: { tor: 0, h1: -11, c1: 3, h2: 11, c2: -3, p1: -4, r1: -2, p2: 4, r2: 2, ancho: 1 },
  presenta: { tor: -3, h1: -38, c1: 62, h2: 128, c2: 14, p1: -9, r1: 0, p2: 8, r2: 2, ancho: 0.9 },
  celebra: { tor: 0, h1: -152, c1: -14, h2: 152, c2: 14, p1: -15, r1: -4, p2: 15, r2: 4, ancho: 1 },
  salta: { tor: 7, h1: -128, c1: -22, h2: 142, c2: 10, p1: -38, r1: 52, p2: 46, r2: 84, ancho: 0.7 },
  empuja: { tor: 24, h1: 84, c1: 8, h2: 98, c2: -6, p1: -34, r1: 6, p2: 26, r2: 42, ancho: 0.3 },
  golpea: { tor: 16, h1: 30, c1: 78, h2: 92, c2: 0, p1: -42, r1: 30, p2: 50, r2: 92, ancho: 0.45 },
  busca: { tor: 14, h1: 46, c1: 66, h2: 74, c2: 24, p1: -20, r1: 8, p2: 20, r2: 22, ancho: 0.45 },
  piensa: { tor: -4, h1: 22, c1: 72, h2: 30, c2: 118, p1: -7, r1: 0, p2: 6, r2: 4, ancho: 0.8 },
  cansa: { tor: 34, h1: 34, c1: 4, h2: 46, c2: 6, p1: -10, r1: 10, p2: 16, r2: 26, ancho: 0.35 },
  tira: { tor: -10, h1: 138, c1: 14, h2: 152, c2: 8, p1: -6, r1: 8, p2: 22, r2: 30, ancho: 0.4 },
  cae: { tor: -42, h1: -100, c1: -30, h2: 120, c2: 24, p1: 58, r1: 24, p2: 92, r2: 36, ancho: 0.5 },
  graba: { tor: 3, h1: 58, c1: 62, h2: 62, c2: 74, p1: -14, r1: 0, p2: 14, r2: 6, ancho: 0.45 },
  fono: { tor: 4, h1: -14, c1: 10, h2: 34, c2: 108, p1: -5, r1: 0, p2: 6, r2: 4, ancho: 0.75 },
  hola: { tor: 2, h1: -14, c1: 4, h2: 146, c2: 22, p1: -6, r1: -2, p2: 6, r2: 2, ancho: 1 },
  carga: { tor: 0, h1: -166, c1: 10, h2: 166, c2: -10, p1: -7, r1: -2, p2: 7, r2: 2, ancho: 1 },
  protege: { tor: 0, h1: -74, c1: -12, h2: 74, c2: 12, p1: -17, r1: -4, p2: 17, r2: 4, ancho: 1 },
  sienta: { tor: -3, h1: 30, c1: 52, h2: 36, c2: 46, p1: 84, r1: 86, p2: 88, r2: 84, ancho: 0.35 },
};
/** La misma postura o paso, con los dos brazos arriba, llevando algo. */
export const alzando = (pose) => ({ ...pose, tor: pose.tor * 0.4, h1: 168, c1: 8, h2: 190, c2: -8 });
export const entre = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + (b[k] - a[k]) * t]));
/** Un paso de carrera: una vuelta entera de `f` (en radianes) son dos zancadas. */
export function corre(f, { inclina = 13, abre = 46 } = {}) {
  const pierna = (q) => [abre * Math.sin(q) + 8, 14 + 82 * Math.max(0, Math.cos(q)) ** 1.1];
  const [p1, r1] = pierna(f), [p2, r2] = pierna(f + Math.PI);
  return { tor: inclina, h1: -52 * Math.sin(f) + 6, c1: 84, h2: 52 * Math.sin(f) + 6, c2: 84, p1, r1, p2, r2, ancho: 0.32, alza: 11 * Math.max(0, Math.sin(2 * f + 0.9)) };
}
export function camina(f, { abre = 25, inclina = 3 } = {}) {
  const pierna = (q) => [abre * Math.sin(q) + 1, 4 + 40 * Math.max(0, Math.cos(q)) ** 1.4];
  const [p1, r1] = pierna(f), [p2, r2] = pierna(f + Math.PI);
  return { tor: inclina, h1: -24 * Math.sin(f), c1: 16, h2: 24 * Math.sin(f), c2: 16, p1, r1, p2, r2, ancho: 0.42 };
}
/** Bailes, para `f` en pulsos. */
export function baila(f, paso = 0) {
  const t = f * Math.PI, s = Math.sin(t), b = Math.abs(Math.sin(t));
  if (paso === 1) return { tor: 9 * s, h1: -96 - 54 * s, c1: -28, h2: 96 - 54 * s, c2: 28, p1: -16 + 9 * s, r1: -10 - 16 * Math.max(0, s), p2: 16 + 9 * s, r2: 10 + 16 * Math.max(0, -s), ancho: 1, alza: 8 * b };
  if (paso === 2) return { tor: -7 * s, h1: -150 + 20 * s, c1: -20 - 24 * b, h2: 150 + 20 * s, c2: 20 + 24 * b, p1: -24 * b - 4, r1: -34 * b, p2: 24 * b + 4, r2: 34 * b, ancho: 1, alza: 16 * (1 - b) };
  return { tor: 6 * s, h1: -42 + 66 * s, c1: -74, h2: 42 + 66 * s, c2: 74, p1: -12 - 9 * s, r1: -22 * Math.max(0, s), p2: 12 - 9 * s, r2: 22 * Math.max(0, -s), ancho: 1, alza: 10 * b };
}

const SVG = "http://www.w3.org/2000/svg";
const nodo = (tipo, atributos = {}, padre) => {
  const e = document.createElementNS(SVG, tipo);
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
  padre?.append(e);
  return e;
};
export { nodo };
/**
 * Mide unas 200 unidades de alto. Con `orla`, lleva un borde claro alrededor, como un adhesivo recortado.
 * Con `robot`, el mismo cuerpo lleva cabeza cuadrada, antena y pantalla: `ojos` es su color encendido.
 */
export class Persona {
  constructor(padre, { color = NOCHE, orla = 0, colorOrla = BLANCO, robot = false, ojos = C.amarillo } = {}) {
    this.g = nodo("g", {}, padre);
    const capa = (tinta, mas) => {
      const g = nodo("g", { fill: tinta, stroke: tinta, "stroke-linecap": "round", "stroke-linejoin": "round" }, this.g);
      const trazo = (ancho) => nodo("path", { fill: "none", "stroke-width": ancho + mas * 2 }, g);
      return { b1: trazo(13.5), p1: trazo(17.5), p2: trazo(17.5), torso: nodo("path", { "stroke-width": 18 + mas * 2 }, g), cabeza: nodo("circle", { r: 16.5 + mas, stroke: "none" }, g), b2: trazo(13.5), g };
    };
    this.capas = [...(orla ? [capa(colorOrla, orla)] : []), capa(color, 0)];
    if (robot) {
      this.capas.forEach((c, i) => {
        c.cabeza.style.display = "none";
        const q = i || !orla ? 0 : orla, tinta = i || !orla ? color : colorOrla;
        c.testa = nodo("g", { stroke: "none" }, c.g);
        c.testa.innerHTML = `<path d="M0 -22V-40" stroke="${tinta}" stroke-width="${6 + q * 2}"/><circle cy="-43" r="${7 + q}" fill="${q ? tinta : ojos}"/><rect x="${-27 - q}" y="${-22 - q}" width="${54 + q * 2}" height="${44 + q * 2}" rx="${14 + q}" fill="${tinta}"/>` + (q ? "" : `<rect x="-20" y="-13" width="40" height="25" rx="8" fill="#0b0d1c"/><g class="ojos" fill="${ojos}"><path d="M-13.5 4a5.5 5.5 0 0 1 11 0z"/><path d="M2.5 4a5.5 5.5 0 0 1 11 0z"/></g>`);
      });
      this.ojos = this.capas.at(-1).testa.querySelector(".ojos");
    }
  }
  color(c) {
    const g = this.capas.at(-1).g;
    g.setAttribute("fill", c);
    g.setAttribute("stroke", c);
  }
  /** La deja parada en (x, y), `k` veces su tamaño. Devuelve dónde quedan sus manos y su cabeza, en las mismas coordenadas. */
  pon(pose, { x = 0, y = 0, k = 1, espejo = false, gira = 0, si = true } = {}) {
    this.g.style.display = si ? "" : "none";
    const { tor, h1, c1, h2, c2, p1, r1, p2, r2, ancho = 1, alza = 0, suelta = false } = pose;
    const va = ([a, b], ang, largo) => [a + Math.sin(ang * grados) * largo, b + Math.cos(ang * grados) * largo];
    const cadera = [0, 0], up = (d, l) => [Math.sin(tor * grados) * l + Math.cos(tor * grados) * d, -Math.cos(tor * grados) * l + Math.sin(tor * grados) * d];
    const hc = mezcla(2.5, 8, ancho), hs = mezcla(4, 18.5, ancho);
    const [ca, cb] = [[cadera[0] - hc, 0], [cadera[0] + hc, 0]];
    const rod1 = va(ca, p1, 44), pie1 = va(rod1, p1 - r1, 44), rod2 = va(cb, p2, 44), pie2 = va(rod2, p2 - r2, 44);
    const [sa, sb] = [up(-hs, 51), up(hs, 51)], cod1 = va(sa, h1, 32), man1 = va(cod1, h1 + c1, 32), cod2 = va(sb, h2, 32), man2 = va(cod2, h2 + c2, 32), cabeza = up(0, 84);
    // Siempre pisa: el pie más bajo queda en el suelo, salvo que vaya por el aire.
    const piso = (suelta ? 88 : Math.max(pie1[1], pie2[1], rod1[1], rod2[1])) + 8.75 + alza;
    const d = (...pts) => `M${pts.map(([a, b]) => `${a.toFixed(2)} ${(b - piso).toFixed(2)}`).join("L")}`;
    for (const c of this.capas) {
      c.p1.setAttribute("d", d(ca, rod1, pie1));
      c.p2.setAttribute("d", d(cb, rod2, pie2));
      c.torso.setAttribute("d", `${d(up(-hs * 0.9, 50), up(hs * 0.9, 50), up(hc * 1.0, 2), up(-hc * 1.0, 2))}Z`);
      c.b1.setAttribute("d", d(sa, cod1, man1));
      c.b2.setAttribute("d", d(sb, cod2, man2));
      c.cabeza.setAttribute("cx", cabeza[0].toFixed(2));
      c.cabeza.setAttribute("cy", (cabeza[1] - piso).toFixed(2));
      c.testa?.setAttribute("transform", `translate(${(cabeza[0] * 1.02).toFixed(2)} ${(cabeza[1] * 1.02 - piso).toFixed(2)}) rotate(${tor.toFixed(2)})`);
    }
    const s = espejo ? -1 : 1;
    this.g.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${gira}) scale(${s * k} ${k})`);
    const fuera = ([a, b]) => {
      const [u, v] = [a * s * k, (b - piso) * k], [q, w] = [Math.cos(gira * grados), Math.sin(gira * grados)];
      return { x: x + u * q - v * w, y: y + u * w + v * q };
    };
    return { man1: fuera(man1), man2: fuera(man2), cabeza: fuera(cabeza), cadera: fuera([0, 0]), hombro: fuera(up(0, 51)) };
  }
}

// ---------- dibujos sueltos ----------
/** Pictogramas llenos, en un cuadro de 100 × 100. `a` es la tinta y `b`, el color de lo calado. */
export const PICTO = {
  corazon: (a) => `<path fill="${a}" d="M50 88C20 66 8 50 8 33 8 20 18 11 29 11c9 0 16 5 21 13 5-8 12-13 21-13 11 0 21 9 21 22 0 17-12 33-42 55z"/>`,
  comenta: (a, b) => `<path fill="${a}" d="M22 12h56c9 0 16 7 16 16v30c0 9-7 16-16 16H46L26 92V74h-4C13 74 6 67 6 58V28c0-9 7-16 16-16z"/><g fill="${b}"><circle cx="30" cy="43" r="6.5"/><circle cx="50" cy="43" r="6.5"/><circle cx="70" cy="43" r="6.5"/></g>`,
  comparte: (a) => `<path fill="${a}" stroke="${a}" stroke-width="8" stroke-linejoin="round" d="M56 16 92 47 56 78V60C34 60 20 68 10 84 12 56 28 36 56 34z"/>`,
  sube: (a) => `<path fill="${a}" d="M50 6 88 46H65v32H35V46H12zM20 86h60v10H20z"/>`,
  tienda: (a, b) => `<path fill="${a}" d="M14 12h72l8 26v8H6v-8zM12 52h76v40H12z"/><path fill="${b}" d="M54 60h22v32H54zM22 60h22v16H22z"/>`,
  calendario: (a, b) => `<path fill="${a}" d="M24 8h10v10h32V8h10v10h6c6 0 10 4 10 10v54c0 6-4 10-10 10H18c-6 0-10-4-10-10V28c0-6 4-10 10-10h6z"/><path fill="${b}" d="M18 40h64v42H18z"/><path fill="none" stroke="${a}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" d="m36 61 10 10 19-20"/>`,
  carro: (a) => `<path fill="none" stroke="${a}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" d="M8 16h14l12 48h42l11-34H28"/><circle fill="${a}" cx="40" cy="83" r="9"/><circle fill="${a}" cx="70" cy="83" r="9"/>`,
  campana: (a) => `<path fill="${a}" d="M50 8c4 0 7 3 7 7 14 3 21 14 21 28v18l10 14v5H12v-5l10-14V43c0-14 7-25 21-28 0-4 3-7 7-7zM38 85h24c0 7-5 11-12 11s-12-4-12-11z"/>`,
  pin: (a, b) => `<path fill="${a}" d="M50 4c19 0 33 14 33 32 0 22-22 40-33 60C39 76 17 58 17 36 17 18 31 4 50 4z"/><circle fill="${b}" cx="50" cy="36" r="13"/>`,
  carta: (a, b) => `<rect fill="${a}" x="6" y="18" width="88" height="64" rx="10"/><path fill="none" stroke="${b}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" d="m18 32 32 24 32-24"/>`,
  tabla: (a, b) => `<rect fill="${a}" x="8" y="12" width="84" height="76" rx="10"/><path stroke="${b}" stroke-width="7" d="M8 36h84M8 60h84M38 36v52M65 36v52"/>`,
  caja: (a, b) => `<path fill="${a}" d="M14 30 24 10h52l10 20v52c0 5-3 8-8 8H22c-5 0-8-3-8-8z"/><path fill="${b}" d="M42 30h16v22H42z"/>`,
  rayo: (a) => `<path fill="${a}" d="M60 4 18 56h26l-8 40 46-56H54z"/>`,
  musica: (a) => `<path fill="${a}" d="M36 14 88 6v62c0 9-8 15-17 15s-15-5-15-12 7-13 16-13c2 0 3 0 5 1V29l-30 5v43c0 9-8 15-17 15s-15-5-15-12 7-13 16-13c2 0 3 0 5 1z"/>`,
  estrella: (a) => `<path fill="${a}" stroke="${a}" stroke-width="6" stroke-linejoin="round" d="m50 10 12.4 25.6 28.1 3.9-20.5 19.5 5 27.9L50 73.4 25 86.9l5-27.9L9.5 39.5l28.1-3.9z"/>`,
  visto: (a) => `<path fill="none" stroke="${a}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" d="m16 54 23 23 45-50"/>`,
  ampolleta: (a, b) => `<path fill="${a}" d="M50 4c19 0 33 14 33 32 0 13-7 21-13 28-3 4-5 7-5 12H35c0-5-2-8-5-12-6-7-13-15-13-28C17 18 31 4 50 4z"/><path fill="${b}" d="M35 80h30v7c0 5-4 9-9 9H44c-5 0-9-4-9-9z"/>`,
  candado: (a, b) => `<path fill="none" stroke="${a}" stroke-width="11" d="M29 46V32c0-12 9-21 21-21s21 9 21 21v14"/><rect fill="${a}" x="17" y="44" width="66" height="48" rx="10"/><circle fill="${b}" cx="50" cy="66" r="8"/>`,
  escudo: (a, b) => `<path fill="${a}" d="M50 4 90 18v28c0 26-16 42-40 51C26 88 10 72 10 46V18z"/><path fill="none" stroke="${b}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" d="m32 48 13 14 24-27"/>`,
  juega: (a) => `<path fill="${a}" stroke="${a}" stroke-width="12" stroke-linejoin="round" d="M28 16v68l56-34z"/>`,
};
/** Un pictograma dentro de un dibujo: centrado en (x, y) y de `t` píxeles. */
export const picto = (cual, x, y, t, a, b = BLANCO, extra = "") => `<g ${extra} transform="translate(${x - t / 2} ${y - t / 2}) scale(${t / 100})">${PICTO[cual](a, b)}</g>`;

/** El globo de un mensaje, con la punta abajo a la izquierda o a la derecha. Centrado en su punta, para que crezca desde ahí. */
export function globo(texto, { fondo = BLANCO, tinta = NOCHE, derecha = false, talla = 62 } = {}) {
  const e = el(`globo${derecha ? " globo--der" : ""}`, `<span>${texto}</span>`);
  Object.assign(e.style, { background: fondo, color: tinta, fontSize: `${talla}px` });
  return e;
}

/** El aro rojo con la barra: «prohibido». Se dibuja entero en `t` (de 0 a 1). */
export const PROHIBIDO = (r, grosor, color = C.rojo) => `<circle r="${r}" fill="none" stroke="${color}" stroke-width="${grosor}"/><path d="M${-r * 0.707} ${-r * 0.707}L${r * 0.707} ${r * 0.707}" stroke="${color}" stroke-width="${grosor}" fill="none"/>`;

/** Unas tijeras abiertas `abre` grados, con el eje en el origen y las puntas hacia arriba: miden unas 200 unidades. */
export const TIJERAS = (abre, mango = C.rojo, hoja = "#c9d0e0") => [1, -1].map((s) => `<g transform="rotate(${s * abre}) scale(${s} 1)"><path fill="${s > 0 ? hoja : "#e6eaf3"}" d="M-12 14L-5 -116Q4 -128 12 -112L16 8Q4 30 -12 14z"/><path fill="none" stroke="${mango}" stroke-width="17" stroke-linecap="round" d="M2 4L-14 40"/><ellipse cx="-26" cy="70" rx="23" ry="32" transform="rotate(16 -26 70)" fill="none" stroke="${mango}" stroke-width="17"/></g>`).join("") + `<circle r="8" fill="${NOCHE}"/>`;

// ---------- los precios ----------
/**
 * Un letrero de precio colgado de dos cadenas: cae, se balancea, y las cifras ruedan hasta quedar en su lugar cuando la voz las dice.
 */
export class Precio {
  /** Con `cuelga`, no baja de arriba: estaba doblado detrás del letrero anterior y se despliega desde su borde. */
  constructor(padre, { x, y, w = 900, h = 410, etiqueta, precio, color = BLANCO, tinta = NOCHE, acento = C.rojo, filete = tinta, altoEtiqueta = 74, tallas, cuelga = false, cuando = [] }) {
    this.cuando = cuando;
    this.cuelga = cuelga;
    this.soga = cuelga ? 104 : 1500;
    this.p = new Placa(padre, { x, y, w, h, color, tinta, filete, borde: 9, margen: 17, r: 46, eje: `50% ${cuelga ? -50 : -this.soga}px`, tornillos: [[74, 52], [w - 74, 52]] });
    for (const a of [74, w - 74]) {
      const c = el("cadena", "", this.p.cuerpo);
      Object.assign(c.style, { left: `${a - 15}px`, top: `${50 - this.soga}px`, height: `${this.soga}px`, transform: `translateZ(${this.p.grosor + 1}px)` });
    }
    this.etiqueta = titulo(this.p.cara, etiqueta, { x: 110, y: 42, ancho: w - 220, alto: altoEtiqueta, tope: 112, tallas });
    this.etiqueta.t.style.left = `${(w - this.etiqueta.t.offsetWidth) / 2}px`;
    const b = el("cifras", [...precio].map((s) => (/\d/.test(s) ? `<span class="rodillo"><span>${Array.from({ length: 30 }, (_, i) => `<i>${(Number(s) + 1 + i) % 10}</i>`).join("")}</span></span>` : `<b>${s}</b>`)).join(""), this.p.cara);
    const arriba = 42 + this.etiqueta.alto + 4, queda = h - arriba - 32;
    Object.assign(b.style, { color: acento, top: `${arriba}px`, height: `${queda}px`, fontSize: `${queda * 1.14}px`, lineHeight: `${queda}px`, left: "50%" });
    for (let v = 140; v > 50; v -= 2) {
      b.style.fontStretch = `${v}%`;
      if (b.offsetWidth <= w - 150) break;
    }
    b.style.marginLeft = `${-b.offsetWidth / 2}px`;
    this.cifras = b;
    this.rodillos = [...b.querySelectorAll(".rodillo > span")];
    this.queda = queda;
  }
  /** `llega_` es cuando cae y `dicho`, cuando la voz dice el precio. */
  pinta(n, llega_, dicho, lado = 1) {
    const f = n - llega_, a = muelle(f, this.cuelga ? 1.9 : 1.45, 0.5), mece = lado * (3.4 * Math.exp(-Math.max(0, f) / 15) * Math.cos(f / 4.6) + 0.35 * Math.sin(n / 13 + lado));
    this.p.pon({ si: f > 0, dy: (this.cuelga ? -(this.p.h + 40) : -1500) * (1 - a), gira: mece * (this.cuelga ? 0.8 : 1), dz: this.cuelga ? 4 : 40, rx: this.cuelga ? 50 * (1 - Math.min(1, a)) : 0 });
    this.rodillos.forEach((r, i) => {
      // Ruedan sueltas y se van clavando de izquierda a derecha.
      const fin = dicho + 4 + i * 1.6, t = acota((n - fin + 16) / 16), resta = n < fin - 16 ? 20 + (((fin - 16 - n) * 0.5) % 10) : 20 * (1 - llega(t));
      r.style.transform = `translateY(${-(29 - Math.min(29, resta)) * this.queda}px)`;
    });
    this.etiqueta.palabras.forEach((e, i) => (e.style.opacity = this.cuando[i] === undefined ? 1 : mezcla(0.24, 1, tramo(n, this.cuando[i] - 1, this.cuando[i] + 2))));
    this.cifras.style.transform = `scale(${1 + 0.1 * pulso(n, dicho + 4 + this.rodillos.length * 1.6, 3.4)})`;
  }
}

// ---------- lo que se dice, en su letrero ----------
/**
 * El letrero de una frase, debajo de su señal: se abre cuando parte la frase y enciende cada palabra a su tiempo.
 * `desde` es la primera palabra de la escena que lleva. Su canto de arriba sirve para pararse encima.
 */
export class Cartel {
  constructor(t, x, { y = 1268, w = 920, h = 252, color = NOCHE, tinta = BLANCO, acento = C.amarillo, filete = tinta, lineas, desde, fuertes = [], alto, palabras = t.es, antes = 9, ...mas }) {
    const cuantas = lineas.join(" ").split(" ").length, cuando = palabras.slice(desde, desde + cuantas);
    this.p = new Placa(t.cosas, { x, y, w, h, color, tinta, filete, borde: 9, margen: 16, r: 44, eje: "50% 0%", tornillos: [[50, 50], [w - 50, 50], [50, h - 50], [w - 50, h - 50]], ...mas });
    const dispo = h - 72;
    this.l = new Leyenda(this.p.cara, lineas, cuando, { x: 84, y: 36, ancho: w - 168, alto: alto ?? Math.min(150, dispo / lineas.length / 0.98), tope: 122, acento, fuertes });
    this.l.t.t.style.top = `${36 + (dispo - this.l.t.alto) / 2 - 2}px`;
    this.en = cuando[0] - antes;
    this.techo = y - h / 2;
    t.suena(this.en + 4, "chapa", { suave: true });
  }
  pinta(n) {
    this.p.abre(n - this.en);
    this.l.pinta(n);
  }
}

/**
 * «A medida»: un letrero colgado cuyas letras se estiran de angostas a anchas, con una huincha que las va midiendo.
 */
export class Medida {
  /** `cuando` son los cuadros en que suenan las palabras de la etiqueta. */
  constructor(padre, { x, y, w = 920, h = 410, etiqueta, texto, cuando = [], color = BLANCO, tinta = NOCHE, acento = C.azul }) {
    this.cuando = cuando;
    this.p = new Placa(padre, { x, y, w, h, color, tinta, borde: 9, margen: 17, r: 46, eje: "50% -1500px", tornillos: [[74, 52], [w - 74, 52]] });
    for (const a of [74, w - 74]) Object.assign(el("cadena", "", this.p.cuerpo).style, { left: `${a - 15}px`, top: "-1450px", height: "1500px", transform: `translateZ(${this.p.grosor + 1}px)` });
    this.etiqueta = titulo(this.p.cara, etiqueta, { x: 110, y: 42, ancho: w - 220, alto: 74, tope: 112 });
    this.etiqueta.t.style.left = `${(w - this.etiqueta.t.offsetWidth) / 2}px`;
    this.b = el("", texto, this.p.cara);
    Object.assign(this.b.style, { position: "absolute", left: "66px", top: `${54 + this.etiqueta.alto}px`, font: `900 180px/172px Anybody`, letterSpacing: "-.02em", color: acento, whiteSpace: "nowrap", width: "max-content" });
    this.huincha = el("huincha", "", this.p.cara);
    Object.assign(this.huincha.style, { left: "66px", bottom: "36px", height: "62px" });
    for (let i = 1; i * 72 < w - 150; i++) Object.assign(el("", i, this.huincha).style, { position: "absolute", left: `${i * 72 - 40}px`, top: "20px", width: "60px", textAlign: "center" });
    this.w = w - 132;
  }
  /** `estira` va de 0 a 1. */
  pinta(n, llega_, estira) {
    const f = n - llega_, a = muelle(f, 1.45, 0.52);
    this.p.pon({ si: f > 0, dy: -1500 * (1 - a), gira: 3.4 * Math.exp(-Math.max(0, f) / 15) * Math.cos(f / 4.6) + 0.35 * Math.sin(n / 13), dz: 40 });
    if (f <= 0) return;
    this.etiqueta.palabras.forEach((e, i) => (e.style.opacity = this.cuando[i] === undefined ? 1 : mezcla(0.24, 1, tramo(n, this.cuando[i] - 1, this.cuando[i] + 2))));
    const quiere = mezcla(0.42, 1, estira) * this.w;
    let [m, M] = [50, 150];
    for (let i = 0; i < 9; i++) { const v = (m + M) / 2; this.b.style.fontStretch = `${v}%`; this.b.offsetWidth > quiere ? (M = v) : (m = v); }
    this.huincha.style.width = `${Math.max(0, this.b.offsetWidth)}px`;
  }
}
