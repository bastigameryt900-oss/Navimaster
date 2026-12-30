import type { SVGProps } from "react";

const TRAZOS = {
  buscar: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>,
  canasta: <><path d="M3 9.5h18l-1.8 10H4.8z" /><path d="m7.5 9.5 3-6M16.5 9.5l-3-6M9 13v3.5M15 13v3.5" /></>,
  casa: <><path d="M4 11 12 4l8 7v9h-5.5v-6h-5v6H4z" /></>,
  tienda: <><path d="M4 10v10h16V10M3 10l2-6h14l2 6zM9.5 20v-6h5v6" /></>,
  sol: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" /></>,
  luna: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  codigo: <path d="M4 5v14M7.5 5v14M10.5 5v14M14 5v14M16.5 5v14M20 5v14" />,
  mas: <path d="M12 5v14M5 12h14" />,
  menos: <path d="M5 12h14" />,
  cerrar: <path d="m6 6 12 12M18 6 6 18" />,
  afuera: <path d="M9 5h10v10M19 5 6 18" />,
  derecha: <path d="M4 12h15M13 6l6 6-6 6" />,
  izquierda: <path d="M20 12H5M11 6l-6 6 6 6" />,
  pausa: <path d="M8.5 5v14M15.5 5v14" />,
  seguir: <path d="M7 4.5v15l12-7.5z" />,
  compartir: <path d="M12 15V4M8 7.5 12 3.5l4 4M5 12v8h14v-8" />,
  lapiz: <path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z" />,
  basura: <path d="M5 7h14M9.5 7V4h5v3M7 7l1 13h8l1-13" />,
  micro: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></>,
  enviar: <path d="M4 12 20 4l-5 16-3.5-6.5z" />,
  reloj: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5.5l3.5 2" /></>,
  listo: <path d="m4.5 12.5 5 5 10-11" />,
  candado: <><rect x="5" y="10.5" width="14" height="9.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>,
  mover: <path d="M3.5 12c0-2.5 3.8-4 8.5-4s8.5 1.500 8.500 4-3.800 4-8.500 4M12 16l3-3M12 16l3 3" />,
  filtro: <path d="M4 6h16M7 12h10M10 18h4" />,
  billete: <><rect x="3" y="6" width="18" height="12" /><circle cx="12" cy="12" r="2.6" /></>,
} as const;

export type NombreIcono = keyof typeof TRAZOS;

export function Icono({ nombre, tamano = 22, ...resto }: { nombre: NombreIcono; tamano?: number } & Omit<SVGProps<SVGSVGElement>, "name">) {
  return (
    <svg viewBox="0 0 24 24" width={tamano} height={tamano} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true" focusable="false" {...resto}>
      {TRAZOS[nombre]}
    </svg>
  );
}
