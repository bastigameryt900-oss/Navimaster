import { IDIOMAS, LENGUAS, TEXTOS } from "../datos";
import { ruta } from "../sitio";
import { Boton, Logo, Titulo } from "./piezas";

/** La página perdida, en los tres idiomas: se ve la del idioma de la dirección (cliente/sitio.ts). */
export const NoExiste = () => (
  <section className="perdida">
    <div className="perdida-numero" aria-hidden="true">
      <b>4</b>
      <Logo />
      <b>4</b>
    </div>
    {LENGUAS.map((l) => {
      const t = TEXTOS[l].notFound;
      return (
        <div key={l} lang={IDIOMAS[l].html} data-lengua={l} hidden={l !== "es"}>
          <p className="perdida-codigo">{t.code}</p>
          <Titulo como="h1" texto={t.title} />
          <p className="entrada">{t.text}</p>
          <p className="acciones">
            <Boton href={ruta("inicio", l)}>{t.back}</Boton>
          </p>
        </div>
      );
    })}
  </section>
);
