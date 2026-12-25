/**
 * Las propuestas de logo, en todos los formatos.
 *
 *   node scripts/logos/logos.mjs <carpeta de salida>
 *   node scripts/logos/anima.mjs <carpeta de salida>      los mismos, armándose en un video
 *   node scripts/logos/lamina.mjs lamina.png              todos juntos, para elegir
 *
 * Los SVG llevan las letras en trazos (letras.json, que hace letras.py): se ven igual en cualquier programa.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { BLANCO, NOCHE } from "../../lib/paleta.ts";
import letras from "./letras.json" with { type: "json" };
import { carpetaDe, componer, LOGOS, perfil } from "./componer.mjs";

/** Un SVG dibujado para que su lado mayor mida `lado`. */
async function aPng(svg, lado) {
  const [, w, h] = svg.match(/width="([\d.]+)" height="([\d.]+)"/).map(Number);
  const k = lado / Math.max(w, h);
  return sharp(Buffer.from(svg), { density: Math.min(2400, 72 * k) }).resize(Math.round(w * k), Math.round(h * k)).png({ compressionLevel: 9 }).toBuffer();
}

const salida = process.argv[2];
await Promise.all(
  LOGOS.map(async (l) => {
    const carpeta = path.join(salida, carpetaDe(l));
    await mkdir(carpeta, { recursive: true });
    const guardar = async (archivo, svg, lado) => {
      await writeFile(path.join(carpeta, `${archivo}.svg`), svg);
      await writeFile(path.join(carpeta, `${archivo}.png`), await aPng(svg, lado));
    };
    for (const [forma, lado] of [["horizontal", 2400], ["vertical", 1600], ["simbolo", 1200]]) {
      await guardar(forma, componer(letras, l, forma), lado);
      await guardar(`${forma}-para-fondo-oscuro`, componer(letras, l, forma, { tinta: BLANCO }), lado);
      await guardar(`${forma}-negro`, componer(letras, l, forma, { tinta: "#000000", unaTinta: true }), lado);
      await guardar(`${forma}-blanco`, componer(letras, l, forma, { tinta: BLANCO, unaTinta: true }), lado);
    }
    await writeFile(path.join(carpeta, "perfil-claro.png"), await aPng(perfil(l, BLANCO, NOCHE), 1080));
    await writeFile(path.join(carpeta, "perfil-oscuro.png"), await aPng(perfil(l, NOCHE, BLANCO), 1080));
    await writeFile(path.join(carpeta, "icono-app.png"), await aPng(perfil(l, NOCHE, BLANCO), 1024));
    await writeFile(path.join(carpeta, "favicon.png"), await aPng(componer(letras, l, "simbolo", { aire: 2 }), 64));
  }),
);
console.log(LOGOS.length, "logos en", salida);
