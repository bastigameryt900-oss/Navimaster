/**
 * Paso 1: lee los catálogos públicos y guarda cada respuesta en caché.
 *   node scripts/precios/leer.ts [cl ar pe ...]
 *
 * Una lectura de menos de 12 horas se reutiliza: así se puede retomar sin volver a pedirle todo a las tiendas.
 */
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buscarEn, CON_COMPARACION, FUENTES } from "../../src/lib/tiendas/fuentes.ts";
import { TiendaNoDisponible, type Fuente } from "../../src/lib/tiendas/tipos.ts";
import { BUSQUEDAS } from "./busquedas/index.ts";
import { FRESCOS } from "./frescos.ts";

const CACHE = process.env.PRECIOS_CACHE ?? join(import.meta.dirname, ".cache");
const PAUSA = 700;
const VIGENCIA = 12 * 3_600_000;
const paises = process.argv.slice(2).length ? process.argv.slice(2) : CON_COMPARACION;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const reciente = (ruta: string) => Date.now() - (statSync(ruta, { throwIfNoEntry: false })?.mtimeMs ?? 0) < VIGENCIA;
const archivo = (tienda: string, q: string) => join(CACHE, tienda, `${q.normalize("NFD").replace(/[^\w]+/g, "-").toLowerCase()}.json`);

async function leerTienda(fuente: Fuente, textos: string[]) {
  mkdirSync(join(CACHE, fuente.tienda), { recursive: true });
  let ok = 0, fallas = 0;
  for (const q of textos) {
    const destino = archivo(fuente.tienda, q);
    if (reciente(destino)) { ok++; continue; }
    try {
      const ofertas = await buscarEn(fuente, q);
      writeFileSync(destino, JSON.stringify({ q, leido: new Date().toISOString(), ofertas }));
      ok++;
    } catch (e) {
      fallas++;
      // Si el sitio pide no leer, se detiene esa tienda.
      if (e instanceof TiendaNoDisponible && [401, 403, 429].includes(e.estado)) {
        console.log(`${fuente.tienda}: ${e.message}. Se deja de leer esta tienda.`);
        break;
      }
      if (fallas > 8) { console.log(`${fuente.tienda}: demasiadas fallas (${(e as Error).message})`); break; }
    }
    await espera(PAUSA);
  }
  console.log(`${fuente.tienda}: ${ok}/${textos.length} búsquedas, ${fallas} fallas`);
}

await Promise.all(
  paises.flatMap((p) => {
    const textos = [...BUSQUEDAS[p], ...(FRESCOS[p]?.lista ?? [])].map((b) => b.q);
    return FUENTES[p].map((f) => leerTienda(f, [...new Set(textos)]));
  }),
);
