import { COLORES } from "@/lib/paleta";
import catalogo from "../../data/catalogo.json";
import { entre, mezcla, suave, tramo } from "../cliente/papel/cuentas";
import { Icono, IconoWhatsapp, Logo } from "../partes/piezas";
import { TRATOS } from "../partes/Nosotros";
import { ANCHO, banda, cintas, de, el, etiquetas, globo, html, mover, roseta, salta, subtitulos, titular, ver, type Escena, type Mundo, type Pinta } from "./papeles";
import { despedida, servicio, valparaiso, vitrina, vuelo, type Modelo } from "./modelos";

/** Una parte de la película: lo que lleva de papel plano, y el modelo que va detrás. */
export type Hecha = { pinta: Pinta; modelo?: () => Modelo };
export type Hace = (hoja: HTMLElement, e: Escena) => Hecha;
const pesos = (n: number) => `$${n.toLocaleString("es-CL")}`;
const TELEFONO = catalogo.estudio.whatsappVisible;
const varios = (...p: Pinta[]): Pinta => (f) => p.forEach((x) => x(f));

/** Los precios salen del catálogo, en el mismo orden en que se dicen. */
const precios = (id: string) => catalogo.servicios.find((x) => x.id === id)!.opciones.map((o) => ({ nombre: o.nombre, precio: pesos(o.precio) }));
/** El modelo se arma en este tramo. */
const arma = (f: number, en = 10, hasta = 96) => tramo(f, en, hasta);
/** Un saltito de alegría en cada uno de estos cuadros, de 0 a 1. */
const brinco = (f: number, ...en: number[]) => en.reduce((s, x) => s + (f > x && f < x + 18 ? (f - x) / 18 : 0), 0);

// ---------- Los servicios ----------
const hola: Hace = (hoja, e) => {
  const t = titular(hoja, [[27.8, "Aurora"], [44.6, "Studios"]], { arriba: 36, alto: 256, tope: 166 });
  const b = el(hoja, "bajada", "Te explicamos lo que hacemos", { top: 298, "font-size": 39 });
  const abajo = banda(hoja, ["celeste", "azulHondo"], "ola");
  const s = subtitulos(hoja, e, e.frases);
  return {
    pinta: varios(t, abajo, s, (f) => {
      const k = salta(f, 68, 12, 0.6);
      ver(b, f > 66);
      mover(b, 0, (1 - k) * 60, (1 - k) * -4, mezcla(0.8, 1, k));
    }),
    modelo: () => valparaiso((f) => ({ t: Math.max(0, f + 2) / 30, dia: 1 })),
  };
};

const bots: Hace = (hoja, e) => {
  const fondo = roseta(hoja, { anillo: ["naranja", "naranjaClaro"], disco: "amarillo" });
  // La noche es una lámina que baja por detrás del robot, con sus estrellas recortadas.
  const noche = el(hoja, "anochece", null);
  const estrellas = [[92, 392, 17, 0], [646, 420, 21, 1], [58, 640, 13, 0], [664, 704, 16, 0], [214, 344, 11, 1], [512, 338, 14, 0], [130, 846, 15, 1], [600, 900, 12, 0], [36, 500, 9, 1], [690, 566, 10, 0], [330, 366, 9, 0], [420, 884, 9, 1]];
  noche.innerHTML = `<svg class="lamina" viewBox="0 0 720 1280"><defs><pattern id="grano" width="256" height="256" patternUnits="userSpaceOnUse"><image href="/img/grano.png" width="256" height="256"/></pattern></defs><g style="filter:drop-shadow(0 3px 0 #0b104640) drop-shadow(0 12px 14px #0b104680)"><path d="M-20 -400H740V1040${Array.from({ length: 13 }, () => "a29.3 24 0 0 1 -58.6 0").join("")}Z" fill="#12195c" stroke="#fff" stroke-width="4"/><path d="M-20 -400H740V1040H-20Z" fill="url(#grano)"/></g>${estrellas.map(([x, y, r, c]) => `<path data-e d="${Array.from({ length: 10 }, (_, i) => `${i ? "L" : "M"}${(Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.44 : r)).toFixed(1)} ${(-Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.44 : r)).toFixed(1)}`).join("")}Z" fill="${c ? "#fff" : COLORES.amarillo}" transform="translate(${x} ${y})"/>`).join("")}<circle cx="360" cy="588" r="262" fill="#1d2880"/><circle cx="360" cy="588" r="262" fill="url(#grano)"/><circle cx="360" cy="588" r="248" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 13" stroke-linecap="round" opacity=".5"/></svg>`;
  const puntas = [...noche.querySelectorAll<SVGPathElement>("[data-e]")];
  const cielo = (f: number) => salta(f, 134, 9, 0.62) * (1 - suave(tramo(f, 190, 208)));
  const t = titular(hoja, e.frases[0]);
  const pide = globo(hoja, { x: 40, y: 806, mundo: "blanco", en: 74, sale: 188, dentro: "/ayuda" });
  const responde = globo(hoja, { derecha: 36, y: 902, mundo: "verde", en: 93, sale: 191, dentro: "¡Hola! ¿Qué necesitas?", punta: 1 });
  const hora = globo(hoja, { derecha: 60, y: 796, mundo: "amarillo", en: 146, sale: 190, punta: 0, dentro: <><svg className="icono" viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a.6.6 0 0 0-.8-.7 9.6 9.6 0 1 0 12.2 12.2.6.6 0 0 0-.7-.8z" /></svg>3:00 a. m.</> });
  const c = cintas(hoja, [{ texto: "Comandos y funciones a medida", en: 209, listo: 256, y: 822, mundo: "verde" }, { texto: "Moderación, roles y bienvenidas", en: 296, listo: 348, y: 910, mundo: "naranja" }], 358);
  const [p1, p2] = precios("bots");
  const p = etiquetas(hoja, [{ ...p1, mundo: "amarillo", en: 378, rueda: 382, precioEn: 412 }, { ...p2, mundo: "celeste", en: 445, rueda: 449, precioEn: 523 }]);
  const abajo = banda(hoja, ["celeste", "azulHondo"], "fiesta");
  const s = subtitulos(hoja, e, e.frases.slice(1));
  return {
    pinta: varios(t, pide, responde, hora, c, p, abajo, s, (f) => {
      fondo(f);
      const k = cielo(f);
      ver(noche, k > 0.002);
      noche.style.transform = `translateY(${((k - 1) * 1110).toFixed(1)}px)`;
      puntas.forEach((x, i) => {
        const [a, b] = estrellas[i];
        x.setAttribute("transform", `translate(${a} ${b}) rotate(${Math.sin(f * 0.08 + i) * 12}) scale(${(salta(f, 146 + i * 2, 13) * (0.92 + 0.16 * Math.sin(f * 0.19 + i * 2.1))).toFixed(3)})`);
      });
    }),
    modelo: () =>
      servicio("bots", (f) => {
        const g = suave(tramo(f, 70, 80)) * (1 - tramo(f, 90, 96));
        const mira = suave(tramo(f, 70, 82)) * (1 - suave(tramo(f, 180, 196)));
        return { k: arma(f), dia: 1 - entre(cielo(f)), gesto: { piensa: g, alegre: (f > 94 && f < 130) || (f > 412 && f < 440) || f > 523 ? 1 : 0, mira: [mira * -0.35 + Math.sin(f * 0.03) * 0.3, mira * -0.45], salto: brinco(f, 256, 348, 412, 523) } };
      }),
  };
};

const pagina: Hace = (hoja, e) => {
  const fondo = roseta(hoja, { anillo: ["rojo", "rojoHondo"], disco: "celeste" });
  const t = titular(hoja, e.frases[0]);
  const texto = "tu negocio";
  const busca = globo(hoja, { y: 804, mundo: "blanco", en: 92, sale: 166, punta: 0, clase: "buscador", dentro: <><svg className="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg><span /><u /></> });
  const [, escrito, cursor] = [...busca.e.children] as HTMLElement[];
  const halla = globo(hoja, { derecha: 70, y: 912, mundo: "azul", en: 144, sale: 168, punta: 0, dentro: <><Icono nombre="visto" />¡Aquí está!</> });
  const c = cintas(hoja, [{ texto: "Diseño adaptado a celulares", en: 176, listo: 217, y: 772, mundo: "celeste" }, { texto: "Contacto directo por WhatsApp", en: 236, listo: 277, y: 844, mundo: "verde" }, { texto: "SEO técnico básico", en: 292, listo: 330, y: 916, mundo: "rojo" }], 338);
  const [p1, p2] = precios("web");
  const p = etiquetas(hoja, [{ ...p1, mundo: "azul", en: 358, rueda: 362, precioEn: 386 }, { ...p2, mundo: "rojo", en: 423, rueda: 427, precioEn: 469 }]);
  const abajo = banda(hoja, ["naranja", "azul"], "punta");
  const s = subtitulos(hoja, e, e.frases.slice(1));
  return {
    pinta: varios(t, fondo, busca, halla, c, p, abajo, s, (f) => {
      const van = Math.floor(entre((f - 100) / 2.4 + 1, 0, texto.length));
      const dice = f < 100 ? "" : texto.slice(0, van);
      if (escrito.textContent !== dice) escrito.textContent = dice;
      cursor.style.opacity = van === texto.length && f % 16 >= 8 ? "0" : "1";
    }),
    modelo: () => servicio("web", (f) => ({ k: arma(f, 10, 104), cerca: 1 + 0.07 * salta(f, 142, 10, 0.5) * (1 - suave(tramo(f, 168, 196))), gesto: { salto: brinco(f, 144, 386, 469) } })),
  };
};

const apps: Hace = (hoja, e) => {
  const fondo = roseta(hoja, { anillo: ["azul", "azulHondo"], disco: "amarillo" });
  const t = titular(hoja, e.frases[0]);
  const uno = globo(hoja, { x: 40, y: 806, mundo: "rojo", en: 85, sale: 900, punta: 0, dentro: "Tu negocio" });
  const dos = globo(hoja, { derecha: 44, y: 890, mundo: "verde", en: 112, sale: 900, punta: 0, dentro: "Tu idea" });
  const c = cintas(hoja, [{ texto: "Con tu marca", en: 204, listo: 222, y: 772, mundo: "rojo" }, { texto: "Pantallas y funciones a medida", en: 231, listo: 280, y: 844, mundo: "verde" }, { texto: "Android, iPhone o ambos", en: 301, listo: 352, y: 916, mundo: "azul" }], 386);
  const p = etiquetas(hoja, [{ nombre: "Según alcance", precio: "A medida", mundo: "amarillo", en: 404, rueda: 404, precioEn: 434 }]);
  const abajo = banda(hoja, ["azul", "azulHondo"], "ola");
  const s = subtitulos(hoja, e, e.frases.slice(1));
  return {
    pinta: varios(t, fondo, uno, dos, c, p, abajo, s, (f) => {
      // El negocio y la idea se meten en el teléfono; ahí mismo saltan los iconos.
      for (const [g, y, turno] of [[uno, 806, 0], [dos, 890, 3]] as const) {
        const v = suave(tramo(f, 124 + turno, 137 + turno));
        if (!v) continue;
        ver(g.e, v < 1);
        mover(g.e, mezcla(g.x, 360 - g.w / 2, v), mezcla(y, 530, v) - 130 * Math.sin(v * Math.PI), (turno ? 1 : -1) * 30 * v, 1 - 0.9 * v);
      }
    }),
    modelo: () => servicio("apps", (f) => ({ k: 0.735 * arma(f, 10, 88) + 0.265 * tramo(f, 128, 158), gesto: { salto: brinco(f, 222, 280, 352, 434) } })),
  };
};

const reels: Hace = (hoja, e) => {
  const fondo = roseta(hoja, { anillo: ["amarillo", "naranjaClaro"], disco: "celeste" });
  const t = titular(hoja, e.frases[0], { lineas: 1, arriba: 24, alto: 170, tope: 188 });
  // «Cortos»: la tira pierde un pedazo de un tijeretazo. «Verticales»: el teléfono se para.
  const corta = el(hoja, "cinta de-color", null, { left: 0, top: 0, width: 330, height: 78, "padding-left": 26, "font-size": 40 });
  de(corta, "amarillo").innerHTML = html("Cortos");
  const sobra = de(el(hoja, "cinta de-color", null, { left: 0, top: 0, width: 150, height: 78, "transform-origin": "0 100%" }), "amarillo");
  const tijera = el(hoja, "globo sin-punta", <svg className="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="m8.4 7.8 12 9.2M8.4 16.2 20.4 7" /></svg>, { left: 0, top: 0, height: 84, padding: "0 21px", "border-radius": "50%" });
  de(tijera, "azul");
  const alta = de(el(hoja, "cinta de-color", <><svg className="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"><rect x="6.5" y="2.5" width="11" height="19" rx="2.6" /></svg>Verticales</>, { left: 0, top: 0, height: 78, padding: "0 28px 0 22px", "font-size": 40 }), "celeste");
  const giraTelefono = alta.querySelector("svg")!;
  const w = alta.offsetWidth;
  const publicar = globo(hoja, { y: 846, mundo: "azul", en: 102, sale: 164, punta: 0, talla: 1.24, dentro: "Publicar" });
  const publicado = globo(hoja, { y: 846, mundo: "verde", en: -99, sale: 164, punta: 0, talla: 1.24, dentro: <><Icono nombre="visto" />Publicado</> });
  const dedo = el(hoja, "", null, { "z-index": 4, left: 0, top: 0 });
  dedo.innerHTML = '<svg width="108" height="128" viewBox="0 0 54 64" style="filter:drop-shadow(1px 1px 0 #0b104633) drop-shadow(3px 6px 5px #0b10464d)"><path d="M18 4a6 6 0 0 1 12 0v22l15 3.4a7 7 0 0 1 5.4 8L47 56a9 9 0 0 1-9 8H23a9 9 0 0 1-7-3.4L3 44a5.4 5.4 0 0 1 8-7l7 6z" fill="#fff" stroke="#0b1046" stroke-width="2.6" stroke-linejoin="round"/></svg>';
  const [p1, p2] = precios("reels");
  const p = etiquetas(hoja, [{ ...p1, mundo: "amarillo", en: 183, rueda: 187, precioEn: 230 }, { ...p2, mundo: "celeste", en: 296, rueda: 300, precioEn: 344 }]);
  const abajo = banda(hoja, ["amarillo", "rojoHondo"], "roto");
  const s = subtitulos(hoja, e, e.frases.slice(1));
  return {
    pinta: varios(t, fondo, p, abajo, s, (f) => {
      const cae = tramo(f, 90, 104);
      const k = salta(f, 42, 12, 0.6);
      const aqui = 38;
      ver(corta, f > 40 && cae < 1);
      corta.style.width = `${f < 55 ? 330 : 184}px`;
      mover(corta, aqui - (1 - k) * 560, 812 + cae * cae * 340, -2 - cae * 14);
      const u = tramo(f, 55, 82);
      ver(sobra, f >= 55 && u < 1);
      mover(sobra, aqui + 186 + u * 60, 808 + u * u * 420, -2 + u * 70);
      const v = salta(f, 42, 12, 0.6) * (1 - tramo(f, 60, 72));
      ver(tijera, f > 42 && f < 72);
      mover(tijera, aqui + 146, 760 + (1 - v) * -120 + (f > 52 && f < 58 ? 14 : 0), 90 + (f > 52 && f < 56 ? 14 : 0), Math.max(0.01, v));
      const x = salta(f, 66, 12, 0.55);
      ver(alta, f > 64 && cae < 1);
      mover(alta, mezcla(760, ANCHO - 40 - w, x), 878 + cae * cae * 300, 2 + cae * 14);
      giraTelefono.style.transform = `rotate(${mezcla(-90, 0, salta(f, 72, 13, 0.36)).toFixed(1)}deg)`;
      // El dedo aprieta «Publicar».
      const hunde = f < 125 ? 0.12 * tramo(f, 121, 125) : 0.12 * Math.exp(-(f - 125) * 0.2) * Math.cos((f - 125) * 0.7);
      for (const b of [publicar, publicado]) {
        b(f, hunde);
        b.e.style.opacity = f < 126 === (b === publicar) ? "1" : "0";
      }
      const viene = suave(tramo(f, 110, 121)) - suave(tramo(f, 134, 146));
      ver(dedo, viene > 0);
      mover(dedo, mezcla(760, 430, viene), mezcla(1100, 900, viene) - (f > 120 && f < 128 ? 9 : 0), -14);
    }),
    modelo: () => servicio("reels", (f) => ({ k: arma(f, 10, 90), gesto: { salto: brinco(f, 126, 230, 344) } })),
  };
};

const youtube: Hace = (hoja, e) => {
  const fondo = roseta(hoja, { anillo: ["azul", "azulHondo"], disco: "amarillo" });
  const t = titular(hoja, e.frases[0]);
  // La mesa de montaje: doce trozos que se pegan uno a uno en dos pistas.
  const m = el(hoja, "montaje", null);
  const COLOR = ["rojo", "azul", "amarillo", "celeste", "naranja", "rojo", "verde", "azul", "amarillo", "rojo", "celeste", "naranja"] as const;
  const LARGO = [64, 44, 78, 40, 58, 50, 70, 46, 62, 42, 54, 30];
  let x = 16;
  const trozos = LARGO.map((l, i) => {
    const r = { x, l: l - 4, c: COLORES[COLOR[i]], alto: 50 + ((i * 13) % 5) * 5 };
    x += l;
    return r;
  });
  m.innerHTML = `<svg width="660" height="158" viewBox="0 0 660 158" style="overflow:visible"><g style="filter:drop-shadow(1px 1px 0 #0b104633) drop-shadow(4px 8px 8px #0b10464d)"><path d="M0 0H660V158H0Z" fill="#0b1046"/></g>${Array.from({ length: 32 }, (_, i) => `<path d="M${16 + i * 20.2} 10v${i % 4 ? 8 : 15}" stroke="#fff" stroke-width="2.6" opacity=".7"/>`).join("")}${trozos.map((r) => `<g data-t style="filter:drop-shadow(1px 3px 2px #0009)"><rect width="${r.l}" height="${r.alto}" y="${106 - r.alto}" fill="${r.c}"/></g>`).join("")}${Array.from({ length: 53 }, (_, i) => `<path data-o d="M${21 + i * 12} ${130 - (6 + ((i * 7) % 13))}v${2 * (6 + ((i * 7) % 13))}" stroke="${COLORES.celesteClaro}" stroke-width="5.4" stroke-linecap="round"/>`).join("")}<g data-a style="filter:drop-shadow(1px 3px 2px #0009)"><path d="M-12 -14H12V4L2 16V150H-2V16L-12 4Z" fill="#fff"/></g></svg>`;
  const [pegados, onda, aguja] = ["[data-t]", "[data-o]", "[data-a]"].map((q) => [...m.querySelectorAll<SVGElement>(q)]);
  const listo = globo(hoja, { derecha: 46, y: 916, mundo: "rojo", en: 150, sale: 166, punta: 0, dentro: <><Icono nombre="visto" />Terminación profesional</> });
  const [p1, p2] = precios("video");
  const p = etiquetas(hoja, [{ ...p1, mundo: "amarillo", en: 178, rueda: 182, precioEn: 237 }, { ...p2, mundo: "azul", en: 280, rueda: 284, precioEn: 339 }]);
  const abajo = banda(hoja, ["azul", "verdeHondo"], "fiesta");
  const s = subtitulos(hoja, e, e.frases.slice(1));
  return {
    pinta: varios(t, fondo, listo, p, abajo, s, (f) => {
      const k = salta(f, 58, 11, 0.62);
      const cae = tramo(f, 164, 180);
      ver(m, f > 56 && cae < 1);
      mover(m, 0, (1 - k) * 300 + cae * cae * 420, (1 - k) * -7 + cae * -9);
      const u = tramo(f, 72, 148);
      const en = 16 + u * 630;
      aguja[0].setAttribute("transform", `translate(${en.toFixed(1)} 0)`);
      trozos.forEach((r, i) => {
        const g = salta(f, 72 + i * 6.42 - 1, 17, 0.5);
        pegados[i].setAttribute("transform", `translate(${r.x} ${((1 - g) * -90).toFixed(1)}) rotate(${((1 - g) * (i % 2 ? 24 : -24)).toFixed(1)})`);
        pegados[i].style.opacity = String(entre((f - 70 - i * 6.42) / 2));
      });
      onda.forEach((o, i) => (o.style.opacity = 21 + i * 12 < en ? "1" : "0.18"));
    }),
    modelo: () => servicio("video", (f) => ({ k: 0.775 * arma(f, 10, 58) + 0.225 * tramo(f, 60, 94), gesto: { salto: brinco(f, 237, 339) } })),
  };
};

const medida: Hace = (hoja, e) => {
  const fondo = roseta(hoja, { anillo: ["rojo", "rojoHondo"], disco: "azul" });
  const t = titular(hoja, e.frases[0]);
  const c = cintas(hoja, [{ texto: "Integraciones", en: 81, listo: 89, y: 772, mundo: "celeste" }, { texto: "Automatizaciones", en: 115, listo: 123, y: 844, mundo: "verde" }, { texto: "Cosas que no están en la lista", en: 155, listo: 208, y: 916, mundo: "rojo" }], 254);
  const p = etiquetas(hoja, [{ nombre: "Nos cuentas y lo cotizamos", precio: "A medida", mundo: "azul", en: 274, rueda: 274, precioEn: 304 }]);
  const abajo = banda(hoja, ["amarillo", "rojo"], "punta");
  const s = subtitulos(hoja, e, e.frases.slice(1));
  return { pinta: varios(t, fondo, c, p, abajo, s), modelo: () => servicio("medida", (f) => ({ k: arma(f, 8, 82), gesto: { salto: brinco(f, 89, 123, 208, 304) } })) };
};

/** El letrero verde con que terminan los dos videos. */
const llamado = (hoja: HTMLElement, en: number, remate: number, y: number): Pinta => {
  const c = de(el(hoja, "cartelon", <><p><IconoWhatsapp />{TELEFONO}</p><span>aurorastudios.shop</span></>, { top: 0 }), "verde");
  // La firma, con el último acorde.
  const firma = el(hoja, "firma", <><Logo /><b>Aurora Studios</b></>);
  const [anillo, nombre] = [...firma.children] as HTMLElement[];
  return (f) => {
    const k = salta(f, en - 3, 10, 0.5);
    const golpe = f > remate ? Math.exp(-(f - remate) * 0.16) * Math.cos((f - remate) * 0.6) : 0;
    ver(c, f > en - 3);
    mover(c, 0, y + (1 - k) * 640, -1.5 + (1 - k) * 12, 1 + golpe * 0.05);
    ver(firma, f > remate - 4);
    const g = salta(f, remate - 4, 10, 0.44);
    anillo.style.transform = `rotate(${((1 - g) * -200).toFixed(1)}deg) scale(${Math.max(0.001, g).toFixed(3)})`;
    const h = salta(f, remate, 12, 0.5);
    nombre.style.transform = `translateX(${((1 - h) * -60).toFixed(1)}px) rotate(${((1 - h) * 8).toFixed(2)}deg)`;
    nombre.style.opacity = String(entre((f - remate) / 4));
  };
};

const cierre: Hace = (hoja, e) => {
  const t = titular(hoja, e.frases[0]);
  const l = llamado(hoja, 46, 128, 846);
  const abajo = banda(hoja, ["amarillo", "azulHondo"], "ola", 1024);
  const s = subtitulos(hoja, e, e.frases.slice(1));
  return { pinta: varios(t, l, abajo, s), modelo: () => vitrina(4) };
};
export const SERVICIOS: Hace[] = [hola, bots, pagina, apps, reels, youtube, medida, cierre];

// ---------- Cómo trabajamos ----------
const deNoche: Hace = (hoja, e) => {
  const velo = el(hoja, "", null, { inset: 0, background: "#12195c var(--grano)" });
  const t = titular(hoja, [[44.2, "Aurora"], [61.9, "Studios"]], { arriba: 36, alto: 256, tope: 166 });
  const b = el(hoja, "bajada", "Un estudio de tecnología de la V Región de Valparaíso", { top: 300 });
  const g = globo(hoja, { y: 858, mundo: "rojo", en: 201, sale: 900, punta: 0, talla: 1.24, dentro: "Así trabajamos" });
  const abajo = banda(hoja, ["celeste", "azulHondo"], "ola");
  const s = subtitulos(hoja, e, e.frases);
  const dia = (f: number) => suave(tramo(f, 78, 176));
  return {
    pinta: varios(t, g, abajo, s, (f) => {
      velo.style.opacity = String(1 - dia(f));
      const k = salta(f, 90, 11, 0.6);
      ver(b, f > 88);
      mover(b, 0, (1 - k) * 60, (1 - k) * -4, mezcla(0.8, 1, k));
    }),
    modelo: () => valparaiso((f) => ({ t: Math.max(0, f + 2) / 30, dia: dia(f) })),
  };
};

type Nota = { texto: string; en: number; mundo: Mundo; icono?: "whatsapp" };
/** Un paso: su número recortado, el titular, la hoja que se dibuja, se marca, se dobla o vuela, y lo que se va diciendo. */
const paso = (numero: number, colores: Parameters<typeof banda>[1], corte: Parameters<typeof banda>[2], notas: Nota[], avanza: (f: number) => number, { deNumero, alto, fondo }: { deNumero: Mundo; alto?: (f: number) => number; fondo?: (hoja: HTMLElement) => Pinta }): Hace => (hoja, e) => {
  const detras = fondo?.(hoja);
  const n = de(el(hoja, "numero", String(numero), { left: 38, top: 74 }), deNumero);
  // «Paso uno: conversamos sobre tu idea»: el titular parte después de los dos puntos.
  const frase = e.frases[0].slice(2).map(([en, t], i): [number, string] => [en, i ? t : t[0].toUpperCase() + t.slice(1)]);
  const t = titular(hoja, frase, { arriba: 58, alto: 236, ancho: 474, corre: 92, tope: 136, lineas: 2 });
  const puestas = notas.map((x, i) => {
    const c = de(el(hoja, "cinta de-color", <>{x.icono === "whatsapp" ? <IconoWhatsapp /> : <Icono nombre="visto" />}{x.texto}</>, { left: 0, top: 0, height: 78, padding: "0 26px 0 20px", "font-size": notas.length > 3 ? 36 : 35 }), x.mundo);
    return { c, x, w: c.offsetWidth, i };
  });
  // De a dos por fila; si alguna no cabe, va sola.
  const filas: (typeof puestas)[] = [];
  for (const q of puestas) {
    const f = filas.at(-1);
    if (f && f.length < 2 && f[0].w + q.w < 650) f.push(q);
    else filas.push([q]);
  }
  const sitio = new Map(filas.flatMap((f, j) => f.map((q, i) => [q, [f.length > 1 ? (i ? ANCHO - 34 - q.w : 34) : (ANCHO - q.w) / 2 + (j % 2 ? 26 : -26), 892 - (filas.length - 1 - j) * 88] as const])));
  const abajo = banda(hoja, colores, corte);
  const s = subtitulos(hoja, e, e.frases.slice(1));
  return {
    pinta: varios(t, abajo, s, (f) => {
      detras?.(f);
      const k = salta(f, 9, 11, 0.42);
      ver(n, f > 9);
      mover(n, 0, 0, -6 + (1 - k) * -40, Math.max(0.001, k));
      for (const q of puestas) {
        const [x, y] = sitio.get(q)!;
        const k = salta(f, q.x.en - 4, 14, 0.46);
        ver(q.c, f > q.x.en - 4);
        const lado = x + q.w / 2 < 360 ? -1 : 1;
        mover(q.c, x, y, lado * -1.8 + (1 - k) * lado * 20, Math.max(0.001, mezcla(1.7, 1, k)));
        q.c.style.opacity = String(entre((f - q.x.en + 4) / 3));
      }
    }),
    modelo: () => vuelo(avanza, 600, alto),
  };
};
/** Nubes de cartulina que pasan de derecha a izquierda, más rápido las de más cerca. */
const nubes = (en: number) => (hoja: HTMLElement): Pinta => {
  const FORMA = "M8 60a22 22 0 0 1 14-39 34 34 0 0 1 62-9 27 27 0 0 1 44 12 19 19 0 0 1 6 36z";
  const lista = [[60, 380, 1.5, 3.1], [430, 470, 2.1, 4.6], [820, 350, 1.2, 2.5], [980, 590, 2.6, 6], [1330, 430, 1.7, 3.7], [1500, 640, 1.4, 3.2], [240, 640, 1.3, 2.8], [1800, 520, 2.3, 5.2]];
  const todas = lista.map(([x, y, k, v]) => {
    const e = el(hoja, "", null, { left: 0, top: 0, "z-index": 1, "transform-origin": "0 0" });
    e.innerHTML = `<svg width="142" height="66" viewBox="0 0 142 66" style="overflow:visible;filter:drop-shadow(1px 1px 0 #0b104626) drop-shadow(${2 + k}px ${4 + k * 2}px ${3 + k}px #0b104645)"><path d="${FORMA}" fill="#fff"/></svg>`;
    return { e, x, y, k, v };
  });
  return (f) => {
    for (const n of todas) {
      const x = 720 + n.x - Math.max(0, f - en) * n.v * 2.1;
      ver(n.e, f > en && x > -420 && x < 740);
      n.e.style.transform = `translate(${x.toFixed(1)}px, ${(n.y + Math.sin(f * 0.05 + n.x) * 5).toFixed(1)}px) scale(${n.k})`;
    }
  };
};
const conversamos = paso(1, ["naranja", "azul"], "punta", [{ texto: "WhatsApp", en: 119, mundo: "verde", icono: "whatsapp" }, { texto: "Formulario", en: 149, mundo: "celeste" }, { texto: "Qué necesitas", en: 203, mundo: "rojo" }, { texto: "Para qué", en: 239, mundo: "azul" }], (f) => mezcla(0, 0.92, tramo(f, 30, 252)), { deNumero: "rojo" });
const definimos = paso(2, ["amarillo", "rojoHondo"], "roto", [{ texto: "Alcance", en: 102, mundo: "amarillo" }, { texto: "Plazos", en: 122, mundo: "celeste" }, { texto: "Cotización clara", en: 150, mundo: "blanco" }], (f) => mezcla(1.0, 1.9, tramo(f, 26, 214)), { deNumero: "celeste" });
const construimos = paso(3, ["azul", "verdeHondo"], "fiesta", [{ texto: "Tu bot", en: 117, mundo: "azul" }, { texto: "Tu sitio", en: 135, mundo: "amarillo" }, { texto: "Tu app", en: 155, mundo: "rojo" }, { texto: "Tu video", en: 171, mundo: "celeste" }], (f) => mezcla(1.98, 3.0, tramo(f, 34, 236)), { deNumero: "amarillo" });
const entregamos = paso(4, ["azul", "rojo"], "ola", [{ texto: "Todo funciona", en: 116, mundo: "verde" }, { texto: "Publicamos o instalamos", en: 150, mundo: "azul" }, { texto: "Te explicamos cómo usarlo", en: 207, mundo: "blanco" }], (f) => (f < 112 ? 3.0 : 3.6), {
  deNumero: "azul",
  // Al despegar, la cámara se aleja y pasan las nubes.
  alto: (f) => mezcla(8.9, 14.5, suave(tramo(f, 108, 158))),
  fondo: nubes(104),
});

const cumplimos: Hace = (hoja, e) => {
  const t = titular(hoja, [[13, "Lo"], [15, "que"], [17.2, "siempre"], [21, "cumplimos"]], { arriba: 44, alto: 236, tope: 134 });
  const DICE = ["Precio confirmado antes de empezar", "Sin cobros sorpresa", "Todo definido desde el inicio", "Tu material sigue siendo tuyo"];
  const EN = [43, 108, 155, 222];
  const hojas = DICE.map((d, i) => {
    const c = de(el(hoja, "acuerdo", <><div className="acuerdo-arriba"><svg viewBox="0 0 120 100"><circle cx="60" cy="52" r="47" fill="var(--mundo)" />{TRATOS[i].icono}</svg></div><div className="acuerdo-abajo">{d}<i /></div></>, { left: 0, top: 0 }), TRATOS[i].mundo === "celeste" ? "rojo" : TRATOS[i].mundo);
    return { c, abajo: c.lastElementChild as HTMLElement, x: i % 2 ? 378 : 28, y: i > 1 ? 648 : 300, giro: [-1.6, 1.3, 1.2, -1.4][i] };
  });
  const abajo = banda(hoja, ["azul", "azulHondo"], "punta", 1016);
  const s = subtitulos(hoja, e, e.frases);
  return {
    pinta: varios(t, abajo, s, (f) => {
      hojas.forEach((q, i) => {
        // Las cuatro llegan dobladas; cada una se abre cuando se dice.
        const llega = salta(f, 8 + i * 4, 11, 0.6);
        ver(q.c, f > 8 + i * 4);
        const golpe = f > EN[i] ? Math.exp(-(f - EN[i]) * 0.1) * Math.sin((f - EN[i]) * 0.4) : 0;
        mover(q.c, q.x + (i % 2 ? 1 : -1) * (1 - llega) * 500, q.y, q.giro + (i % 2 ? 1 : -1) * (1 - llega) * 30 + golpe * 1.6, 1 + golpe * 0.03);
        const abre = salta(f, EN[i] - 5, 8, 0.55);
        q.abajo.style.transform = `rotateX(${((1 - abre) * -177).toFixed(2)}deg)`;
        q.c.style.zIndex = abre > 0 && abre < 0.98 ? "5" : "4";
      });
    }),
  };
};

const partimos: Hace = (hoja, e) => {
  const t = titular(hoja, e.frases[0], { lineas: 1, arriba: 70, alto: 230, tope: 190 });
  const l = llamado(hoja, 37, 96, 832);
  const abajo = banda(hoja, ["amarillo", "azulHondo"], "ola", 1024);
  const s = subtitulos(hoja, e, e.frases.slice(1));
  return { pinta: varios(t, l, abajo, s), modelo: despedida };
};
export const PROCESO: Hace[] = [deNoche, conversamos, definimos, construimos, entregamos, cumplimos, partimos];
