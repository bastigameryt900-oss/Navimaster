// Trae el modelo y las imágenes del patio. El modelo viaja comprimido; si el navegador no sabe abrirlo, baja la copia sin comprimir.
import { angosta } from "./util.js";

const apple = /Apple/.test(navigator.vendor || ""), chica = () => angosta.matches || (navigator.deviceMemory || 8) <= 4 || navigator.connection?.saveData;
const trae = async (r) => { const x = await fetch(r); if (!x.ok) throw new Error(`${r}: ${x.status}`); return x; };

async function modelo() {
  if (typeof DecompressionStream === "function") {
    try {
      const b = await (await trae(RUTAS.paquete)).arrayBuffer(), c = new Uint8Array(b, 0, 2);
      if (c[0] !== 0x1f || c[1] !== 0x8b) return b; // El servidor ya lo entregó abierto.
      return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    } catch { /* sigue con la copia */ }
  }
  return (await trae(RUTAS.modelo)).arrayBuffer();
}
async function imagen(nombre) {
  const lado = nombre.startsWith("luz-") ? (chica() ? "-1024" : "-2048") : "", ruta = RUTAS[nombre + lado] ?? RUTAS[nombre];
  if (!apple && typeof createImageBitmap === "function") return createImageBitmap(await (await trae(ruta)).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const i = new Image(); i.decoding = "async"; i.src = ruta; await i.decode(); return i;
}
export const carga = { modelo, imagen };
