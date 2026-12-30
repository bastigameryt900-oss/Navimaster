import type { ReactNode } from "react";
import { Justo } from "./Justo";

/** Página de "algo no salió": siempre con una salida a mano. */
export function Aviso({ titulo, children, acciones }: { titulo: string; children: ReactNode; acciones: ReactNode }) {
  return (
    <section className="envoltura flex min-h-[62dvh] flex-col items-start justify-center gap-6 py-16">
      <Justo tamano={96} contorno />
      <h1 className="cartel max-w-[14ch] text-[clamp(3rem,14vw,5.500rem)]">{titulo}</h1>
      <p className="max-w-[48ch] text-lg text-texto-2">{children}</p>
      <div className="flex flex-wrap gap-3">{acciones}</div>
    </section>
  );
}
