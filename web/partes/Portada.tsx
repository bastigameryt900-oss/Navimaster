import { con, TEXTOS, type Idioma } from "../datos";
import { saludo } from "./Documento";
import { Boton, Icono, IconoWhatsapp, ImagenFija, Titulo } from "./piezas";

export const plural = (n: number, t: { uno: string; varios: string }) => (n === 1 ? t.uno : con(t.varios, { n }));

const ESTRELLAS = [[4, 21, 0.7], [11, 13, 0.45], [17, 30, 0.6], [22, 17, 0.8], [29, 27, 0.4], [73, 16, 0.5], [79, 28, 0.75], [86, 14, 0.6], [91, 25, 0.45], [97, 18, 0.8], [68, 31, 0.45], [35, 34, 0.55], [8, 37, 0.5], [93, 36, 0.6]];

/** El cielo es papel plisado; el texto va pegado en él y Valparaíso se despliega por delante, haciéndole sombra. */
export function Portada({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma];
  const [escribe] = t.hero.ctaWhatsapp.split("WhatsApp");
  return (
    <section id="inicio" className="portada hoja" data-mundo="azul" aria-labelledby="hero-title">
      <span className="cielo" aria-hidden="true">
        <i />
        <svg className="estrellas" viewBox="0 0 100 50" preserveAspectRatio="xMidYMin slice">
          {ESTRELLAS.map(([x, y, r], i) => (
            <path key={i} d="M0-1 .24-.3 1-.24.4.18.6.9 0 .48-.6.9-.4.18-1-.24-.24-.3z" transform={`translate(${x} ${y}) rotate(${i * 31}) scale(${r})`} />
          ))}
        </svg>
      </span>
      <div className="portada-texto">
        <Titulo como="h1" id="hero-title" texto={t.hero.title} className="portada-titulo" />
        <p className="entrada">{t.hero.lead}</p>
        <p className="acciones">
          <Boton href="#cotizar">
            {t.hero.ctaPrimary} <Icono nombre="flecha" />
          </Boton>
          <Boton href={saludo(idioma)} className="boton-2 blanca" afuera={t.common.newTab}>
            <IconoWhatsapp />{" "}
            <span>
              <span className="si-cabe">{escribe}</span>WhatsApp
            </span>
          </Boton>
        </p>
      </div>
      <div className="escena portada-escena" data-escena="ciudad" aria-hidden="true">
        <span className="escena-fija">
          <ImagenFija nombre="img/ciudad.webp" ancho={1800} alto={760} />
        </span>
      </div>
      <a className="portada-baja" href="#servicios" data-directo="" aria-label={t.hero.ctaSecondary}>
        <Icono nombre="abajo" />
      </a>
    </section>
  );
}
