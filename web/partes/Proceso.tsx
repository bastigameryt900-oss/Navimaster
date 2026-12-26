import { CAPITULOS, TEXTOS, type Idioma } from "../datos";
import { recurso } from "../sitio";
import { Borde, Boton, Icono, ImagenFija, Titulo, v } from "./piezas";

const COLOR = ["rojo", "azul", "verde", "naranja"] as const;

/** Cuatro pasos y una sola hoja: la idea se dibuja, se marca, se dobla y termina volando (cliente/proceso.ts). Debajo, el video con todo contado. */
export function Proceso({ idioma }: { idioma: Idioma }) {
  const { process: t, extra } = TEXTOS[idioma];
  return (
    <section id="proceso" className="proceso hoja" data-mundo="blanco" aria-labelledby="proceso-title">
      <Borde de="celeste" corte="ola" />
      <header className="cabeza-seccion ancho">
        <Titulo id="proceso-title" texto={t.title} />
        <p className="entrada" data-entra="sube">
          {t.lead}
        </p>
      </header>
      <div className="vuelo">
        <div className="vuelo-mesa escena" aria-hidden="true">
          <span className="escena-fija">
            <ImagenFija nombre="img/avion.webp" ancho={900} alto={900} />
          </span>
        </div>
        <ol className="pasos">
          {t.steps.map((s, i) => (
            <li key={s.title} className="paso" data-mundo={COLOR[i]}>
              <span className="numero" role="img" aria-label={`${t.step} ${i + 1}`}>
                {i + 1}
              </span>
              <h3 className="titulo-2">{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="cine ancho" data-cine="">
        <div className="cine-texto">
          <h3 className="titulo titulo-2" data-letras="">
            {extra.video.title}
          </h3>
          <p>{extra.video.note}</p>
          <ol className="cine-partes" aria-label={extra.video.chapters}>
            {CAPITULOS.map((c, i) => (
              <li key={c.desde}>
                <button type="button" data-desde={c.desde} data-mundo={c.mundo} style={v({ "--i": i })}>
                  <span className="cine-hora" aria-hidden="true">
                    0:{String(Math.floor(c.desde)).padStart(2, "0")}
                  </span>
                  {extra.video.names[i]}
                </button>
              </li>
            ))}
          </ol>
          <p className="acciones">
            <Boton href="#cotizar">
              {t.cta} <Icono nombre="flecha" />
            </Boton>
            <a className="plano" href="#preguntas" data-mundo="celeste">
              {t.faqCta}
            </a>
          </p>
        </div>
        <div className="funcion">
          <span className="funcion-guirnalda" aria-hidden="true" />
          <div className="cine-pantalla">
            <video controls width={1080} height={1920} preload="none" playsInline poster={recurso("media/proceso.webp")} aria-label={extra.video.title}>
              <source src={recurso("media/proceso.mp4")} type="video/mp4" />
              {(["es", "en", "pt"] as const).map((l) => (
                <track key={l} kind={l === "es" ? "captions" : "subtitles"} src={recurso(`media/proceso${l === "es" ? "" : `-${l}`}.vtt`)} srcLang={l} label={{ es: "Español", en: "English", pt: "Português" }[l]} default={l === idioma && l !== "es"} />
              ))}
            </video>
            <span className="telon telon-izq" aria-hidden="true" />
            <span className="telon telon-der" aria-hidden="true" />
            <button type="button" className="cine-play" data-quieto="">
              <span className="cine-play-bola" aria-hidden="true">
                <Icono nombre="play" />
              </span>
              <span className="cine-play-texto">{extra.video.play}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
