/**
 * Las páginas del reel, filmadas tal como están publicadas: un recorrido corto por cada una, con toques de verdad.
 *
 *   node scripts/video/paginas.mjs carpeta [alpaso,kenpo,aurora]
 *
 * Por página deja carpeta/<id>/0000.jpg… (un cuadro por cada cuadro del video) y toques.json, por dónde pasa el dedo.
 * Con DE_KENPO=http://127.0.0.1:4292/ (DE_ y el id) la página se filma desde otra dirección.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { abrir } from "./camara.mjs";

/** El hueco de la página en un teléfono de 390 × 844: arriba va la barra de estado. */
export const VISTA = { ancho: 390, alto: 797, escala: 2.5 };
const TOQUE = 3;
const suave = (x) => x * x * x * (x * (6 * x - 15) + 10);

/** En qué cuadro de su escena el cinturón del teléfono llega a cada grado: cada medio pulso, del blanco al negro. */
export const GRADOS = [["blanco", 0], ["amarillo", 60], ["naranjo", 68], ["purpura", 75], ["azul", 83], ["verde", 90], ["cafe", 98], ["negro", 105]];

/**
 * `en` es el cuadro; `toca` aprieta, `corre` desplaza hasta dejar un elemento a la altura `deja`
 * (con `corta` se salta lo del medio) y `desliza` mueve hacia el lado una fila de tarjetas.
 */
export const PAGINAS = {
  alpaso: {
    url: "https://alpasofoodtruck.shop/",
    cuadros: 124,
    espera: 110,
    pasos: [
      { en: 34, toca: ".ofrece--completo" },
      { en: 50, corre: '[data-cantidad="churrasco-italiano"]', deja: 0.42, dura: 18 },
      { en: 72, toca: '[data-cantidad="churrasco-italiano"] [data-suma]' },
      { en: 84, corre: "#pedido", deja: 0.1, dura: 18 },
    ],
  },
  kenpo: {
    url: "https://kenpokaratepowerevolution.life/",
    cuadros: 124,
    espera: 110,
    difumina: [{ cual: "#inicio img.hero-img", fuerza: 7 }],
    pasos: [
      { en: 17, corre: "#cinturones", deja: -0.06, dura: 19, corta: 900 },
      { en: 46, corre: ".belt-card:nth-child(1)", deja: 0.1, dura: 8 },
      ...GRADOS.slice(1).map(([grado, en], i) => ({ en: en - 6, corre: `.belt-card:nth-child(${grado === "negro" ? 10 : i + 2})`, deja: 0.1, dura: 7 })),
    ],
  },
  // La versión con las tarjetas de cinturones en una fila.
  "kenpo-fila": {
    url: "https://kenpokaratepowerevolution.life/",
    cuadros: 124,
    espera: 110,
    difumina: [{ cual: ".hero img", fuerza: 7 }],
    pasos: [
      { en: 17, corre: "#cinturones", deja: 0.02, dura: 19, corta: 900 },
      ...GRADOS.slice(1).map(([grado, en], i) => ({ en: en - 6, desliza: ".cint-rail", hasta: `.cint-rail > :nth-child(${grado === "negro" ? 10 : i + 2})`, dura: 7 })),
    ],
  },
  aurora: {
    url: "https://aurorastudios.shop/",
    cuadros: 124,
    espera: 130,
    antes: () => {
      [...document.querySelectorAll("button")].find((b) => /entendido/i.test(b.textContent))?.click();
      // El nombre de quien encargó cada página no hace falta en un aviso.
      for (const e of document.querySelectorAll("#proyectos *")) if (!e.children.length && /cliente:/i.test(e.textContent)) e.textContent = e.textContent.replace(/\.?\s*cliente:.*/i, "");
    },
    difumina: [{ cual: "#proyectos img[src*=kenpo-portada-1]", fuerza: 2, zonas: [[0.6, 0.2, 0.735, 0.52], [0, 0.24, 0.085, 0.52], [0.085, 0.2, 0.6, 0.285], [0.92, 0.24, 0.97, 0.37]] }, { cual: "#proyectos img[src*=kenpo-portada-m]", fuerza: 1.6, zonas: [[0, 0.34, 1, 0.62]] }],
    pasos: [
      { en: 34, corre: "#servicios", deja: 0.05, dura: 20 },
      { en: 62, corre: "#proyectos", deja: 0.034, dura: 28 },
    ],
  },
};

export async function filmar(id, carpeta) {
  const { url, cuadros, espera = 60, antes, difumina, pasos } = PAGINAS[id];
  const cam = await abrir({ url: process.env[`DE_${id.toUpperCase().replace("-", "_")}`] ?? url, ...VISTA });
  mkdirSync(carpeta, { recursive: true });
  // Nada sale de la página: los enlaces externos no se abren.
  await cam.p.evaluate(() => {
    window.open = () => null;
    addEventListener("click", (e) => { const a = e.target.closest?.("a[href]"); if (a && new URL(a.href, location.href).origin !== location.origin) e.preventDefault(); }, true);
    addEventListener("submit", (e) => e.preventDefault(), true);
  });
  await cam.mientras(cam.p.evaluate(() => document.fonts.ready.then(() => 0)));
  await cam.pasar(30);
  // Una pasada rápida por toda la página, para que lleguen las fotos que esperan a verse.
  const alto = await cam.p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < alto; y += 560) {
    await cam.p.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y);
    await cam.pasar(3);
    await new Promise((f) => setTimeout(f, 40));
  }
  // Lo mismo con las filas que se mueven hacia el lado.
  for (const { desliza, hasta } of pasos.filter((p) => p.desliza)) {
    await cam.p.evaluate(([fila, cual]) => {
      const e = document.querySelector(fila), d = document.querySelector(cual);
      e.style.scrollSnapType = "none";
      e.scrollIntoView({ block: "center", behavior: "instant" });
      e.scrollTo({ left: e.scrollLeft + d.getBoundingClientRect().left - e.getBoundingClientRect().left, behavior: "instant" });
    }, [desliza, hasta]);
    await cam.pasar(6);
  }
  if (antes) await cam.p.evaluate(antes);
  // Las caras de las fotos de grupo van borrosas.
  await cam.p.evaluate((todas) => {
    for (const { cual, fuerza, zonas } of todas)
      for (const i of document.querySelectorAll(cual)) {
        if (!i.naturalWidth || !i.offsetHeight) continue;
        const l = Object.assign(document.createElement("canvas"), { width: i.naturalWidth, height: i.naturalHeight }), x = l.getContext("2d"), { width: w, height: h } = l;
        x.drawImage(i, 0, 0);
        x.filter = `blur(${(fuerza * h) / i.offsetHeight}px)`;
        for (const [x0, y0, x1, y1] of zonas ?? [[0, 0, 1, 1]]) {
          x.save();
          x.beginPath();
          x.rect(x0 * w, y0 * h, (x1 - x0) * w, (y1 - y0) * h);
          x.clip();
          x.drawImage(i, -w * 0.02, -h * 0.02, w * 1.04, h * 1.04);
          x.restore();
        }
        i.removeAttribute("srcset");
        i.src = l.toDataURL("image/jpeg", 0.92);
      }
  }, difumina ?? []);
  await cam.p.evaluate((filas) => {
    for (const f of filas) document.querySelector(f).scrollTo({ left: 0, behavior: "instant" });
    scrollTo({ top: 0, behavior: "instant" });
  }, pasos.flatMap((p) => p.desliza ?? []));
  await cam.pasar(espera);
  const toques = [];
  for (let n = 0; n < cuadros; n++) {
    for (const p of pasos) {
      const f = n - p.en;
      if (p.toca && f === 0) {
        p.punto = await cam.donde(p.toca, p.cual);
        if (!p.mudo) cam.dedo("touchStart", p.punto);
        toques.push({ n, tipo: "baja", x: Math.round(p.punto.x), y: Math.round(p.punto.y) });
      } else if (p.toca && f === TOQUE) {
        if (!p.mudo) cam.dedo("touchEnd");
        toques.push({ n, tipo: "sube", x: Math.round(p.punto.x), y: Math.round(p.punto.y) });
      } else if (p.corre !== undefined && f >= 0 && f <= p.dura) {
        if (f === 0)
          [p.y0, p.y1] = await cam.p.evaluate(([a, deja]) => [scrollY, typeof a === "number" ? a : document.querySelector(a).getBoundingClientRect().top + scrollY - innerHeight * deja], [p.corre, p.deja ?? 0.1]);
        const s = suave(f / p.dura), va = p.y1 - p.y0;
        // Parte y llega de verdad; lo que se salta es el medio, donde igual no se alcanza a ver nada.
        const y = p.corta && Math.abs(va) > p.corta * 2 ? (s < 0.5 ? p.y0 + Math.sign(va) * p.corta * 2 * s : p.y1 - Math.sign(va) * p.corta * 2 * (1 - s)) : p.y0 + va * s;
        await cam.p.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y);
      } else if (p.desliza && f >= 0 && f <= p.dura) {
        await cam.p.evaluate(([fila, hasta, parte, s]) => {
          const e = document.querySelector(fila), d = document.querySelector(hasta);
          e.style.scrollSnapType = "none";
          if (parte) e.dataset.desde = e.scrollLeft;
          const fin = e.scrollLeft + d.getBoundingClientRect().left - e.getBoundingClientRect().left - (e.clientWidth - d.offsetWidth) / 2;
          e.scrollTo({ left: +e.dataset.desde + (fin - e.dataset.desde) * s, behavior: "instant" });
        }, [p.desliza, p.hasta, f === 0, suave(f / p.dura)]);
      }
    }
    await cam.foto(join(carpeta, `${String(n).padStart(4, "0")}.jpg`));
  }
  const color = await cam.p.evaluate(() => document.querySelector('meta[name="theme-color"]')?.content ?? "#000000");
  writeFileSync(join(carpeta, "toques.json"), JSON.stringify({ cuadros, color, toques }));
  await cam.cerrar();
  console.log(id, cuadros, "cuadros", color, toques.length, "toques");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [salida, cuales] = process.argv.slice(2);
  await Promise.all((cuales?.split(",") ?? Object.keys(PAGINAS)).map((id) => filmar(id, join(salida, id))));
}
