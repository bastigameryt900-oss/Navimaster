/**
 * Lo que comparten los videos: los movimientos, los titulares, los gajos y el anillo de la app.
 * Nada tiene reloj propio: cada pieza se pinta para el cuadro que se le pida.
 */
import { BLANCO, CIELO, COLORES, FILA, MUNDOS, NOCHE } from "/lib/paleta.ts";
import { gajosQuietos, prepararAnillo } from "/lib/escena/anillo.ts";
import { N } from "/lib/escena/figuras.ts";
import { gajo as gajoDeAnillo, logo } from "/lib/logo.ts";

export { BLANCO, CIELO, COLORES, FILA, MUNDOS, N, NOCHE };

// ---------- Movimiento ----------
export const acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const tramo = (x, a, b) => acota((x - a) / (b - a));
export const suave = (x) => x * x * x * (x * (6 * x - 15) + 10);
export const llega = (x) => 1 - (1 - x) ** 4;
export const mezcla = (a, b, t) => a + (b - a) * t;
/** Muelle de 0 a 1. `x` en cuadros, `f` en ciclos por segundo y `z` el freno (menos de 1 rebota). */
export function muelle(x, f = 2.6, z = 0.6) {
  if (x <= 0) return 0;
  const t = x / 30, w = 2 * Math.PI * f, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
}
/** Caída con botes desde la altura `h`; `t` en segundos. */
export function botes(t, h, g = 14) {
  let cae = Math.sqrt((2 * h) / g);
  if (t < cae) return h - (g * t * t) / 2;
  let v = g * cae;
  t -= cae;
  for (let i = 0; i < 3; i++) {
    v *= 0.52;
    cae = (2 * v) / g;
    if (t < cae) return v * t - (g * t * t) / 2;
    t -= cae;
  }
  return 0;
}

// ---------- Piezas ----------
export const el = (clase, html = "", padre) => {
  const e = document.createElement(clase === "section" ? "section" : "div");
  if (clase !== "section") e.className = clase;
  e.innerHTML = html;
  padre?.append(e);
  return e;
};
export function seccion(mundo) {
  const s = el("section");
  s.style.setProperty("--mundo", COLORES[mundo]);
  s.style.setProperty("--sobre", MUNDOS[mundo]);
  document.body.append(s);
  return s;
}
/** El segundo tono de cada mundo (--mundo-2 en app/globals.css). */
export const segundo = { azul: COLORES.azulHondo, rojo: COLORES.rojoHondo, amarillo: COLORES.amarilloClaro, verde: "#7be3b1", naranja: COLORES.naranjaClaro, celeste: COLORES.celesteClaro };

/** El contorno de un gajo de w × h, con cada esquina metida lo suyo (como .gajo en app/componentes.css). */
export function gajo(w, h, { r = 30, ai = 0, ad = 0, bi = 0, bd = 0 } = {}) {
  const p = [];
  const pasos = [0, 18, 36, 54, 72, 90].map((g) => (g * Math.PI) / 180);
  const q = r / h;
  const esquina = (x0, dx, hacia, arriba, alReves) => {
    const puntos = pasos.map((t) => {
      const a = 1 - Math.sin(t), c = 1 - Math.cos(t);
      return [x0 + dx * q * a + hacia * r * c, arriba ? r * a : h - r * a];
    });
    p.push(...(alReves ? puntos.reverse() : puntos));
  };
  esquina(ai, bi - ai, 1, true);
  esquina(w - ad, ad - bd, -1, true, true);
  esquina(w - bd, bd - ad, -1, false);
  esquina(bi, ai - bi, 1, false, true);
  return `polygon(${p.map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(",")})`;
}
/** Una losa con forma de gajo. */
export function losa(padre, { x, y, w, h, fondo, letra, html = "", talla = 60, relleno = 44, ...forma }) {
  const e = el("losa", html, padre);
  Object.assign(e.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, background: fondo, color: letra, fontSize: `${talla}px`, paddingInline: `${relleno}px`, clipPath: gajo(w, h, forma) });
  return e;
}

/** Un gajo de anillo, con el centro en el origen. */
export const sector = (angulo, medio, dentro, fuera, rendija) => gajoDeAnillo(angulo, medio, dentro, fuera, rendija, [0, 0]);
export const LOGO = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="51" fill="#fff"/>${logo(COLORES, NOCHE)}</svg>`;
const trazo = (d, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d.map((x) => `<path pathLength="1" d="${x}"/>`).join("")}${extra}</svg>`;
/** Las señales de la barra de estado de un teléfono: cobertura, wifi y batería. */
export const SENALES = `<svg viewBox="0 0 92 26" fill="currentColor"><path d="M0 17h5v9H0zM8 12h5v14H8zM16 6h5v20h-5zM24 0h5v26h-5z"/><path d="M49 4c5 0 9.6 2 13 5.2l-3 3.3A14.5 14.5 0 0 0 49 8.5c-3.9 0-7.4 1.5-10 4l-3-3.3A18.9 18.9 0 0 1 49 4zm0 8.7c2.8 0 5.3 1.1 7.2 2.9L49 23.5l-7.2-7.9a10.4 10.4 0 0 1 7.2-2.9z"/><path d="M71 5h17a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H71a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zm1 3.5v10h11v-10z" fill-rule="evenodd"/></svg>`;

export const ICONOS = {
  whatsapp: trazo(["M3.4 20.6l1.3-4.4A8.8 8.8 0 1 1 8 19.4z"], '<path d="M9 8.6c0 3.4 3 6.4 6.4 6.4.7 0 1.3-.6 1.3-1.3l-2-1-1 1a6 6 0 0 1-3.4-3.4l1-1-1-2C9.6 7.3 9 7.9 9 8.6z" fill="currentColor" stroke="none"/>'),
  formulario: trazo(["M7 3.5h10a2.5 2.5 0 0 1 2.5 2.5v12a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 18V6A2.5 2.5 0 0 1 7 3.5Z", "M8.3 8.6h7.4", "M8.3 12.3h7.4", "M8.3 16h3.6"]),
  instagram: trazo(["M8 3.8h8A4.2 4.2 0 0 1 20.2 8v8a4.2 4.2 0 0 1-4.2 4.2H8A4.2 4.2 0 0 1 3.8 16V8A4.2 4.2 0 0 1 8 3.8Z", "M12 8.3a3.7 3.7 0 1 1 0 7.4 3.7 3.7 0 0 1 0-7.4Z"], '<circle cx="16.6" cy="7.4" r="1.2" fill="currentColor" stroke="none"/>'),
  correo: trazo(["M6 5h12a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5v-9A2.5 2.5 0 0 1 6 5Z", "M4.2 7.4 12 13.2l7.8-5.8"]),
  llamada: trazo(["M6.4 3.8h2.7l1.7 4.3-2.1 1.6a11.6 11.6 0 0 0 5.6 5.6l1.6-2.1 4.3 1.7v2.7a2.2 2.2 0 0 1-2.4 2.2A16.4 16.4 0 0 1 4.2 6.2a2.2 2.2 0 0 1 2.2-2.4Z"]),
  lista: trazo(["M4 6.5l1.6 1.6L8.6 5", "M4 13l1.6 1.6 3-3.1", "M4 19.4 5.6 21l3-3.1", "M12.5 7h7.5", "M12.5 13.3h7.5", "M12.5 19.6h7.5"]),
  calendario: trazo(["M6.5 5h11A2.5 2.5 0 0 1 20 7.5v10a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-10A2.5 2.5 0 0 1 6.5 5Z", "M4 10h16", "M8.5 3v4", "M15.5 3v4", "M9 15l2.2 2.2 4-4.2"]),
  precio: trazo(["M4 5.8A1.8 1.8 0 0 1 5.8 4h6a2 2 0 0 1 1.4.6l6.5 6.5a2 2 0 0 1 0 2.8l-5.8 5.8a2 2 0 0 1-2.8 0l-6.5-6.5A2 2 0 0 1 4 11.8Z"], '<circle cx="8.6" cy="8.6" r="1.3" fill="currentColor" stroke="none"/>'),
  listo: trazo(["M5 12.6l4.6 4.6L19.2 7.2"]),
  estrella: trazo(["M12 3.2l2.7 5.5 6 .9-4.35 4.25 1.05 6L12 17l-5.4 2.85 1.05-6L3.3 9.6l6-.9Z"]),
};

/** Parte un texto en `n` líneas lo más parejas posible. */
export function enLineas(texto, n) {
  const p = texto.split(" ");
  if (n <= 1 || p.length < 2) return [texto];
  let mejor = null;
  const probar = (desde, quedan, hechas) => {
    if (quedan === 1) {
      const lineas = [...hechas, p.slice(desde).join(" ")];
      const largo = Math.max(...lineas.map((l) => l.length));
      const nota = largo * 100 - Math.min(...lineas.map((l) => l.length));
      if (!mejor || nota < mejor.nota) mejor = { nota, lineas };
      return;
    }
    for (let i = desde + 1; i <= p.length - quedan + 1; i++) probar(i, quedan - 1, [...hechas, p.slice(desde, i).join(" ")]);
  };
  probar(0, Math.min(n, p.length), []);
  return mejor.lineas;
}

/**
 * Un titular cuyas líneas se estiran hasta medir todas lo mismo: la letra va de 50 % a 150 % de ancho.
 * Devuelve cada palabra (y cada letra) suelta para moverla. En `tallas`, cuánto se achica cada línea antes de estirarla.
 */
export function titulo(padre, lineas, { x = 96, y = 300, ancho = 888, alto = 150, tope = 132, tallas = [] } = {}) {
  const t = el("titulo", lineas.map((l) => `<span>${l.split(" ").map((p) => `<i class="palabra">${p}</i>`).join(" ")}</span>`).join(""), padre);
  Object.assign(t.style, { left: `${x}px`, top: `${y}px`, fontSize: `${alto}px` });
  const calza = (l, tope) => {
    let [a, b] = [50, tope];
    for (let i = 0; i < 12; i++) {
      const m = (a + b) / 2;
      l.style.fontStretch = `${m}%`;
      if (l.offsetWidth > ancho) b = m;
      else a = m;
    }
    l.style.fontStretch = `${a.toFixed(1)}%`;
    return l.offsetWidth;
  };
  [...t.children].forEach((l, i) => tallas[i] && (l.style.fontSize = `${alto * tallas[i]}px`));
  for (const l of t.children)
    // Si ni en su letra más angosta cabe, se achica esa línea.
    if (calza(l, tope) > ancho + 2) l.style.fontSize = `${(parseFloat(getComputedStyle(l).fontSize) * ancho) / l.offsetWidth}px`;
  return { t, lineas: [...t.children], palabras: [...t.querySelectorAll(".palabra")], alto: t.offsetHeight, fin: y + t.offsetHeight };
}
/** Una palabra que entra de abajo, girando, y se asienta con rebote. */
export function entrar(e, f, { desde = 0.7, gira = 7, talla = 0.72 } = {}) {
  const a = muelle(f, 2.5, 0.56);
  e.style.opacity = tramo(f, 0, 3);
  e.style.transform = `translateY(${mezcla(desde, 0, a)}em) rotate(${mezcla(gira, 0, a)}deg) scale(${mezcla(talla, 1, a)})`;
}

// ---------- El público ----------
const DE_PIE = 9;
/**
 * Los gajos del borde de abajo. `salto(i)` y `cubre(i)` van de 0 a 1: el primero los hace saltar en su sitio
 * y el segundo los estira hasta tapar la pantalla.
 */
export function publico(padre) {
  const caja = el("publico", "", padre);
  const filas = [
    { n: DE_PIE + 1, base: 236, crece: 150, tono: 5, corre: -0.5 },
    { n: DE_PIE, base: 138, crece: 170, tono: 0, corre: 0 },
  ].map((fila) => ({ ...fila, gajos: Array.from({ length: fila.n }, () => {
    const e = document.createElement("i");
    caja.append(e);
    return e;
  }) }));
  const paso = 1080 / DE_PIE;
  return ({ salto = () => 0, cubre = () => 0, sube = 1, evita, evitaDespues = evita }) => {
    for (const { n, base, crece, tono, corre, gajos } of filas)
      gajos.forEach((e, i) => {
        const k = i + corre;
        const lado = (k + 0.5) / DE_PIE - 0.5;
        const c = cubre(k + 0.5 - 0.5 * (n - DE_PIE), lado);
        const alto = base + 42 * Math.sin(i * 2.3 + tono) * Math.cos(i * 0.9);
        const y = mezcla(1920 + 60 - (alto + crece * salto(k, lado) + 60) * sube, -90, c);
        // Un gajo del color del fondo no se vería: toma el siguiente.
        let j = i * 3 + tono;
        const fuera = c > 0.98 ? evitaDespues : evita;
        while (FILA[j % FILA.length] === fuera) j++;
        Object.assign(e.style, {
          left: `${(k * paso - 9).toFixed(1)}px`,
          width: `${paso + 18}px`,
          background: COLORES[FILA[j % FILA.length]],
          transform: `translateY(${y.toFixed(1)}px) skewX(${(-lado * 30 * (1 - c)).toFixed(2)}deg)`,
        });
      });
  };
}

/**
 * Papelitos que lanza el público: el aire los frena, así que suben de golpe y bajan planeando.
 * Se colocan antes de `delante`, y se pintan para los cuadros que llevan en el aire.
 */
export function papelitos(padre, evita, delante = null) {
  const colores = FILA.filter((c) => c !== evita);
  const papeles = Array.from({ length: 96 }, (_, i) => {
    const azar = (k) => (Math.sin((i + 1) * k) * 43758.5453) % 1;
    const p = el("papel");
    padre.insertBefore(p, delante);
    const [w, h] = [40 + 22 * azar(3.1), 30 + 12 * azar(4.7)];
    Object.assign(p.style, { width: `${w}px`, height: `${h}px`, background: COLORES[colores[i % colores.length]], clipPath: gajo(w, h, { r: 9, bi: 7, bd: 7 }) });
    return { p, x: 540 + 560 * azar(12.9), vx: 7 * azar(7.7), sale: 5 + 5 * azar(2.3), sube: 50 + 15 * azar(5.3), gira: 16 * azar(9.1), vuelca: 0.2 + 0.09 * azar(6.1) };
  });
  return (lleva) => {
    for (const { p, x, vx, sale, sube, gira, vuelca } of papeles) {
      const t = lleva - sale;
      p.style.visibility = t > 0 ? "inherit" : "hidden";
      const y = 1840 - sube * 26 * (1 - Math.exp(-t / 15)) + 5.5 * Math.max(0, t - 16) + 9 * Math.sin(t * 0.16 + x);
      p.style.transform = `translate(${x + vx * 14 * (1 - Math.exp(-t / 18)) + 16 * Math.sin(t * 0.13 + vx)}px, ${y}px) rotate(${gira * t}deg) scaleY(${Math.cos(t * vuelca + x)})`;
    }
  };
}

// ---------- El anillo 3D de la portada ----------
/** Lienzo con el anillo. `pintar({giro, sube(i), nace(i), a, bola, altura, dia, x, y, ancho})`. */
export function anillo(padre, { x = 0, y = 0, w = 1080, h = 1000 } = {}) {
  const lienzo = document.createElement("canvas");
  Object.assign(lienzo.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  padre.append(lienzo);
  const pintar = prepararAnillo(lienzo, 1);
  if (!pintar) throw new Error("Este navegador no tiene WebGL 2.");
  const gajos = gajosQuietos();
  return {
    lienzo,
    pinta({ giro = 0, sube = () => 0, nace = () => 1, a = 1, bola = 0, altura = 0.62, dia = 1, lado = 0, ...d }) {
      for (let i = 0; i < N; i++) {
        const [s, g] = [sube(i), nace(i)];
        gajos.set([s * 0.85, (1 - Math.min(1, g)) * -0.5, s * 0.2, g], i * 4);
      }
      pintar({ giro, gajos, a, bola, dia, altura, lado }, { x: d.x - x, y: d.y - y, ancho: d.ancho });
    },
  };
}
/** Cuántos gajos hay de `i` al que mira a la cámara, según el giro. */
export const lejos = (i, giro, desde = 0) => {
  const TAU = Math.PI * 2;
  return (Math.abs(((((i / N) * TAU + giro - desde) % TAU) + TAU * 1.5) % TAU - Math.PI) / TAU) * N;
};

// ---------- Los bucles de los servicios ----------
const guardados = new Map();
async function cuadro3d(id, k) {
  const i = ((Math.round(k) % 96) + 96) % 96;
  const clave = `${id}/${String(i).padStart(4, "0")}`;
  if (!guardados.has(clave)) {
    if (guardados.size > 60) guardados.delete(guardados.keys().next().value);
    const im = new Image();
    im.src = `/cuadros/${clave}.png`;
    guardados.set(clave, im.decode().then(() => im));
  }
  return guardados.get(clave);
}
/** Un lienzo de `lado` píxeles con el bucle 3D de un servicio. */
export function bucle(padre, id, lado) {
  const c = document.createElement("canvas");
  c.width = c.height = lado;
  padre.append(c);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  return { c, pinta: async (k) => ctx.drawImage(await cuadro3d(id, k), 0, 0, lado, lado) };
}

export const letras = () => Promise.all(["900 100px Anybody", "400 100px Anybody", "500 40px Rubik", "700 40px Rubik"].map((f) => document.fonts.load(f)));
