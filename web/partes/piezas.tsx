import type { CSSProperties, ReactNode } from "react";
import { A, BOLA, gajo, gajosDelLogo, TRAZO_GAJO } from "../../lib/logo";
import { FILA, type Color } from "../../lib/paleta";
import type { Mundo } from "../datos";
import { recurso } from "../sitio";

export const v = (o: Record<string, string | number>) => o as CSSProperties;
/** `rojoHondo` en lib/paleta.ts es `--rojo-hondo` en el estilo. */
export const tinte = (c: Color | Mundo) => `var(--${c.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`)})`;

/** Un titular: lo que va entre *asteriscos* lleva su cinta de color. Las letras las separa el navegador (cliente/letras.ts). */
export function Titulo({ como: Como = "h2", id, texto, cinta, className = "" }: { como?: "h1" | "h2" | "h3"; id?: string; texto: string; cinta?: Mundo; className?: string }) {
  return (
    <Como id={id} className={`titulo ${className}`} data-letras="" tabIndex={-1}>
      {texto.split(/(\*[^*]+\*)/).map((t, i) =>
        t.startsWith("*") ? (
          <em key={i} data-mundo={cinta}>
            {t.slice(1, -1)}
          </em>
        ) : (
          t
        ),
      )}
    </Como>
  );
}

/** Una fila de gajos sobre el borde de una sección, como el público en la grada: dan la ola al pasar. */
export function Grada({ n = 18, desde = 0, cuelga = false }: { n?: number; desde?: number; cuelga?: boolean }) {
  return (
    <span className="grada" data-cuelga={cuelga || undefined} data-vista="" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const lado = 0.5 - i / (n - 1);
        return (
          <i
            key={i}
            style={v({ "--c": tinte(FILA[(i + desde) % FILA.length]), "--h": (0.62 + 0.2 * Math.sin(i * 1.9 + desde) * Math.cos(i * 0.7)).toFixed(2), "--s": `${((cuelga ? -lado : lado) * 34).toFixed(1)}deg`, "--k": (i / (n - 1)).toFixed(2) })}
          />
        );
      })}
    </span>
  );
}

export function Logo({ className = "", conA = true }: { className?: string; conA?: boolean }) {
  return (
    <svg className={`logo ${className}`} viewBox="0 0 100 100" aria-hidden="true">
      <g className="logo-gajos">
        {gajosDelLogo().map(({ color, d }, i) => (
          <path key={i} d={d} fill={tinte(color)} stroke={tinte(color)} strokeWidth={TRAZO_GAJO} strokeLinejoin="round" style={v({ "--i": i })} />
        ))}
      </g>
      {conA && (
        <>
          <path className="logo-a" d={A.d} fill="none" stroke="currentColor" strokeWidth={A.trazo} strokeLinecap="round" strokeLinejoin="round" />
          <circle className="logo-bola" cx={BOLA.x} cy={BOLA.y} r={BOLA.r} fill="var(--bola)" />
        </>
      )}
    </svg>
  );
}

/** Un anillo de `n` gajos sueltos en SVG, para contar o elegir. */
export function Anillo({ n, colores, dentro = 32, fuera = 47, rendija = 3, className = "" }: { n: number; colores: Color[]; dentro?: number; fuera?: number; rendija?: number; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <path key={i} data-gajo={i} d={gajo((i * 360) / n, 180 / n, dentro, fuera, rendija)} style={v({ "--c": tinte(colores[i % colores.length]), "--i": i, "--a": `${(i * 360) / n}deg` })} strokeLinejoin="round" />
      ))}
    </svg>
  );
}

const ICONOS = {
  flecha: <path d="M5 12h14M13 6l6 6-6 6" />,
  abajo: <path d="M12 5v14M6 13l6 6 6-6" />,
  arriba: <path d="M12 19V5M6 11l6-6 6 6" />,
  afuera: <path d="M8 16 17 7M9 7h8v8" />,
  cerrar: <path d="m6 6 12 12M18 6 6 18" />,
  visto: <path pathLength={1} d="m4.5 12.8 4.8 4.7L19.5 7" />,
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  pausa: <path d="M8.5 6v12M15.5 6v12" strokeWidth="3.6" />,
  otra: <path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.500v4.500h4.500" />,
  sonido: (
    <>
      <path d="M4 9.500v5h3.500l4.500 4v-13l-4.500 4z" fill="currentColor" />
      <path className="onda" d="M15.500 9.200a4 4 0 0 1 0 5.600M18 6.500a8 8 0 0 1 0 11" />
      <path className="tacha" pathLength={1} d="m15.500 9.500 5 5M20.500 9.500l-5 5" />
    </>
  ),
  ajustes: (
    <>
      <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
      <circle className="perilla-1" cx="16" cy="7" r="2.6" />
      <circle className="perilla-2" cx="8" cy="17" r="2.6" />
    </>
  ),
  lugar: (
    <>
      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.7" r="2.4" />
    </>
  ),
  idioma: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c5 5.2 5 11.8 0 17M12 3.5c-5 5.2-5 11.8 0 17" />
    </>
  ),
  instagram: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="5" />
      <circle cx="12" cy="12" r="3.7" />
      <circle cx="16.6" cy="7.4" r=".6" fill="currentColor" />
    </>
  ),
  numeral: <path d="M9.5 4 7.5 20M16.5 4l-2 16M4.5 9h16M3.5 15h16" />,
};
export type NombreIcono = keyof typeof ICONOS;
export function Icono({ nombre, className = "" }: { nombre: NombreIcono; className?: string }) {
  return (
    <svg className={`icono icono-${nombre} ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONOS[nombre]}
    </svg>
  );
}
export const IconoWhatsapp = () => (
  <svg className="icono icono-whatsapp" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
  </svg>
);

type Enlace = { href: string; children: ReactNode; className?: string; afuera?: string | false } & Record<`data-${string}`, string | number | undefined>;
/** Un botón con forma de gajo. `afuera` es lo que se avisa a los lectores de pantalla cuando abre otra pestaña. */
export function Boton({ href, children, className = "boton", afuera = false, ...datos }: Enlace) {
  return (
    <a href={href} className={`${className} ola`} {...(afuera ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...datos}>
      <span className="boton-dentro">{children}</span>
      {afuera && <span className="sr-only"> {afuera}</span>}
    </a>
  );
}

export const Imagen = ({ nombre, ancho, alto, alt = "", className, pronto = false }: { nombre: string; ancho: number; alto: number; alt?: string; className?: string; pronto?: boolean }) => (
  <img src={recurso(nombre)} width={ancho} height={alto} alt={alt} className={className} loading={pronto ? undefined : "lazy"} decoding="async" draggable={false} />
);

/** La imagen que queda donde el 3D no puede dibujarse: solo se baja en ese caso, o sin JavaScript (cliente/gl/escenario.ts). */
export const ImagenFija = (p: Omit<Parameters<typeof Imagen>[0], "alt" | "pronto">) => (
  <>
    <img data-fuente={recurso(p.nombre)} width={p.ancho} height={p.alto} alt="" className={p.className} loading="lazy" decoding="async" draggable={false} />
    <noscript>
      <Imagen {...p} />
    </noscript>
  </>
);

export const Estrella = ({ i = 0 }: { i?: number }) => (
  <svg className="estrella" viewBox="0 0 24 24" aria-hidden="true" style={v({ "--i": i })}>
    <path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.3l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);
