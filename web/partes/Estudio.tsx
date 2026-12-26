import { CAPITULOS, con, haciaWhatsapp, pesos, SERVICIOS, TEXTOS, WHATSAPP, type Idioma } from "../datos";
import { recurso, ruta } from "../sitio";
import { saludo } from "./Documento";
import { Boton, Grada, Icono, IconoWhatsapp, Imagen, ImagenFija, Titulo, v } from "./piezas";

const PASOS = [
  { foto: "conversar", ancho: 522, alto: 560, mundo: "rojo" },
  { foto: "definir", ancho: 541, alto: 524, mundo: "azul" },
  { foto: "construir", ancho: 514, alto: 496, mundo: "verde" },
  { foto: "entregar", ancho: 478, alto: 526, mundo: "naranja" },
] as const;

/** Cuatro pasos y la bola que los recorre rodando al bajar; debajo, el video con todo contado. */
export function Proceso({ idioma }: { idioma: Idioma }) {
  const { process: t, extra } = TEXTOS[idioma];
  return (
    <section id="proceso" className="proceso color" data-mundo="amarillo" aria-labelledby="proceso-title">
      <Grada desde={4} />
      <header className="cabeza-seccion ancho">
        <Titulo id="proceso-title" texto={t.title} cinta="azul" />
        <p className="entrada">{t.lead}</p>
      </header>
      <div className="camino ancho" data-camino="">
        <svg className="camino-linea" aria-hidden="true">
          <path className="camino-pista" />
          <path className="camino-hecho" pathLength={1} />
        </svg>
        <span className="camino-bola" aria-hidden="true">
          <i />
        </span>
        <ol className="pasos">
          {t.steps.map((s, i) => (
            <li key={s.title} className="paso" data-mundo={PASOS[i].mundo}>
              <div className="paso-foto">
                <Imagen nombre={`img/${PASOS[i].foto}.webp`} ancho={PASOS[i].ancho} alto={PASOS[i].alto} />
              </div>
              <span className="paso-numero color" data-mundo={PASOS[i].mundo} aria-label={`${t.step} ${i + 1}`} role="img">
                {i + 1}
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
      <div className="cine ancho" data-cine="">
        <div className="cine-texto">
          <h3 className="titulo" data-letras="">
            {extra.video.title}
          </h3>
          <p>{extra.video.note}</p>
          <ol className="cine-partes" aria-label={extra.video.chapters}>
            {CAPITULOS.map((c, i) => (
              <li key={c.desde}>
                <button type="button" className="ola" data-desde={c.desde} data-mundo={c.mundo}>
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
            <a className="plano" href="#preguntas" data-mundo="verde">
              {t.faqCta}
            </a>
          </p>
        </div>
        <div className="cine-pantalla">
          <video controls width={1080} height={1920} preload="none" playsInline poster={recurso("media/proceso.webp")} aria-label={extra.video.title}>
            <source src={recurso("media/proceso.mp4")} type="video/mp4" />
            {(["es", "en", "pt"] as const).map((l) => (
              <track key={l} kind={l === "es" ? "captions" : "subtitles"} src={recurso(`media/proceso${l === "es" ? "" : `-${l}`}.vtt`)} srcLang={l} label={{ es: "Español", en: "English", pt: "Português" }[l]} default={l === idioma && l !== "es"} />
            ))}
          </video>
          <button type="button" className="cine-play" data-quieto="">
            <span className="cine-play-bola" aria-hidden="true">
              <Icono nombre="play" />
            </span>
            <span className="cine-play-texto">{extra.video.play}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

const PROMESAS = [
  { foto: "precio", ancho: 560, alto: 371, mundo: "amarillo" },
  { foto: "boleta", ancho: 438, alto: 522, mundo: "verde" },
  { foto: "calendario", ancho: 468, alto: 533, mundo: "rojo" },
  { foto: "carpeta", ancho: 503, alto: 430, mundo: "azul" },
] as const;

export function Nosotros({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma].about;
  return (
    <section id="nosotros" className="nosotros noche" aria-labelledby="nosotros-title">
      <Grada desde={9} />
      <div className="ancho">
        <Titulo id="nosotros-title" texto={t.title} cinta="celeste" />
        <p className="declaracion" data-enciende="">
          {t.statement}
        </p>
        <h3 className="promesas-titulo">{t.commitmentsTitle}</h3>
        <ul className="promesas" data-abanico="">
          {t.commitments.map((c, i) => (
            <li key={c.title} className="promesa color" data-mundo={PROMESAS[i].mundo} data-inclina="" style={v({ "--i": i })}>
              <Imagen nombre={`img/${PROMESAS[i].foto}.webp`} ancho={PROMESAS[i].ancho} alto={PROMESAS[i].alto} />
              <h4>{c.title}</h4>
              <p>{c.text}</p>
            </li>
          ))}
        </ul>
        <div className="acciones">
          <Boton href={saludo(idioma)} afuera={TEXTOS[idioma].common.newTab}>
            <IconoWhatsapp /> {t.cta}
          </Boton>
          <a className="plano" href={ruta("terminos", idioma)}>
            {t.termsCta}
          </a>
        </div>
      </div>
    </section>
  );
}

/** La app que viene: el teléfono sale del anillo a medida que se baja y va mostrando sus pantallas. */
export function ProximaApp({ idioma }: { idioma: Idioma }) {
  const { app: t } = TEXTOS[idioma].extra;
  return (
    <section id="app" className="app color" data-mundo="azul" aria-labelledby="app-title">
      <Grada desde={3} />
      <div className="app-fija">
        <span className="rayos" aria-hidden="true" />
        <div className="app-escena" data-escena="telefono" role="img" aria-label={t.alt}>
          <span className="escena-fija">
            <ImagenFija nombre="img/telefono.webp" ancho={900} alto={1200} />
          </span>
        </div>
        <div className="app-texto ancho">
          <Titulo id="app-title" texto={t.title} cinta="amarillo" />
          <p className="entrada">{t.text}</p>
          <ul className="app-puntos">
            {t.points.map((p, i) => (
              <li key={p} className="color" data-mundo={(["verde", "naranja", "celeste"] as const)[i]} style={v({ "--i": i })}>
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
      </div>
    </section>
  );
}

export function Preguntas({ idioma }: { idioma: Idioma }) {
  const { faq: t, common } = TEXTOS[idioma];
  const valores = { whatsapp: WHATSAPP.visible, ...Object.fromEntries(SERVICIOS.filter((s) => s.precios.length).map((s) => [s.id, pesos(idioma, Math.min(...s.precios))])) };
  return (
    <section id="preguntas" className="preguntas" aria-labelledby="preguntas-title">
      <div className="preguntas-dentro ancho">
        <header>
          <span className="signo" aria-hidden="true" data-vista="">
            <Imagen nombre="img/pregunta.webp" ancho={452} alto={356} />
            <i />
          </span>
          <Titulo id="preguntas-title" texto={t.title} cinta="verde" />
          <p className="entrada" data-entra="sube">
            {t.lead}
          </p>
        </header>
        <div className="lista-preguntas">
          {t.items.map((p, i) => (
            <details key={p.id} id={`faq-${p.id}`} className="pregunta" data-mundo={(["azul", "rojo", "amarillo", "verde", "naranja"] as const)[i % 5]} data-entra="lado" style={v({ "--i": i })}>
              <summary>
                <span>{p.q}</span>
                <i aria-hidden="true" />
              </summary>
              <div>
                {p.a.map((a) => (
                  <p key={a}>{con(a, valores)}</p>
                ))}
              </div>
            </details>
          ))}
          <div className="mas-preguntas">
            <b>{t.more}</b>
            <Boton href={saludo(idioma)} className="boton-2" afuera={common.newTab}>
              <IconoWhatsapp /> {t.moreCta}
            </Boton>
            <a className="plano" href="#cotizar" data-mundo="rojo">
              {t.formCta}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
