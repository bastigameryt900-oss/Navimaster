/**
 * Reemplazo de src/lib/fotos.ts: las fotos van al lado de la página, numeradas en el orden del catálogo. Una página
 * publicada admite 512 archivos, así que las de los productos menos buscados van juntas en fotos/<pais>/aparte-N.json
 * y se bajan recién al mostrarlas.
 */
import { use } from "react";
import type { PaisId } from "@/lib/tipos";

type Paquete = Map<string, string>;
const NADA = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/** "cl/leche-colun-entera-1-l" → en qué archivo está su foto. */
const archivos = new Map<string, string>();
const paquetes = new Map<string, Promise<Paquete>>();

export function anotarFotos(pais: PaisId, ids: string[], aparte: string[][]) {
  aparte.forEach((suyos, i) => suyos.forEach((id) => archivos.set(`${pais}/${id}`, `fotos/${pais}/aparte-${i}.json`)));
  ids.filter((id) => !archivos.has(`${pais}/${id}`)).forEach((id, i) => archivos.set(`${pais}/${id}`, `fotos/${pais}/${i}.webp`));
}

function abrir(archivo: string): Promise<Paquete> {
  const antes = paquetes.get(archivo);
  if (antes) return antes;
  const nuevo = fetch(archivo)
    .then(async (r): Promise<Paquete> => new Map(((await r.json()) as { id: string; foto: string }[]).map((x) => [x.id, x.foto])))
    .catch((): Paquete => new Map());
  paquetes.set(archivo, nuevo);
  return nuevo;
}

export const FOTO_CANASTA = "fotos/canasta.webp";
export const rutaFoto = (pais: PaisId, id: string) => {
  const archivo = archivos.get(`${pais}/${id}`) ?? NADA;
  if (!archivo.endsWith(".json")) return archivo;
  // eslint-disable-next-line react-hooks/rules-of-hooks -- `use` sí puede ir en un `if`, y esto solo se llama al dibujar
  return use(abrir(archivo)).get(id) ?? NADA;
};
