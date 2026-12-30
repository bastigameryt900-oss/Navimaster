"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icono } from "./Iconos";

/**
 * Panel modal: sube desde abajo en el celular y entra por el costado (o al centro) en pantallas grandes.
 * El del costado ocupa todo el alto y su contenido maneja su propio scroll.
 */
export function Hoja({ abierta, alCerrar, titulo, icono, lado = "centro", children }: { abierta: boolean; alCerrar: () => void; titulo: string; icono?: ReactNode; lado?: "centro" | "derecha"; children: ReactNode }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierta && !d.open) d.showModal();
    if (!abierta && d.open) d.close();
  }, [abierta]);
  return (
    <dialog ref={dialogo} className={`hoja hoja-${lado}`} aria-label={titulo} onClose={alCerrar} onClick={(e) => e.target === e.currentTarget && alCerrar()}>
      {abierta && (
        <div className={`flex max-h-[inherit] flex-col ${lado === "derecha" ? "h-[88dvh] min-[700px]:h-full" : ""}`}>
          <div className="flex items-center gap-3 px-5 pb-2 pt-4">
            {icono}
            <h2 className="text-xl font-extrabold [font-stretch:85%]">{titulo}</h2>
            <button type="button" className="redondo -mr-2 ml-auto hover:bg-pared" aria-label="Cerrar" onClick={alCerrar}><Icono nombre="cerrar" /></button>
          </div>
          {lado === "derecha" ? children : <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(20px,env(safe-area-inset-bottom))]">{children}</div>}
        </div>
      )}
    </dialog>
  );
}
