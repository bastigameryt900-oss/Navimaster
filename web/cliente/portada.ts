import { apuntar, gajosQuietos, type Encaje } from "@/lib/escena/anillo";
import { $, $$, conRaton, entre, mezcla, quieto, suave } from "./comun";
import { alturaDeOla, gajosEn, montar, muelle, pedir, perseguir, PASO, TAU, vivas, type Ola } from "./gl/escenario";
import { enPantalla, type NombreJuguete, type Pose } from "./gl/juguetes";

const DERIVA = 0.14;
const ALTURA = { reposo: 0.6, inicio: 1.5, arriba: 1.46 };
/** Cuánto se separan los juguetes del centro. El anillo termina en 1.72. */
const ORBITA = { ancha: 2.24, angosta: 2.12 };

/** Caída con tres botes desde la altura `h`. */
function botes(t: number, h: number) {
  const g = 14;
  let cae = Math.sqrt((2 * h) / g);
  if (t < cae) return h - (g * Math.max(0, t) ** 2) / 2;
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
const pulso = (t: number, cada: number, dura: number) => {
  const u = (t % cada) / dura;
  return u < 1 ? Math.sin(u * Math.PI) : 0;
};

/** Lo que hace cada juguete mientras gira: el robot mira, el corazón late, la aguja corre… `h` es cuánto le prestan atención. */
export function gestos(cual: NombreJuguete, t: number, h: number, mira = { x: 0, y: 0 }): Pick<Pose, "partes" | "ojos"> {
  switch (cual) {
    case "bots":
      return { partes: { antena: { gira: Math.sin(t * (4 + h * 9)) * (0.13 + h * 0.16) } }, ojos: { ...mira, abre: 1 - pulso(t, 3.9, 0.17), alegre: h, piensa: 0 } };
    case "web": {
      const clic = pulso(t, 2.6, 0.42) + h * 0.4;
      return { partes: { cursor: { mueve: [-0.16 * clic, 0.18 * clic, -0.1 * clic] }, bloque: { crece: 1 + 0.12 * pulso(t - 0.2, 2.6, 0.4) + h * 0.06 } } };
    }
    case "apps": {
      // El ícono nuevo salta hacia el teléfono, y los demás le hacen lugar.
      const salta = pulso(t, 3, 0.62) + h * 0.3;
      return { partes: { icono: { mueve: [-0.3 * salta, 0.62 * salta, 0.18 * salta], gira: Math.sin(t * 1.8) * 0.1 - salta * 0.3, crece: 1 + 0.06 * salta }, fila: { mueve: [0, 0, 0.16 * pulso(t - 0.42, 3, 0.4)] } } };
    }
    case "reels":
      return { partes: { corazon: { crece: 1 + 0.2 * Math.max(pulso(t, 1.3, 0.26), 0.7 * pulso(t + 0.95, 1.3, 0.26)) + h * 0.22, gira: Math.sin(t * 2.1) * 0.12 } } };
    case "video":
      return { partes: { aguja: { mueve: [Math.sin(t * (0.9 + h)) * 1.28, 0, 0] } } };
    case "medida":
      return {
        partes: {
          cubo: { crece: 1 + 0.05 * pulso(t, 3.2, 0.5) },
          triangulo: { mueve: [0, 0.75 * pulso(t, 3.2, 0.55) + h * 0.2, 0], gira: pulso(t, 3.2, 0.55) * 0.4 },
          pelota: { mueve: [0, 0.95 * pulso(t + 1.6, 3.2, 0.6) + h * 0.3, 0] },
        },
      };
    default:
      return {};
  }
}

/**
 * El anillo de la portada, con los servicios girando alrededor como en un carrusel.
 * Se gira con el dedo y sigue con el impulso; al tocarlo pasa la ola, y cada juguete lleva a su servicio.
 */
export function portada() {
  const caja = $('[data-escena="anillo"]');
  if (!caja) return;
  const asa = $(".portada-asa", caja)!;
  const enlaces = $$<HTMLAnchorElement>(".juguetes a", caja);
  const juguetes = enlaces.map((a, i) => ({ a, cual: a.dataset.cual as NombreJuguete, fase: (i / enlaces.length) * TAU + 0.3, toque: -99, sigue: perseguir(0, 150, 13), vuelta: 0, girado: perseguir(0, 60, 9), h: 0 }));
  const e = { giro: 0.1, v: DERIVA, agarrado: false, olas: [] as Ola[], altura: ALTURA.reposo, mira: -1, frente: -1, meta: null as number | null };
  const raton = { x: 0, y: 0, sx: perseguir(0, 40, 11), sy: perseguir(0, 40, 11), cx: 0, cy: 0 };
  const gajos = gajosQuietos();
  let encaje: Encaje = { x: 0, y: 0, ancho: 1 };
  let puesto = encaje;
  let orbita = ORBITA.ancha;
  let propia = 0;
  let tocado = false;

  const medir = () => {
    const [w, h] = [caja.clientWidth, caja.clientHeight];
    const angosta = w < 620;
    orbita = angosta ? ORBITA.angosta : ORBITA.ancha;
    const ancho = angosta ? Math.min(w * 0.8, h / 1.02) : Math.min(w * 0.5, h * 0.62, 740);
    puesto = encaje = { x: w * (angosta ? 0.5 : 0.6), y: h * (angosta ? 0.58 : 0.56), ancho };
    caja.style.setProperty("--x", `${encaje.x}px`);
    caja.style.setProperty("--y", `${encaje.y}px`);
    caja.style.setProperty("--w", `${ancho}px`);
    caja.style.setProperty("--lado", `${Math.max(64, ancho * 0.19)}px`);
    pedir();
  };
  new ResizeObserver(medir).observe(caja);
  medir();

  montar(caja, {
    cuadro(t, dt, ahora) {
      const sin = quieto();
      if (e.meta !== null) {
        // Con el teclado, el juguete elegido viene al frente por el camino corto.
        const falta = ((((e.meta - e.giro) % TAU) + TAU * 1.5) % TAU) - Math.PI;
        e.v = sin ? 0 : falta * 5;
        if (sin) e.giro += falta;
        if (Math.abs(falta) < 0.02) e.meta = null;
        e.giro += e.v * dt;
      } else if (!e.agarrado && !sin) {
        e.v += ((e.mira < 0 ? DERIVA : DERIVA * 0.15) - e.v) * (1 - Math.exp(-dt * 1.5));
        e.giro += e.v * dt;
      }
      if (t > 4 && ahora - propia > 8200 && !e.agarrado && !sin) {
        propia = ahora;
        e.olas.push([Math.random() * TAU, ahora, 0.62]);
      }
      if (t > 3.4 && !tocado) caja.dataset.pista = "";
      e.olas = vivas(e.olas, ahora);

      // Al bajar, la cámara sube hasta mirar el carrusel desde arriba.
      const baja = sin ? 0 : suave(-caja.getBoundingClientRect().top / (caja.clientHeight * 0.9) + (caja.clientWidth < 620 ? 0.35 : 0));
      const llega = mezcla(ALTURA.inicio, ALTURA.reposo, 1 - (1 - Math.min(1, t / 1.6)) ** 3);
      const [rx, ry] = [raton.sx(raton.x, dt), raton.sy(raton.y, dt)];
      e.altura = mezcla(llega - ry * 0.07, ALTURA.arriba, baja);
      // Desde arriba el carrusel es más alto: en un teléfono se achica lo justo para caber entero.
      puesto = caja.clientWidth < 620 ? { x: encaje.x, y: mezcla(encaje.y, caja.clientHeight * 0.5, baja), ancho: encaje.ancho * mezcla(1, 0.84, baja) } : encaje;

      gajosEn(gajos, e.giro, e.olas, ahora, (i) => muelle(t - 0.1 - Math.abs(((i + 12) % 24) - 12) * 0.042, 12, 0.56));

      let frente = -1;
      let cerca = 0.52;
      const poses = juguetes.map((j, i): Pose => {
        const a = j.fase + e.giro;
        const lejos = Math.abs((((a % TAU) + TAU * 1.5) % TAU) - Math.PI);
        if (lejos < cerca && t > 2.6 + i * 0.12) [cerca, frente] = [lejos, i];
        const atento = i === e.mira || (e.mira < 0 && i === e.frente);
        j.h = j.sigue(i === e.mira ? 1 : atento ? 0.35 : 0, dt || 1);
        const sale = muelle(t - 1.45 - i * 0.14, 9.5, 0.48);
        const ola = alturaDeOla(a, e.olas, ahora);
        const s = ahora / 1000;
        const vuelta = j.girado(j.vuelta, dt || 1);
        const x = Math.sin(a) * orbita;
        const z = Math.cos(a) * orbita;
        return {
          cual: j.cual,
          sitio: [x, mezcla(-0.4, 0.62, Math.min(1.2, sale)) + (sin ? 0 : Math.sin(s * 1.7 + i * 1.3) * 0.05) + ola * 0.75 + j.h * 0.16, z],
          giro: [0.1 + ola * 0.25 + baja * -1.05, Math.sin(a) * -0.34 + vuelta + rx * 0.2, (sin ? 0 : Math.sin(s * 1.2 + i) * 0.045) - ola * 0.2],
          escala: 0.25 * sale * (1 + j.h * 0.3),
          estira: 1 + ola * 0.18,
          ...gestos(j.cual, sin ? 1 : s + i * 0.7, j.h, { x: entre((raton.cx - j.a.offsetLeft) / 500, -1, 1), y: entre(raton.cy / 400, -1, 1) }),
        };
      });
      e.frente = Math.abs(e.v) < 1.2 ? frente : -1;
      const calma = !e.agarrado && !e.olas.length && t > 4 && Math.abs(e.v - DERIVA) < 0.04 && e.mira < 0 && Math.abs(raton.x - rx) < 0.01;
      return {
        momento: { giro: e.giro, gajos, a: muelle(t - 0.55, 9, 0.46), bola: botes(t - 0.85, 2.6), altura: e.altura, lado: rx * 0.13 },
        encaje: puesto,
        poses,
        tranquilo: calma,
      };
    },
    tras(vista, lienzo) {
      juguetes.forEach((j, i) => {
        const a = j.fase + e.giro;
        const p = enPantalla(vista, [Math.sin(a) * orbita, 0.66, Math.cos(a) * orbita], lienzo);
        j.a.style.setProperty("--jx", `${p.x.toFixed(1)}px`);
        j.a.style.setProperty("--jy", `${p.y.toFixed(1)}px`);
        const mira = i === e.mira || (e.mira < 0 && i === e.frente);
        if (mira !== "mira" in j.a.dataset) j.a.toggleAttribute("data-mira", mira);
      });
    },
  });

  // ---------- El dedo y el ratón ----------
  juguetes.forEach((j, i) => {
    const atender = (si: boolean) => {
      if (si === (e.mira === i)) return;
      e.mira = si ? i : -1;
      if (si) j.vuelta += TAU * (Math.random() < 0.5 ? 1 : -1);
      pedir();
    };
    j.a.addEventListener("pointerenter", (ev) => ev.pointerType === "mouse" && !e.agarrado && atender(true));
    j.a.addEventListener("pointerleave", () => atender(false));
    j.a.addEventListener("focus", () => {
      if (!j.a.matches(":focus-visible")) return;
      e.meta = -j.fase;
      atender(true);
    });
    j.a.addEventListener("blur", () => atender(false));
  });
  if (conRaton.matches)
    $(".portada")!.addEventListener("pointermove", (ev) => {
      if (ev.pointerType !== "mouse") return;
      const r = caja.getBoundingClientRect();
      raton.x = entre(((ev.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      raton.y = entre(((ev.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      raton.cx = ev.clientX - r.left - encaje.x;
      raton.cy = ev.clientY - r.top - encaje.y;
    });

  const lanzar = (desde: number) => {
    e.olas.push([desde, performance.now(), 1]);
    tocado = true;
    delete caja.dataset.pista;
    pedir();
  };
  let g: { x: number; giro: number; ultimo: number; cuando: number; movido: boolean; id: number } | null = null;
  let arrastro = false;
  caja.addEventListener("pointerdown", (ev) => {
    arrastro = false;
    if (ev.button || !(ev.target as Element).closest(".portada-asa, .juguetes a")) return;
    g = { x: ev.clientX, giro: e.giro, ultimo: ev.clientX, cuando: ev.timeStamp, movido: false, id: ev.pointerId };
  });
  caja.addEventListener("pointermove", (ev) => {
    if (!g || ev.pointerId !== g.id) return;
    if (!g.movido) {
      if (Math.abs(ev.clientX - g.x) < 6) return;
      g.movido = e.agarrado = arrastro = tocado = true;
      e.mira = -1;
      e.meta = null;
      g.x = ev.clientX;
      caja.setPointerCapture(ev.pointerId);
      delete caja.dataset.pista;
    }
    const radio = encaje.ancho * 0.44;
    const dt = Math.max(1, ev.timeStamp - g.cuando) / 1000;
    e.v = 0.55 * e.v + (0.45 * (ev.clientX - g.ultimo)) / radio / dt;
    g.ultimo = ev.clientX;
    g.cuando = ev.timeStamp;
    e.giro = g.giro + (ev.clientX - g.x) / radio;
    pedir();
  });
  const soltar = (ev: PointerEvent) => {
    if (g?.movido) e.v = ev.timeStamp - g.cuando > 90 ? 0 : entre(e.v, -9, 9);
    e.agarrado = false;
    g = null;
  };
  caja.addEventListener("pointerup", soltar);
  caja.addEventListener("pointercancel", soltar);
  // El clic que viene detrás de un arrastre no es un toque.
  caja.addEventListener(
    "click",
    (ev) => {
      if (!arrastro) return;
      arrastro = false;
      ev.preventDefault();
      ev.stopPropagation();
    },
    true,
  );
  caja.addEventListener("dragstart", (ev) => ev.preventDefault());
  asa.addEventListener("click", (ev) => {
    if (!ev.detail) return lanzar(0); // Con teclado.
    const r = caja.getBoundingClientRect();
    lanzar(apuntar(ev.clientX - r.left, ev.clientY - r.top, puesto, e.altura).angulo);
  });
  asa.addEventListener("keydown", (ev) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
    if (!d) return;
    ev.preventDefault();
    if (quieto()) e.giro += d * PASO * 2;
    else e.v += d * 2.4;
    pedir();
  });
}

/** Las dos cintas corren solas, y más rápido (o al revés) según se baje o se suba. */
export function cintas() {
  const filas = $$(".cinta").map((c) => ({ c, corre: $(".cinta-corre", c)!, sentido: Number(c.style.getPropertyValue("--sentido")), x: 0, largo: 0 }));
  const zona = $(".cintas");
  if (!zona) return;
  let [cuadro, antes, antesY, v] = [0, 0, scrollY, 0];
  let ve = false;
  const medir = () => filas.forEach((f) => (f.largo = f.corre.firstElementChild!.getBoundingClientRect().width));
  new ResizeObserver(medir).observe(zona);
  document.fonts?.ready.then(medir);
  const paso = (ahora: number) => {
    cuadro = 0;
    if (!ve || document.hidden || quieto()) return void (antes = 0);
    const dt = Math.min(0.05, antes ? (ahora - antes) / 1000 : 0.016);
    antes = ahora;
    const y = scrollY;
    v += ((y - antesY) / Math.max(dt, 0.008) - v) * Math.min(1, dt * 7);
    antesY = y;
    for (const f of filas) {
      f.x -= (58 + entre(v * 0.42, -900, 900)) * f.sentido * dt;
      const x = -((((-f.x % f.largo) + f.largo) % f.largo) || 0);
      f.corre.style.setProperty("--corre", `${x.toFixed(1)}px`);
    }
    cuadro = requestAnimationFrame(paso);
  };
  new IntersectionObserver(([x]) => {
    ve = x.isIntersecting;
    antesY = scrollY;
    if (ve) cuadro ||= requestAnimationFrame(paso);
  }).observe(zona);
}
