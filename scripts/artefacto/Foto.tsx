/** Reemplazo de src/componentes/Foto.tsx: la misma foto, que espera sola si viene en un paquete (ver fotos.ts). */
import { Suspense } from "react";
import { rutaFoto } from "@/lib/fotos";
import type { PaisId, Producto } from "@/lib/tipos";

type Props = { pais: PaisId; p: Pick<Producto, "id" | "nombre">; prioridad?: boolean; className?: string; tamano?: number };

function Imagen({ pais, p, prioridad = false, className = "parado", tamano = 384 }: Props) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={rutaFoto(pais, p.id)} alt="" width={tamano} height={tamano} loading={prioridad ? "eager" : "lazy"} fetchPriority={prioridad ? "high" : "auto"} decoding="async" draggable={false} className={className} />;
}
export const Foto = (x: Props) => <Suspense fallback={<span className={x.className ?? "parado"} />}><Imagen {...x} /></Suspense>;
