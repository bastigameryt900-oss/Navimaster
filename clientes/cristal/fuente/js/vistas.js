// Cómo se ve el patio en cada parte de la página. Cada vista parte de BASE y cambia lo suyo; «m» es lo que cambia en el teléfono y «c» en pantallas anchas casi cuadradas, como una tableta acostada.
// cx, cy: dónde queda en la pantalla (-1 a 1). mw, mh: qué parte de la pantalla ocupa; tope: lo mismo a lo ancho del hueco, en el teléfono. `vive(e, s)` mueve cosas según los segundos que lleva la vista.
import { entre, suave } from "./gl.js";

const der = { cx: 0.42, cy: -0.05, mw: 0.56, mh: 0.82 }, izq = { cx: -0.43, cy: -0.05, mw: 0.56, mh: 0.82 }, arriba = { cx: -0.43, cy: 0.16, mw: 0.56, mh: 0.7 };
const alto = { cx: 0, cy: 0.22, mw: 0.96, mh: 0.47 };
const hondo = { tr: 0.03, tg: 0.16, tb: 0.42, sr: 0, sg: 0.03, sb: 0.1, sa: 0.5 }, lima = { tr: 0.75, tg: 0.92, tb: 0.5, sr: 0.1, sg: 0.28, sb: 0.05, sa: 0.34 };
const sol = { tr: 1, tg: 0.83, tb: 0.4, sr: 0.5, sg: 0.25, sb: 0, sa: 0.34 }, hielo = { tr: 0.94, tg: 0.98, tb: 1, sr: 0.02, sg: 0.13, sb: 0.3, sa: 0.24 };
const plano = { ...hielo, x: 0, y: 0, giro: 270, alto: 89.5, alza: 0.06, logo: 1, radio: 16.6, vaiven: 0, juguetes: 0, hojas: 0 };

const pileta = { ...hondo, ...der, m: alto }, jardin = { ...lima, ...izq, m: alto }, paso = { ...sol, ...der, cx: 0.4, x: 0, y: -0.3, z: 1.6, radio: 14.2, alto: 27, m: { ...alto, radio: 14.6 } };

export const VISTAS = {
  logo: { ...plano, cx: 0.02, cy: -0.28, mw: 0.5, mh: 0.62, m: { ...alto, cy: -0.09, mh: 0.36, mw: 0.84 } },
  inicio: { x: -0.4, y: 1.2, z: 0.2, giro: 112, alto: 25, radio: 11.6, cx: 0.02, cy: -0.3, mw: 0.74, mh: 0.74, c: { cx: 0.3, cy: -0.2, mh: 0.66 }, m: { ...alto, radio: 9.9, tope: 0.74 } },

  "nosotros-pool": { ...plano, ...der, p0: 0, p2: 0, p3: 0, p4: 0, p5: 0, x: -1.3, y: 8.6, radio: 10.5, m: { ...alto, radio: 11 } },
  "nosotros-group": { ...plano, ...der, mh: 0.86, m: alto },
  "nosotros-areas": { ...hielo, ...der, x: 0, y: -0.5, z: 0.5, giro: 245, alto: 52, radio: 16.5, m: { ...alto, radio: 17 } },
  "nosotros-agua": { ...hielo, ...der, x: -1.2, y: 6.6, z: 0.2, giro: 122, alto: 34, radio: 10.5 },
  "nosotros-hoja": { ...hielo, ...der, x: -6.6, y: -6.4, z: 0.6, giro: 218, alto: 36, radio: 9.4 },
  "nosotros-taller": { ...hielo, ...der, x: 6.6, y: -1.4, z: 2.6, giro: 20, alto: 27, radio: 10.2, llave: 1 },
  "nosotros-casa": { ...hielo, ...der, x: 0, y: 0, z: 1.6, giro: 160, alto: 42, radio: 11, techo: 1 },
  "nosotros-hogar": { ...hielo, ...der, x: 0, y: 0, z: 1.6, giro: 160, alto: 42, radio: 11, techo: 1, m: { ...alto, radio: 11 } },

  piscinas: { ...pileta, x: -1.2, y: 6.4, z: 0.6, giro: 100, alto: 24, radio: 11.5, robot: 1, signo4: 1, sx: -0.6, sy: 6, sz: 4.3 },
  "piscinas-fondo": { ...pileta, x: -1.2, y: 7.8, z: -0.5, giro: 92, alto: 34, radio: 8.4, robot: 1, malla: 1, hojas: 1, juguetes: 0 },
  "piscinas-filtro": { ...pileta, x: 8.3, y: 0.4, z: 0.9, giro: 42, alto: 21, radio: 4.6 },
  "piscinas-quimico": { ...pileta, x: -2.1, y: 8, z: 0.5, giro: 98, alto: 20, radio: 5.4, medidor: 1, juguetes: 0 },
  "piscinas-verde": { ...pileta, x: -1.4, y: 8, z: -0.6, giro: 102, alto: 15, radio: 8.6, juguetes: 0, brillo: 1, vive: (e, s) => { const q = (s + 1.2) % 13; e.alga = 1 - suave(3, 8.5, q) * (1 - suave(12, 13, q)); e.mugre = e.alga; } },
  "piscinas-arena": { ...pileta, x: 9.5, y: -0.5, z: 1.35, giro: 30, alto: 18, radio: 2.5, abre: 1, arena: 1 },
  "piscinas-pintura": { ...pileta, x: -1.3, y: 8, z: -1.2, giro: 84, alto: 42, radio: 8.6, nivel: -2.4, rodillo: 1, juguetes: 0, pintura: 0, vive: (e, s) => { e.pintura = suave(0, 1, entre((((s + 0.4) % 14) - 1.2) / 10)) * (1 - suave(13.4, 14, (s + 0.4) % 14)); } },
  "piscinas-canerias": { ...pileta, x: 7.9, y: 3.3, z: 0.4, giro: 62, alto: 27, radio: 3.9 },
  "piscinas-evaluacion": { ...pileta, x: -0.8, y: 7, z: 1, giro: 104, alto: 20, radio: 9.6, signo2: 1, sx: -1.2, sy: 7.6, sz: 3.1 },

  // La historia de una piscina: las mismas cuatro etapas de las fotos.
  "trabajos-inicio": { ...izq, cy: -0.38, mh: 0.53, tr: 0.35, tg: 0.45, tb: 0.2, sr: 0.03, sg: 0.08, sb: 0.02, sa: 0.45, x: -1.3, y: 7.4, z: -0.3, giro: 104, alto: 22, radio: 9.8, alga: 1, mugre: 1, pintura: 0, juguetes: 0, hojas: 0.6, m: { ...alto, cy: -0.1, mh: 0.5 } },
  "trabajos-antes": { ...arriba, tr: 0.35, tg: 0.45, tb: 0.2, sr: 0.03, sg: 0.08, sb: 0.02, sa: 0.45, x: -1.3, y: 7.4, z: -0.3, giro: 104, alto: 22, radio: 9.8, alga: 1, mugre: 1, pintura: 0, juguetes: 0, hojas: 0.6, m: { ...alto, cy: 0.34, mh: 0.44 } },
  "trabajos-preparacion": { ...arriba, tr: 0.6, tg: 0.7, tb: 0.75, sr: 0.05, sg: 0.1, sb: 0.14, sa: 0.4, x: -1.3, y: 7.8, z: -0.9, giro: 92, alto: 38, radio: 9.2, nivel: -2.4, mugre: 0.15, pintura: 0, juguetes: 0, m: { ...alto, cy: 0.34, mh: 0.44 } },
  "trabajos-pintura": { ...arriba, tr: 0.5, tg: 0.85, tb: 0.93, x: -1.3, y: 7.8, z: -0.9, giro: 80, alto: 44, radio: 9.2, nivel: -2.4, rodillo: 1, pintura: 1, juguetes: 0, m: { ...alto, cy: 0.34, mh: 0.44 } },
  "trabajos-resultado": { ...arriba, x: -1.3, y: 7, z: 0, giro: 106, alto: 24, radio: 10.2, m: { ...alto, cy: 0.34, mh: 0.44 } },

  jardines: { ...jardin, cx: -0.48, x: -5, y: -5.4, z: 1.1, giro: 208, alto: 26, radio: 11, m: { ...alto, x: -6.4, y: -6.4, radio: 9.6 } },
  "jardines-pasto": { ...jardin, x: -7.3, y: -6.9, z: 0.4, giro: 205, alto: 36, radio: 8.4, cortadora: 1, largo: 1, corte: 0, vive: (e, s) => { const q = s % 17; e.corte = entre((q - 0.5) / 14.5) * (1 - suave(16.3, 17, q)); } },
  "jardines-poda": { ...jardin, x: -3.4, y: -9, z: 0.9, giro: 212, alto: 24, radio: 3.9, tijera: 1, poda: 0, vive: (e, s) => { const q = s % 9; e.poda = suave(0.6, 6.5, q) * (1 - suave(8.3, 9, q)); } },
  "jardines-riego": { ...jardin, x: -7.1, y: -7, z: 0.9, giro: 216, alto: 20, radio: 8.2, riego: 1 },
  "jardines-diseno": { ...jardin, x: -6.9, y: -8, z: 0.3, giro: 222, alto: 42, radio: 5.4, flores: 0, vive: (e, s) => { const q = s % 11; e.flores = suave(0.3, 7, q) * (1 - suave(10.4, 11, q)); } },

  "proceso-1": { ...paso, giro: 250, signo1: 1 },
  "proceso-2": { ...paso, giro: 178, signo2: 1 },
  "proceso-3": { ...paso, giro: 106, signo3: 1 },
  "proceso-4": { ...paso, giro: 34, llave: 1, z: 2 },
  "proceso-5": { ...paso, giro: -38, signo4: 1 },

  porque: { ...der, cx: 0.02, cy: -0.1, mw: 0.7, mh: 0.62, tr: 1, tg: 0.6, tb: 0.35, sr: 0.35, sg: 0.08, sb: 0, sa: 0.36, x: 1, y: 0, z: 0.6, giro: -62, alto: 25, radio: 11.5, m: { ...alto, radio: 13.4 } },
  zonas: { ...hielo, mapa: 1, x: 10, y: -16, z: 0, giro: 262, alto: 47, radio: 168, lente: 26, cx: 0.37, cy: -0.04, mw: 0.66, mh: 0.86, sa: 0.2, c: { cx: 0.56, cy: 0.06 }, m: { ...alto, radio: 178, giro: 268, alto: 52, x: 0, y: -8, mw: 1.06, mh: 0.48, cy: 0.1 } },
  preguntas: { ...izq, tr: 0.62, tg: 0.5, tb: 1, sr: 0.12, sg: 0.04, sb: 0.35, sa: 0.45, tarde: 0.55, giro: -130, alto: 30, x: 0, y: -1, z: 0.5, radio: 16.5, cx: -0.5, cy: -0.42, mw: 0.46, mh: 0.54, m: { ...alto, radio: 14.4 } },
  disfruta: { tarde: 1, luces: 0.85, tr: 0.75, tg: 0.35, tb: 0.5, sr: 0.1, sg: 0.02, sb: 0.15, sa: 0.5, x: -0.6, y: 1.6, z: 0.4, giro: 108, alto: 19, radio: 12.4, cx: 0.17, cy: -0.18, mw: 0.76, mh: 0.66, c: { cx: 0.26, cy: -0.09, mh: 0.6 }, m: { ...alto, cy: -0.02, mh: 0.46, radio: 16 } },
  cotiza: { ...izq, tarde: 1, luces: 1, tr: 0.2, tg: 0.1, tb: 0.35, sr: 0, sg: 0, sb: 0.08, sa: 0.55, x: -1, y: 5.8, z: 0.3, giro: 118, alto: 22, radio: 12.6, cx: -0.5, cy: -0.48, mw: 0.52, mh: 0.56, m: { ...alto, x: -0.6, y: 2.2, radio: 14 } },
};
