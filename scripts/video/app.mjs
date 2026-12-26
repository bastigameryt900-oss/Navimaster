/**
 * La app de verdad, filmada para el anuncio: un recorrido con toques reales que calza con la voz.
 * Deja un cuadro por cada cuadro del video y, en toques.json, por dónde pasa el dedo y el mensaje que armó la app.
 */
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { abrir } from "./camara.mjs";
import { bucles, INICIO } from "./cuadros.mjs";
import { RAIZ, servir } from "./servidor.mjs";

/** Puntos de la pantalla del teléfono, y píxeles por punto con que se filma. */
export const PANTALLA = { ancho: 390, alto: 844, escala: 2.5, arriba: 40, abajo: 20 };
const TOQUE = 3; // cuadros que el dedo se queda apoyado

const suave = (x) => x * x * x * (x * (6 * x - 15) + 10);

/** El recorrido, en cuadros del video. `de` dice en qué cuadro empieza cada escena. */
const recorrido = (de) => [
  { en: de.app + 54, arrastra: [[80, 262], [330, 250]], dura: 9 }, // Gira el anillo.
  { en: de.eliges + 3, toca: '.pestana[href*="servicios"]' },
  { en: de.eliges + 42, corre: 745, dura: 20 },
  { en: de.eliges + 68, corre: 1180, dura: 18 },
  { en: de.armas + 3, toca: '.pestana[href*="cotizar"]' },
  { en: de.armas + 33, corre: 347, dura: 15 },
  { en: de.armas + 51, toca: '.grupo-cabeza[name="web"]' },
  { en: de.armas + 69, toca: '.grupo[data-abierto="true"] .grupo-opcion label', cual: 1 },
  { en: de.armas + 86, toca: '.grupo-cabeza[name="reels"]' },
  { en: de.armas + 103, toca: '.grupo[data-abierto="true"] .grupo-opcion label', cual: 1 },
  { en: de.armas + 112, llena: { nombre: "Camila Rojas", correo: "camila@correo.cl", descripcion: "Quiero una página web para mostrar mis productos y un reel para presentarla." } },
  { en: de.mandas - 3, corre: ".cotizar button[type=submit]", dura: 15 },
  { en: de.mandas + 15, toca: ".cotizar button[type=submit]" },
];

/** Escribe en los campos como si alguien lo hubiera hecho, y acepta el aviso. */
function llenar(datos) {
  for (const [id, texto] of Object.entries(datos)) {
    const campo = document.getElementById(id);
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(campo), "value").set.call(campo, texto);
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  }
  document.querySelector('[name="acepta"]').click();
}

export async function filmar(de, hasta, carpeta) {
  if (!existsSync(join(RAIZ, "out/index.html"))) throw new Error("Falta la app compilada: npx next build");
  rmSync(carpeta, { recursive: true, force: true });
  const deBucles = bucles(carpeta);
  const servidor = await servir((ruta) => deBucles(ruta) ?? join(RAIZ, "out", ruta.endsWith("/") ? `${ruta}index.html` : ruta));
  const { ancho, alto, escala, arriba, abajo } = PANTALLA;
  const cam = await abrir({ url: `${servidor.url}/`, ancho, alto, escala, inicio: INICIO, margenes: { top: arriba, bottom: abajo } });
  // La cotización no sale de aquí: WhatsApp no se abre, solo se anota lo que se le iba a mandar.
  await cam.p.evaluate(() => void (HTMLAnchorElement.prototype.click = function () { window.enviado = this.href; }));
  await cam.mientras(cam.p.evaluate((ids) => window.cargarBucles(ids), Object.keys(INICIO)));
  const pasos = recorrido(de);
  const toques = [];
  const apunta = (n, tipo, { x, y }) => toques.push({ n, tipo, x: Math.round(x), y: Math.round(y) });
  const desde = de.app - 6;
  await cam.pasar(20);
  for (let n = desde; n < hasta; n++) {
    for (const p of pasos) {
      const f = n - p.en;
      if (p.toca && f === 0) {
        p.punto = await cam.donde(p.toca, p.cual);
        cam.dedo("touchStart", p.punto);
        apunta(n, "baja", p.punto);
      } else if (p.toca && f === TOQUE) {
        cam.dedo("touchEnd");
        apunta(n, "sube", p.punto);
      } else if (p.arrastra && f >= 0 && f <= p.dura) {
        const [[x0, y0], [x1, y1]] = p.arrastra;
        const k = (f / p.dura) ** 1.4;
        const punto = { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k };
        cam.dedo(f === 0 ? "touchStart" : f === p.dura ? "touchEnd" : "touchMove", punto);
        apunta(n, f === 0 ? "baja" : f === p.dura ? "sube" : "mueve", punto);
      } else if (p.llena && f === 0) await cam.p.evaluate(llenar, p.llena);
      else if (p.corre && f >= 0 && f <= p.dura) {
        if (f === 0)
          [p.y0, p.y1] = await cam.p.evaluate((a) => [scrollY, typeof a === "number" ? a : document.querySelector(a).getBoundingClientRect().top + scrollY - innerHeight * 0.52], p.corre);
        await cam.p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), p.y0 + (p.y1 - p.y0) * suave(f / p.dura));
        // El dedo empuja la página la primera mitad; el resto es vuelo.
        const vuelo = Math.round(p.dura * 0.5);
        if (f <= vuelo) apunta(n, f === 0 ? "baja" : f === vuelo ? "sube" : "mueve", { x: 300, y: Math.max(150, 640 - (p.y1 - p.y0) * suave(f / p.dura)) });
      }
    }
    await cam.foto(join(carpeta, `${n}.jpg`));
  }
  const mensaje = new URL(await cam.p.evaluate(() => window.enviado)).searchParams.get("text");
  writeFileSync(join(carpeta, "toques.json"), JSON.stringify({ desde, hasta, toques, mensaje }));
  await cam.cerrar();
  servidor.cerrar();
}
