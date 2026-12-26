import { con, haciaWhatsapp, INSTAGRAM, pesos, PROYECTOS, SERVICIOS, TEXTOS, WHATSAPP, type Idioma } from "../datos";
import { Boton, Estrella, Grada, Icono, Imagen, ImagenFija, Titulo, v } from "./piezas";

const limpio = (url: string) => url.replace(/^https?:\/\//, "");

export function Proyectos({ idioma }: { idioma: Idioma }) {
  const { projects: t, reviews, common, extra } = TEXTOS[idioma];
  return (
    <section id="proyectos" className="proyectos" aria-labelledby="proyectos-title">
      <header className="cabeza-seccion ancho">
        <Titulo id="proyectos-title" texto={t.title} cinta="naranja" />
        <p className="entrada" data-entra="sube">
          {t.lead}
        </p>
      </header>
      {PROYECTOS.map((p) => {
        const suyo = t.items[p.id];
        const detalles = Object.values(suyo.details) as string[];
        return (
          <article key={p.id} className="proyecto ancho" data-mundo={p.mundo} aria-labelledby={`proj-${p.id}`}>
            <div className="maqueta" data-maqueta="">
              <span className="maqueta-fondo color" data-mundo={p.mundo} aria-hidden="true" />
              <div className="navegador">
                <div className="navegador-barra" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <span>{limpio(p.url)}</span>
                </div>
                <div className="navegador-pantalla">
                  <Imagen nombre={p.ancha.src.slice(1)} ancho={p.ancha.ancho} alto={p.ancha.alto} alt={suyo.coverAlt} />
                </div>
              </div>
              <div className="movil">
                <Imagen nombre={p.movil.src.slice(1)} ancho={p.movil.ancho} alto={p.movil.alto} alt={suyo.mobileAlt} />
              </div>
            </div>
            <div className="proyecto-texto">
              <p className="proyecto-tipo">
                {suyo.category}. {t.client}: {p.cliente}
              </p>
              <h3 id={`proj-${p.id}`} className="titulo" data-letras="" tabIndex={-1}>
                {p.nombre}
              </h3>
              <p>{suyo.description}</p>
              <ul className="capturas" aria-label={con(extra.screens, { n: p.nombre })}>
                {p.detalles.map((d, i) => (
                  <li key={d.src} style={v({ "--i": i })}>
                    <a className="ola" href={(d as unknown as { url: string }).url} target="_blank" rel="noopener noreferrer" data-captura="">
                      <Imagen nombre={d.src.slice(1)} ancho={d.ancho} alto={d.alto} />
                      <span>{detalles[i]}</span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="acciones">
                <Boton href={p.url} afuera={common.newTab}>
                  {t.visit} <Icono nombre="afuera" />
                </Boton>
                <Boton href="#cotizar" className="boton-2" data-servicio="web">
                  {t.similar}
                </Boton>
              </p>
              <figure className="resena" data-vista="">
                <span className="estrellas" role="img" aria-label={con(reviews.stars, { n: p.estrellas })}>
                  {Array.from({ length: p.estrellas }, (_, i) => (
                    <Estrella key={i} i={i} />
                  ))}
                </span>
                <blockquote>{reviews.items[p.resena]}</blockquote>
                {reviews.translatedNote && <small>{reviews.translatedNote}</small>}
                <figcaption>{p.autor}</figcaption>
              </figure>
            </div>
          </article>
        );
      })}
    </section>
  );
}

/** El bot de muestra: el robot 3D mira, piensa y se alegra; las respuestas son los datos reales del sitio. */
export function RobotEnVivo({ idioma }: { idioma: Idioma }) {
  const { projects, bot: t, services, common, extra } = TEXTOS[idioma];
  const lista = [...SERVICIOS.map((s) => services.items[s.id].name), services.custom.name];
  return (
    <section id="demo-bot" className="bot color" data-mundo="celeste" aria-labelledby="bot-title">
      <Grada desde={7} />
      <div className="bot-dentro ancho">
        <div className="bot-texto">
          <Titulo id="bot-title" texto={projects.demo.title} />
          <p className="entrada">{projects.demo.text}</p>
          <p className="acciones">
            <Boton href="#cotizar" data-servicio="bots">
              {projects.demo.cta} <Icono nombre="flecha" />
            </Boton>
          </p>
        </div>
        <div className="robot" data-escena="robot">
          <span className="escena-fija" aria-hidden="true">
            <ImagenFija nombre="img/servicio-bots.webp" ancho={560} alto={395} />
          </span>
          <button type="button" className="robot-asa" data-quieto="" aria-label={extra.pet} />
        </div>
        <figure className="discord" data-chat="" data-entra="pieza">
          <div className="discord-barra">
            <Icono nombre="numeral" />
            <b>{t.channel}</b>
            <span>{t.demo}</span>
          </div>
          <div className="discord-hilo" role="log" aria-label={t.logLabel} tabIndex={0}>
            <div className="mensaje" data-de="bot">
              <b>{t.title}</b>
              <div>{t.welcome}</div>
            </div>
          </div>
          <div className="discord-comandos" role="group" aria-label={t.commandsLabel}>
            {Object.entries(t.commands).map(([id, nombre]) => (
              <button key={id} type="button" className="ola" data-comando={id}>
                {nombre}
              </button>
            ))}
          </div>
          <template data-respuesta="servicios">
            {t.servicesIntro}
            <ul>
              {lista.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </template>
          <template data-respuesta="precios">
            {t.pricesIntro}
            <ul>
              {SERVICIOS.map((s) => (
                <li key={s.id}>
                  <b>{services.items[s.id].name}</b>
                  <br />
                  {s.precios.map((p, i) => `${services.items[s.id].priceNotes[i]}: ${pesos(idioma, p)}`).join(" / ") || services.items.apps.price}
                </li>
              ))}
            </ul>
          </template>
          <template data-respuesta="contacto">
            {t.contactIntro}
            <ul>
              <li>
                <a href={haciaWhatsapp(TEXTOS[idioma].contact.greeting)} target="_blank" rel="noopener noreferrer">
                  WhatsApp {WHATSAPP.visible}
                  <span className="sr-only"> {common.newTab}</span>
                </a>
              </li>
              <li>
                <a href={INSTAGRAM.url} target="_blank" rel="noopener noreferrer">
                  Instagram @{INSTAGRAM.cuenta}
                  <span className="sr-only"> {common.newTab}</span>
                </a>
              </li>
            </ul>
          </template>
          <template data-frases="" data-tu={t.you} data-usaste={t.youUsed} data-bot={t.title} data-escribe={t.typing} />
          <figcaption>{t.caption}</figcaption>
        </figure>
      </div>
    </section>
  );
}

/** «Este sitio también lo hicimos nosotros»: se puede probar ahí mismo. */
export function Propio({ idioma }: { idioma: Idioma }) {
  const { projects, prefs } = TEXTOS[idioma];
  return (
    <section className="propio" aria-label={prefs.title}>
      <Grada desde={1} />
      <div className="propio-muestras" role="group" aria-label={prefs.palette.label}>
        {Object.entries(prefs.palette.names).map(([valor, nombre], i) => (
          <button key={valor} type="button" className="muestra" data-pone={`palette:${valor}`} data-muestra={`palette-${valor}`} aria-label={`${prefs.palette.label}: ${nombre}`} style={v({ "--i": i })}>
            <i />
          </button>
        ))}
      </div>
      <p className="propio-texto" data-palabras="">
        {projects.own.text}
      </p>
      <button type="button" className="boton-2 ola" data-abre="personalizar">
        <span className="boton-dentro">
          <Icono nombre="ajustes" /> {projects.own.cta}
        </span>
      </button>
    </section>
  );
}
