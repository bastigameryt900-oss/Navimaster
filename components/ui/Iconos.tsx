import { useId, type CSSProperties, type SVGProps } from "react";
import { A, BOLA, TRAZO_GAJO, gajo, gajosDelLogo } from "@/lib/logo";

const GAJOS = gajosDelLogo();

/**
 * Iconos propios. Las piezas llevan clases `i-…` que animaciones.css mueve
 * cuando el botón que los contiene recibe `data-tocado` (ver lib/movimiento.ts).
 */
type Props = SVGProps<SVGSVGElement>;

function Icono({ children, className = "", ...p }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`icono ${className}`}
      {...p}
    >
      {children}
    </svg>
  );
}

/** El logo: el anillo de gajos con la A y su bola en medio. Al tocarlo, da la ola. */
export const Marca = ({ className = "", ...p }: Props) => (
  <svg viewBox="0 0 100 100" className={`marca ${className}`} aria-hidden="true" {...p}>
    <circle className="marca-plato" cx="50" cy="50" r="51" />
    {GAJOS.map(({ color, d }, i) => (
      <path key={i} className="marca-gajo" style={{ "--k": i } as CSSProperties} d={d} fill={`var(--${color})`} stroke={`var(--${color})`} strokeWidth={TRAZO_GAJO} strokeLinejoin="round" />
    ))}
    <path className="marca-a" pathLength={1} d={A.d} fill="none" stroke="currentColor" strokeWidth={A.trazo} strokeLinecap="round" strokeLinejoin="round" />
    <circle className="marca-bola" cx={BOLA.x} cy={BOLA.y} r={BOLA.r} fill="var(--amarillo)" />
  </svg>
);

/** La A con su bola, en trazo de icono: es el inicio. */
export const Inicial = (p: Props) => (
  <Icono {...p}>
    <path className="i-arco" strokeWidth={3} d="M4.8 19.4 12 5l7.2 14.4" />
    <circle className="i-bola" stroke="none" fill="currentColor" cx="12" cy="18" r="2.7" />
  </Icono>
);

export const Etiqueta = (p: Props) => (
  <Icono {...p}>
    <g className="i-etiqueta">
      <path d="M4 5.8A1.8 1.8 0 0 1 5.8 4h6a2 2 0 0 1 1.4.6l6.5 6.5a2 2 0 0 1 0 2.8l-5.8 5.8a2 2 0 0 1-2.8 0l-6.5-6.5A2 2 0 0 1 4 11.8Z" />
      <circle cx="8.6" cy="8.6" r="1.1" fill="currentColor" stroke="none" />
    </g>
  </Icono>
);

export const Ventana = (p: Props) => (
  <Icono {...p}>
    <rect className="i-ventana" x="3" y="4.5" width="18" height="15" rx="2.6" />
    <path className="i-ventana" d="M3 9h18" />
    <g className="i-contenido">
      <path d="M7 12.6h5" />
      <path d="M7 16h8" />
    </g>
  </Icono>
);

export const Globo = (p: Props) => (
  <Icono {...p}>
    <path className="i-globo" d="M6 4.5h12A2.5 2.5 0 0 1 20.5 7v7.5a2.5 2.5 0 0 1-2.5 2.5h-6.2L7.4 20.3a.6.6 0 0 1-1-.5V17H6a2.5 2.5 0 0 1-2.5-2.5V7A2.5 2.5 0 0 1 6 4.5Z" />
    <path className="i-linea" pathLength={1} d="M7.6 9h8.8" />
    <path className="i-linea" pathLength={1} d="M7.6 12.7h5.2" />
  </Icono>
);

const RAYOS = Array.from({ length: 8 }, (_, i) => gajo(i * 45, 10, 7.9, 10.6, 0.3, [12, 12])).join("");

/** De día, un sol de gajos; de noche los rayos se guardan y queda la luna. Sigue a --dia, como los colores. */
export const Luz = (p: Props) => {
  const id = useId();
  return (
    <Icono {...p}>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <path fill="#fff" stroke="none" d="M0 0h24v24H0z" />
        <circle className="i-eclipse" cx="25.5" cy="2.5" r="7.4" fill="#000" stroke="none" />
      </mask>
      <g className="i-luz">
        <path className="i-rayos" fill="currentColor" strokeWidth={1.2} d={RAYOS} />
        <g mask={`url(#${id})`}>
          <circle className="i-astro" cx="12" cy="12" r="5" fill="currentColor" stroke="none" />
        </g>
      </g>
    </Icono>
  );
};

/** Girar algo con el dedo, de lado a lado. */
export const Girar = (p: Props) => (
  <Icono strokeWidth={2.6} {...p}>
    <path d="M3 9.5c0 3.6 4 6.5 9 6.5s9-2.9 9-6.5" />
    <path d="M.8 12.4 3 9.3l3.2 2M23.2 12.4 21 9.3l-3.2 2" />
  </Icono>
);

export const Repetir = (p: Props) => (
  <Icono strokeWidth={2.4} {...p}>
    <g className="i-repite">
      <path d="M19.6 12a7.6 7.6 0 1 1-2.2-5.4" />
      <path d="M19.9 3.2v4.2h-4.2" />
    </g>
  </Icono>
);

export const Atras = (p: Props) => (
  <Icono {...p}>
    <g className="i-atras">
      <path d="M20 12H5" />
      <path d="m11 5.5-6.5 6.5 6.5 6.5" />
    </g>
  </Icono>
);

export const Adelante = (p: Props) => (
  <Icono {...p}>
    <g className="i-adelante">
      <path d="M4 12h15" />
      <path d="m13 5.5 6.5 6.5-6.5 6.5" />
    </g>
  </Icono>
);

export const Compartir = (p: Props) => (
  <Icono {...p}>
    <path d="M7.5 10.5H7a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5.5a2 2 0 0 0-2-2h-.5" />
    <g className="i-sube">
      <path d="M12 14.5V4" />
      <path d="M8.5 7.2 12 3.7l3.5 3.5" />
    </g>
  </Icono>
);

export const Descargar = (p: Props) => (
  <Icono {...p}>
    <path d="M4.5 15.5V18a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.5" />
    <g className="i-baja">
      <path d="M12 4v11" />
      <path d="m7.5 11 4.5 4.5 4.5-4.5" />
    </g>
  </Icono>
);

export const Mas = (p: Props) => (
  <Icono strokeWidth={2.4} {...p}>
    <g className="i-mas">
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </g>
  </Icono>
);

export const Menos = (p: Props) => (
  <Icono strokeWidth={2.4} {...p}>
    <path className="i-menos" d="M5 12h14" />
  </Icono>
);

export const Cerrar = (p: Props) => (
  <Icono strokeWidth={2.4} {...p}>
    <g className="i-cerrar">
      <path d="m6.5 6.5 11 11" />
      <path d="m17.5 6.5-11 11" />
    </g>
  </Icono>
);

export const Listo = (p: Props) => (
  <Icono strokeWidth={2.7} {...p}>
    <path className="i-listo" pathLength={1} d="m5 12.8 4.6 4.7L19 7" />
  </Icono>
);

export const Externo = (p: Props) => (
  <Icono {...p}>
    <g className="i-externo">
      <path d="M7 17 17 7" />
      <path d="M8.5 7H17v8.5" />
    </g>
  </Icono>
);

export const Reproducir = (p: Props) => (
  <Icono {...p}>
    <path className="i-play" fill="currentColor" d="M8 5.8c0-.9 1-1.5 1.8-1l9.2 6.2c.7.5.7 1.5 0 2l-9.2 6.2c-.8.5-1.8-.1-1.8-1V5.8Z" />
  </Icono>
);

export const Pausa = (p: Props) => (
  <Icono strokeWidth={3.6} {...p}>
    <g className="i-play">
      <path d="M9 6v12" />
      <path d="M15 6v12" />
    </g>
  </Icono>
);

export const Sonido = ({ activo, ...p }: Props & { activo: boolean }) => (
  <Icono {...p}>
    <path fill="currentColor" d="M4 10v4a1 1 0 0 0 1 1h2.6l4 3.3a.7.7 0 0 0 1.1-.5V6.2a.7.7 0 0 0-1.1-.5L7.6 9H5a1 1 0 0 0-1 1Z" />
    {activo ? (
      <g className="i-ondas">
        <path d="M16 9.2a4 4 0 0 1 0 5.6" />
        <path d="M18.6 6.7a7.6 7.6 0 0 1 0 10.6" />
      </g>
    ) : (
      <g className="i-cerrar">
        <path d="m16.3 9.8 4.4 4.4" />
        <path d="m20.7 9.8-4.4 4.4" />
      </g>
    )}
  </Icono>
);

export const Estrella = (p: Props) => (
  <Icono strokeWidth={1.5} {...p}>
    <path
      className="i-estrella"
      fill="var(--amarillo)"
      stroke="currentColor"
      d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9Z"
    />
  </Icono>
);

export const Instagram = (p: Props) => (
  <Icono {...p}>
    <rect className="i-ventana" x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle className="i-lente" cx="12" cy="12" r="4" />
    <circle cx="16.8" cy="7.2" r="1.1" fill="currentColor" stroke="none" />
  </Icono>
);

export const WhatsApp = ({ className = "", ...p }: Props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={`icono ${className}`} {...p}>
    <path
      className="i-telefono"
      d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347"
    />
    <path d="M12.051 21.785h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  </svg>
);
