import { TEXTOS, type Idioma } from "../datos";
import { ruta } from "../sitio";
import { Boton, Logo, Titulo } from "./piezas";

/** La página perdida: el logo hace de cero. */
export function NoExiste({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma].notFound;
  return (
    <section className="perdida">
      <div className="perdida-numero" aria-hidden="true">
        <b>4</b>
        <Logo />
        <b>4</b>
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
