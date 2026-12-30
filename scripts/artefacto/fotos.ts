/**
 * Reemplazo de src/lib/fotos.ts: las fotos van al lado de la página. Una página publicada admite 512 archivos, así
 * que las de los productos menos buscados van juntas en fotos/<pais>/aparte-N.json y se bajan recién al mostrarlas.
 */
import { use } from "react";
import type { PaisId } from "@/lib/tipos";

type Paquete = Map<string, string>;
const NADA = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

const enPaquete = new Map<string, string>();
const paquetes = new Map<string, Promise<Paquete>>();

export function anotarPaquetes(pais: PaisId, aparte: string[][]) {
  aparte.forEach((ids, i) => ids.forEach((id) => enPaquete.set(`${pais}/${id}`, `fotos/${pais}/aparte-${i}.json`)));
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
  const archivo = enPaquete.get(`${pais}/${id}`);
  if (!archivo) return `fotos/${pais}/${id}.webp`;
  // eslint-disable-next-line react-hooks/rules-of-hooks -- `use` sí puede ir en un `if`, y esto solo se llama al dibujar
  return use(abrir(archivo)).get(id) ?? NADA;
};
