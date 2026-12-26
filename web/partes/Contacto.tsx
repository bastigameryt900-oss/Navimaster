import { INSTAGRAM, TEXTOS, WHATSAPP, type Idioma } from "../datos";
import { QR } from "../qr";
import { recurso } from "../sitio";
import { saludo } from "./Documento";
import { Anillo, Boton, Icono, IconoWhatsapp, Titulo } from "./piezas";

const ALTO = 1040;
/** Una capa de la ciudad, de día y de noche. La de noche se baja solo cuando hace falta (cliente/contacto.ts). */
const Capa = ({ cual }: { cual: "lejos" | "cerca" }) => (
  <div className="capa" data-capa={cual}>
    {(["", "-noche"] as const).map((n) => (
      // eslint-disable-next-line @next/next/no-img-element -- Es HTML estático, sin Next.
      <img key={n} className={n ? "de-noche" : "de-dia"} data-fuente={recurso(`img/ciudad-${cual}${n}`)} width={2400} height={ALTO} alt="" decoding="async" draggable={false} />
    ))}
  </div>
);
const Ola = ({ n }: { n: number }) => (
  <svg className={`mar mar-${n}`} viewBox="0 0 2400 120" preserveAspectRatio="none">
    <path d={`M0 40${Array.from({ length: 20 }, (_, i) => `q30 ${i % 2 ? 26 : -26} 60 0t60 0`).join("")}V120H0z`} />
  </svg>
);

/** El cierre: al llegar abajo, la bola amanece sobre Valparaíso, con su ascensor y sus botes. */
export function Contacto({ idioma }: { idioma: Idioma }) {
  const { contact: t, common } = TEXTOS[idioma];
  return (
    <section id="contacto" className="contacto" aria-labelledby="contacto-title">
      <div className="paisaje" aria-hidden="true" data-paisaje="">
        <span className="sol">
          <Anillo n={24} colores={["naranja", "amarilloClaro", "rojo", "naranjaClaro", "amarillo", "celeste"]} dentro={33} fuera={48} rendija={0.9} />
          <i />
        </span>
        <span className="estrellas-cielo" />
        <Capa cual="lejos" />
        <Capa cual="cerca" />
        {/* eslint-disable @next/next/no-img-element -- Es HTML estático, sin Next. */}
        <span className="ascensor">
          <img data-fuente={recurso("img/ciudad-ascensor")} width={284} height={293} alt="" decoding="async" />
        </span>
        <Ola n={1} />
        <span className="barco velero">
          <img data-fuente={recurso("img/ciudad-velero")} width={300} height={300} alt="" decoding="async" />
        </span>
        <Ola n={2} />
        <span className="barco bote">
          <img data-fuente={recurso("img/ciudad-bote")} width={300} height={228} alt="" decoding="async" />
        </span>
        <Ola n={3} />
        {/* eslint-enable @next/next/no-img-element */}
      </div>
      <div className="contacto-dentro ancho">
        <Titulo id="contacto-title" texto={t.title} cinta="rojo" />
        <p className="acciones" data-entra="sube">
          <Boton href={saludo(idioma)} className="boton grande" afuera={common.newTab}>
            <IconoWhatsapp /> {TEXTOS[idioma].hero.ctaWhatsapp}
          </Boton>
          <Boton href="#cotizar" className="boton-2">
            {t.quoteCta}
          </Boton>
        </p>
        <dl className="datos" data-entra="sube">
          <div>
            <dt>
              <IconoWhatsapp /> {t.whatsapp}
            </dt>
            <dd>
              <a href={saludo(idioma)} target="_blank" rel="noopener noreferrer">
                {WHATSAPP.visible}
                <span className="sr-only"> {common.newTab}</span>
              </a>
            </dd>
          </div>
          <div>
            <dt>
              <Icono nombre="instagram" /> {t.instagram}
            </dt>
            <dd>
              <a href={INSTAGRAM.url} target="_blank" rel="noopener noreferrer">
                @{INSTAGRAM.cuenta}
                <span className="sr-only"> {common.newTab}</span>
              </a>
            </dd>
          </div>
          <div>
            <dt>
              <Icono nombre="lugar" /> {t.location}
            </dt>
            <dd>{common.location}</dd>
          </div>
        </dl>
        <figure className="qr" data-entra="pieza">
          <svg viewBox="-2 -2 29 29" role="img" aria-label={t.qrAlt} shapeRendering="crispEdges">
            <rect x="-2" y="-2" width="29" height="29" fill="#fff" />
            <path d={QR} fill="#0b1046" />
          </svg>
          <figcaption>{t.qrTitle}</figcaption>
        </figure>
      </div>
    </section>
  );
}
