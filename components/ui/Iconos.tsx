import type { SVGProps } from "react";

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

/** El logo de Aurora Studios sobre un lienzo de 100: el trazo de la A y el sol, que el horizonte corta por la mitad. */
export const TRAZO_A = "M16.5 81L50 15l33.5 66";
export const SOL = { cx: 50, cy: 89, r: 16.5 };

/** El logo en su placa de tinta, igual que en la web y en el icono de la app. */
export const Marca = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={`marca ${className}`} aria-hidden="true">
    <rect width="100" height="100" rx="24" fill="#15141b" />
    <rect x="1" y="1" width="98" height="98" rx="23" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="2" />
    <svg x="20" y="20" width="60" height="60" viewBox="0 0 100 100">
      <path d={TRAZO_A} fill="none" stroke="#fdfcf9" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <svg x="0" y="0" width="100" height="89" viewBox="0 0 100 89">
        <circle className="marca-sol" {...SOL} fill="#ffd43b" />
      </svg>
    </svg>
  </svg>
);

/** La puerta del logo, en trazo de icono: es el inicio. */
export const Puerta = (p: Props) => (
  <Icono {...p}>
    <path className="i-arco" strokeWidth={2.6} d="M4.6 19.4 12 4.8l7.4 14.6" />
    <svg x="0" y="0" width="24" height="20.7" viewBox="0 0 24 20.7">
      <circle className="i-sol" stroke="none" fill="currentColor" cx="12" cy="20.7" r="3.6" />
    </svg>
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

/** El horizonte y su sol: la altura sigue a --dia, la misma variable que manda en los colores. */
export const Horizonte = (p: Props) => (
  <Icono {...p}>
    <svg x="0" y="0" width="24" height="16.5" viewBox="0 0 24 16.5">
      <g className="i-astro">
        <circle cx="12" cy="11" r="3.7" fill="currentColor" />
        <path d="M12 4.6V3.2M16.5 6.5l1-1M18.4 11h1.4M7.5 6.5l-1-1M5.6 11H4.2" />
      </g>
    </svg>
    <path d="M3 19.5h18" />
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

export const Papelera = (p: Props) => (
  <Icono {...p}>
    <path className="i-tapa" d="M4.5 7h15M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7" />
    <path d="m6 7 .8 11.2a2 2 0 0 0 2 1.8h6.4a2 2 0 0 0 2-1.8L18 7M10 11v5M14 11v5" />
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
      fill="var(--sol)"
      stroke="var(--texto)"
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
