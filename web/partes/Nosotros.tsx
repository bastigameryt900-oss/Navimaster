import type { ReactNode } from "react";
import type { Color } from "../../lib/paleta";
import { TEXTOS, type Idioma } from "../datos";
import { ruta } from "../sitio";
import { saludo } from "./Documento";
import { Borde, Boton, IconoWhatsapp, Logo, tinte, Titulo, v } from "./piezas";

/** Una capa de papel: la forma y, debajo, su sombra. */
const Capa = ({ d, c, x = 2, y = 3 }: { d: string; c: Color | "#fff" | "#0b1046"; x?: number; y?: number }) => (
  <>
    <path d={d} fill="#0b1046" opacity=".24" transform={`translate(${x} ${y})`} />
    <path d={d} fill={c.startsWith("#") ? c : tinte(c as Color)} />
  </>
);

// ---------- La guirnalda: siete personas de papel tomadas de la mano ----------
type Muneco = { pelo: string; tono: Color | "#0b1046"; ropa: Color; falda?: boolean; lleva: ReactNode };
const PELOS = {
  corto: "M31 27c-2-17 9-25 19-25s21 8 19 25c-4-8-10-11-19-11s-15 3-19 11z",
  largo: "M30 50C24 22 32 2 50 2s26 20 20 48h-7V26c-9-1-14-4-17-8-3 5-6 7-9 8v24z",
  moño: "M43 3a7 7 0 1 1 14 0c8 2 14 10 13 24-5-9-11-12-20-12s-15 3-20 12c-1-14 5-22 13-24z",
  rulos: "M29 31c-7-5-4-13 1-14-2-8 6-13 11-10 3-7 15-7 18 0 6-3 13 2 11 10 6 2 8 10 1 14-3-8-11-13-21-13s-18 5-21 13z",
  gorro: "M29 22C30 6 40 0 50 0s20 6 21 22h12c1 4-1 6-4 6H29z",
};
const MUNECOS: Muneco[] = [
  { pelo: PELOS.moño, tono: "naranja", ropa: "azul", falda: true, lleva: <path d="M42 71h16v11H42zM47 71v-4h6v4M46 76h1M53 76h1" /> },
  { pelo: PELOS.corto, tono: "#0b1046", ropa: "verde", lleva: <path d="M40 69h20v14H40zM40 73.5h20M43 71.3h.1" /> },
  { pelo: PELOS.rulos, tono: "rojoHondo", ropa: "naranja", falda: true, lleva: <path d="M44.5 67h11v17h-11zM49 80.5h2" /> },
  { pelo: PELOS.gorro, tono: "celeste", ropa: "amarillo", lleva: <path d="m50 67 2.7 5.5 6 .8-4.4 4.1 1.1 6-5.4-3-5.4 3 1.1-6-4.4-4.1 6-.8z" /> },
  { pelo: PELOS.largo, tono: "#0b1046", ropa: "celeste", falda: true, lleva: <path d="M41 69h18v14H41zM48 73v6l5-3z" /> },
  { pelo: PELOS.corto, tono: "naranja", ropa: "rojo", lleva: <path d="M40 71h13v11H40zM53 75l7-4v11l-7-4" /> },
  { pelo: PELOS.moño, tono: "azulHondo", ropa: "verde", falda: true, lleva: <path d="M50 66a7 7 0 0 1 4 12.6V82h-8v-3.4A7 7 0 0 1 50 66zM47 85h6" /> },
];
const PIEL = "M50 7a20 20 0 0 1 9 38l1 4c10 2 25 1 40-1v13c-12 5-24 8-31 9l-6 73H52l-2-34-2 34H37l-6-73C24 69 12 66 0 61V48c15 2 30 3 40 1l1-4A20 20 0 0 1 50 7z";
const POLERA = "M40 49c3 5 17 5 20 0 8 2 17 2 26 1l1 14c-7 3-13 5-18 6l-2 28H33l-2-28c-5-1-11-3-18-6l1-14c9 1 18 1 26-1z";
const FALDA = "M33.5 92h33l11 30c-18 6-37 6-55 0z";
const PANTALON = "M33 92h34l-4 41H52l-2-20-2 20H37z";
const Persona = ({ m, i }: { m: Muneco; i: number }) => (
  <svg viewBox="0 0 100 150" className="muneco" style={v({ "--i": i })}>
    <path d={PIEL} fill="#fff" />
    <Capa d={m.falda ? FALDA : PANTALON} c={m.falda ? m.ropa : "azulHondo"} x={0.8} y={1.4} />
    <Capa d={POLERA} c={m.ropa} x={0.8} y={1.4} />
    <g fill="none" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round">
      {m.lleva}
    </g>
    <path d="M39 143h11v5H38zM52 143h11l1 5H52z" fill="#0b1046" />
    <Capa d={m.pelo} c={m.tono} x={0.6} y={1.2} />
    <path d="M43 29v2.5M57 29v2.5" stroke="#0b1046" strokeWidth="3" strokeLinecap="round" />
    <path d="M45 37q5 4.5 10 0" fill="none" stroke="#0b1046" strokeWidth="2" strokeLinecap="round" />
    <path d="M39 35.5h.1M61 35.5h.1" stroke={tinte("rojo")} strokeWidth="5" strokeLinecap="round" opacity=".38" />
    <path className="muneco-luz" d={PIEL} fill="#0b1046" />
  </svg>
);

// ---------- Lo que se acuerda antes de empezar ----------
const Precio = () => (
  <>
    <Capa d="M20 34 52 14l54 10-4 44-54 26L16 78z" c="amarillo" />
    <Capa d="M30 40 54 25l43 8-3 31-44 21-25-13z" c="#fff" x={1} y={2} />
    <circle cx="35" cy="47" r="5" fill={tinte("amarillo")} stroke="#0b1046" strokeWidth="2.5" />
    <path d="M35 47C22 42 14 30 20 14c4-9 14-8 13 1" fill="none" stroke={tinte("rojo")} strokeWidth="3" strokeLinecap="round" />
    <path d="M55 45h28M53 56h20" stroke={tinte("azul")} strokeWidth="5" strokeLinecap="round" />
  </>
);
const Boleta = () => (
  <>
    <Capa d="M30 8h56v82l-7-6-7 6-7-6-7 6-7-6-7 6-7-6-7 6z" c="#fff" />
    <path d="M42 24h32M42 36h32M42 48h18" stroke={tinte("celeste")} strokeWidth="5" strokeLinecap="round" />
    <path d="M42 64h32" stroke="#0b1046" strokeWidth="4" strokeLinecap="round" strokeDasharray=".1 8" />
    <Capa d="M88 50a17 17 0 1 1-.1 0z" c="verde" x={1.5} y={2.5} />
    <path d="m80 67 6 6 11-12" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </>
);
const Calendario = () => (
  <>
    <Capa d="M24 20h72v68H24z" c="#fff" />
    <Capa d="M24 20h72v18H24z" c="rojo" x={0} y={2} />
    <path d="M40 13v14M60 13v14M80 13v14" stroke="#0b1046" strokeWidth="5" strokeLinecap="round" />
    <path d="M37 50h46M37 62h46M37 74h30" stroke={tinte("celesteClaro")} strokeWidth="9" strokeLinecap="round" strokeDasharray=".1 15.3" />
    <path d="M67.7 62h.1" stroke={tinte("azul")} strokeWidth="13" strokeLinecap="round" />
    <path d="m63.5 62 3.2 3.2 5.5-6" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </>
);
const Carpeta = () => (
  <>
    <Capa d="M18 24h30l8 9h46v52H18z" c="azulHondo" />
    <Capa d="M30 14 78 8l7 56-48 6z" c="#fff" x={1} y={2} />
    <path d="m42 30 27-3.4M43.5 40l27-3.4" stroke={tinte("naranja")} strokeWidth="4.5" strokeLinecap="round" />
    <Capa d="M52 20h42v52H52z" c="celesteClaro" x={1} y={2} />
    <path d="m57 66 11-16 8 9 5-6 9 13z" fill={tinte("verde")} />
    <circle cx="83" cy="35" r="6" fill={tinte("amarillo")} />
    <Capa d="M12 46h98l-9 42H21z" c="azul" x={0} y={-2} />
  </>
);
export const TRATOS = [
  { icono: <Precio />, mundo: "verde" },
  { icono: <Boleta />, mundo: "amarillo" },
  { icono: <Calendario />, mundo: "celeste" },
  { icono: <Carpeta />, mundo: "naranja" },
] as const;

/** Por qué nosotros: una guirnalda que se despliega y cuatro acuerdos en hojas dobladas (cliente/nosotros.ts). */
export function Nosotros({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma].about;
  return (
    <section id="nosotros" className="nosotros hoja" data-mundo="rojo" aria-labelledby="nosotros-title">
      <Borde de="blanco" corte="punta" />
      <header className="cabeza-seccion ancho">
        <Titulo id="nosotros-title" texto={t.title} />
        <p className="declaracion" data-entra="sube">
          {t.statement}
        </p>
      </header>
      <div className="guirnalda" aria-hidden="true">
        {MUNECOS.map((m, i) => (
          <Persona key={i} m={m} i={i} />
        ))}
      </div>
      <div className="ancho">
        <h3 className="titulo titulo-2" data-letras="">
          {t.commitmentsTitle}
        </h3>
        <ul className="tratos">
          {t.commitments.map((c, i) => (
            <li key={c.title} className="trato" data-mundo={TRATOS[i].mundo} data-vista="" style={v({ "--i": i })}>
              <div className="trato-arriba blanca">
                <svg viewBox="0 0 120 100" aria-hidden="true">
                  <circle cx="60" cy="52" r="47" fill="var(--mundo)" />
                  {TRATOS[i].icono}
                </svg>
                <h4>{c.title}</h4>
              </div>
              <div className="trato-abajo blanca">
                <p>{c.text}</p>
                <span className="trato-sello" aria-hidden="true">
                  <Logo />
                </span>
                <i aria-hidden="true" />
              </div>
            </li>
          ))}
        </ul>
        <p className="acciones">
          <Boton href={saludo(idioma)} afuera={TEXTOS[idioma].common.newTab}>
            <IconoWhatsapp /> {t.cta}
          </Boton>
          <a className="plano" href={ruta("terminos", idioma)}>
            {t.termsCta}
          </a>
        </p>
      </div>
    </section>
  );
}
