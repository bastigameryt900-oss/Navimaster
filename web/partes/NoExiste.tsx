import { TEXTOS, type Idioma } from "../datos";
import { ruta } from "../sitio";
import { Boton, Logo, Titulo, v } from "./piezas";

/** Por dónde anda el avión que perdió la ruta: da vueltas alrededor del número y no llega a ninguna parte. */
const RUTA = "M-60 330C120 390 250 330 300 220S250 20 160 60s-60 190 90 220 250-50 330-130S790-40 860 60s-70 230-190 200-90-150 40-190 250 40 380 130";

/** La página perdida: el logo hace de cero. */
export function NoExiste({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma].notFound;
  return (
    <section className="perdida hoja" data-mundo="celeste">
      <div className="perdida-numero" aria-hidden="true">
        <b>4</b>
        <Logo />
        <b>4</b>
        <svg className="perdida-vuelo" viewBox="0 0 1000 400">
          <path d={RUTA} fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="4 17" strokeLinecap="round" />
          <g className="perdida-avion" style={v({ offsetPath: `path("${RUTA}")` })}>
            <path d="M46 0-44-34-24-4z" fill="#fff" />
            <path d="M46 0-44 34-24 4z" fill="#dfe7ff" />
            <path d="M46 0-24-4-34 0-24 4z" fill="#7f92e0" />
          </g>
        </svg>
      </div>
      <div>
        <p className="perdida-codigo">{t.code}</p>
        <Titulo como="h1" texto={t.title} />
        <p className="entrada">{t.text}</p>
        <p className="acciones">
          <Boton href={ruta("inicio", idioma)}>{t.back}</Boton>
        </p>
      </div>
    </section>
  );
}
