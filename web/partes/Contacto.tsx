import type { ReactNode } from "react";
import { INSTAGRAM, TEXTOS, WHATSAPP, type Idioma, type Mundo } from "../datos";
import { QR } from "../qr";
import { saludo } from "./Documento";
import { Borde, Boton, Icono, IconoWhatsapp, ImagenFija, Titulo, v } from "./piezas";

/** Una postal con un dato: el nombre arriba, la estampilla al lado y el dato grande. */
const Postal = ({ i, mundo, icono, nombre, children }: { i: number; mundo: Mundo; icono: ReactNode; nombre: string; children: ReactNode }) => (
  <div className="postal blanca" data-mundo={mundo} data-vista="" style={v({ "--i": i })}>
    <dt>
      <span className="postal-icono">{icono}</span> {nombre}
    </dt>
    <dd>{children}</dd>
  </div>
);

/** El cierre: las postales con los datos y, abajo, un puerto de papel donde sale el sol (cliente/contacto.ts). */
export function Contacto({ idioma }: { idioma: Idioma }) {
  const { contact: t, common, hero } = TEXTOS[idioma];
  return (
    <section id="contacto" className="contacto hoja" data-mundo="celeste" aria-labelledby="contacto-title">
      <Borde de="azul" corte="punta" />
      <div className="contacto-dentro ancho">
        <div className="contacto-texto">
          <Titulo id="contacto-title" texto={t.title} />
          <p className="acciones" data-entra="sube">
            <Boton href={saludo(idioma)} className="boton grande" afuera={common.newTab}>
              <IconoWhatsapp /> {hero.ctaWhatsapp}
            </Boton>
            <Boton href="#cotizar" className="boton-2">
              {t.quoteCta}
            </Boton>
          </p>
          <figure className="qr">
            <svg viewBox="-2 -2 29 29" role="img" aria-label={t.qrAlt} shapeRendering="crispEdges">
              <rect x="-2" y="-2" width="29" height="29" fill="#fff" />
              <path d={QR} fill="#0b1046" />
            </svg>
            <figcaption>{t.qrTitle}</figcaption>
          </figure>
        </div>
        <dl className="postales">
          <Postal i={0} mundo="verde" icono={<IconoWhatsapp />} nombre={t.whatsapp}>
            <a href={saludo(idioma)} target="_blank" rel="noopener noreferrer">
              {WHATSAPP.visible}
              <span className="sr-only"> {common.newTab}</span>
            </a>
          </Postal>
          <Postal i={1} mundo="rojo" icono={<Icono nombre="instagram" />} nombre={t.instagram}>
            <a href={INSTAGRAM.url} target="_blank" rel="noopener noreferrer">
              @{INSTAGRAM.cuenta}
              <span className="sr-only"> {common.newTab}</span>
            </a>
          </Postal>
          <Postal i={2} mundo="amarillo" icono={<Icono nombre="lugar" />} nombre={t.location}>
            {common.location}
          </Postal>
        </dl>
      </div>
      <div className="puerto escena" aria-hidden="true">
        <span className="escena-fija">
          <ImagenFija nombre="img/puerto.webp" ancho={1800} alto={640} />
        </span>
      </div>
    </section>
  );
}
