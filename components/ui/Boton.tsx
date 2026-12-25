import type { ComponentProps, ReactNode } from "react";

/**
 * principal: la acción de la pantalla. whatsapp: hablar con el estudio. suave: lo secundario.
 * Todos son un gajo y por dentro les pasa la ola al tocarlos.
 */
export type Aspecto = "principal" | "whatsapp" | "suave";

type Comun = { aspecto?: Aspecto; icono?: ReactNode; antes?: ReactNode; children: ReactNode; className?: string };

function Interior({ icono, antes, children }: Pick<Comun, "icono" | "antes" | "children">) {
  return (
    <span className="boton-texto">
      {antes}
      {typeof children === "string" ? (
        // La etiqueta rueda al pasar el ratón: la copia de abajo solo es visual.
        <span className="rueda" data-copia={children}>
          <span>{children}</span>
        </span>
      ) : (
        children
      )}
      {icono}
    </span>
  );
}

export const claseBoton = (aspecto: Aspecto, extra = "") => `boton gajo ola boton-${aspecto} ${extra}`;

export function Boton({ aspecto = "principal", icono, antes, children, className = "", ...p }: Comun & ComponentProps<"button">) {
  return (
    <button type="button" className={claseBoton(aspecto, className)} {...p}>
      <Interior icono={icono} antes={antes}>
        {children}
      </Interior>
    </button>
  );
}

export function BotonEnlace({ aspecto = "principal", icono, antes, children, className = "", ...p }: Comun & ComponentProps<"a">) {
  return (
    <a className={claseBoton(aspecto, className)} {...p}>
      <Interior icono={icono} antes={antes}>
        {children}
      </Interior>
    </a>
  );
}

export function BotonIcono({
  nombre,
  children,
  className = "",
  ...p
}: { nombre: string; children: ReactNode } & ComponentProps<"button">) {
  return (
    <button type="button" aria-label={nombre} title={nombre} className={`boton-icono gajo ola ${className}`} {...p}>
      {children}
    </button>
  );
}
