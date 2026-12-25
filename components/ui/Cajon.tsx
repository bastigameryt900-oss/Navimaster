import type { CSSProperties, ReactNode } from "react";
import type { Mundo } from "@/lib/paleta";
import { Mas } from "./Iconos";

/** El turno de cada renglón al desplegarse; pasados los primeros, bajan juntos. */
export const turno = (i: number) => ({ "--i": Math.min(i, 7) }) as CSSProperties;

/** Lo que se despliega: crece y sus renglones (clase `dobla`) bajan uno detrás de otro, como una hoja plegada. */
export const Pliegue = ({ id, abierto, className = "", children }: { id: string; abierto: boolean; className?: string; children: ReactNode }) => (
  <div id={id} className={`pliegue ${className}`} data-abierto={abierto} inert={!abierto}>
    <div>{children}</div>
  </div>
);

/** Una pregunta o un punto de un texto: el título queda siempre a la vista y, al abrirlo, se llena de su color. */
export function Cajon({
  id,
  mundo,
  titulo,
  numero,
  nivel: Titulo = "h3",
  abierto,
  alTocar,
  children,
}: {
  id: string;
  mundo: Mundo;
  titulo: string;
  numero?: number;
  nivel?: "h2" | "h3";
  abierto: boolean;
  alTocar: () => void;
  children: ReactNode;
}) {
  return (
    <div className="cajon gajo" data-mundo={mundo} data-abierto={abierto}>
      <Titulo>
        <button type="button" className="cajon-cabeza" aria-expanded={abierto} aria-controls={id} onClick={alTocar}>
          {numero && <span className="cajon-numero">{numero}</span>}
          <span className="cajon-titulo">{titulo}</span>
          <span className="cajon-abre gajo" aria-hidden="true">
            <Mas />
          </span>
        </button>
      </Titulo>
      <Pliegue id={id} abierto={abierto}>
        {children}
      </Pliegue>
    </div>
  );
}
