import { haciaWhatsapp, TEXTOS, type Idioma } from "../datos";
import { Borde, Boton, Icono, IconoWhatsapp, ImagenFija, Titulo, v } from "./piezas";

/** La app que viene: llega una encomienda, se abre y sale el teléfono (cliente/app.ts). */
export function App({ idioma }: { idioma: Idioma }) {
  const { app: t } = TEXTOS[idioma].extra;
  return (
    <section id="app" className="app hoja" data-mundo="naranja" aria-labelledby="app-title">
      <Borde de="rojo" corte="ola" />
      <div className="app-dentro ancho">
        <div className="app-texto">
          <Titulo id="app-title" texto={t.title} />
          <p className="entrada" data-entra="sube">
            {t.text}
          </p>
          <ul className="calcomanias">
            {t.points.map((p, i) => (
              <li key={p} data-mundo={(["verde", "amarillo", "celeste"] as const)[i]} data-vista="" style={v({ "--i": i })}>
                <span>
                  <Icono nombre="visto" />
                </span>
                {p}
              </li>
            ))}
          </ul>
          <p className="acciones">
            <Boton href={haciaWhatsapp(t.message)} afuera={TEXTOS[idioma].common.newTab}>
              <IconoWhatsapp /> {t.cta}
            </Boton>
          </p>
        </div>
        <div className="encomienda escena" role="img" aria-label={t.alt}>
          <span className="escena-fija">
            <ImagenFija nombre="img/encomienda.webp" ancho={1000} alto={1000} />
          </span>
        </div>
      </div>
    </section>
  );
}
