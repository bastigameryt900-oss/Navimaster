import type { CSSProperties } from "react";
import { FILA } from "@/lib/paleta";

/**
 * Una fila de gajos en el borde de una sección: de pie sobre ella, como el público en la
 * grada, o colgando. Cada uno se inclina según su sitio, y al pasar por la pantalla dan la ola.
 */
export function Grada({ n = 16, desde = 0, cuelga = false }: { n?: number; desde?: number; cuelga?: boolean }) {
  return (
    <div className="grada" data-cuelga={cuelga || undefined} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const lado = 0.5 - i / (n - 1);
        const alto = 0.62 + 0.2 * Math.sin(i * 1.9 + desde) * Math.cos(i * 0.7);
        return (
          <i
            key={i}
            style={
              {
                "--c": `var(--${COLOR_CSS[FILA[(i + desde) % FILA.length]]})`,
                "--h": alto.toFixed(2),
                "--s": `${((cuelga ? -lado : lado) * 34).toFixed(1)}deg`,
                "--k": (i / (n - 1)).toFixed(2),
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

/** `rojoHondo` en lib/paleta.ts es `--rojo-hondo` en globals.css. */
const COLOR_CSS = Object.fromEntries(FILA.map((c) => [c, c.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`)]));
