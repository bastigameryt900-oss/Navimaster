import { haciaWhatsapp, INSTAGRAM, pesos, SERVICIOS, TEXTOS, WHATSAPP, type Idioma } from "../datos";
import { Borde, Boton, Icono, ImagenFija, Titulo, v } from "./piezas";

const BOLETOS = { servicios: "azul", precios: "rojo", contacto: "verde" } as const;

/** El bot de muestra: un robot de papel que piensa y se alegra, y una libreta donde cada respuesta es un papelito con los datos reales del sitio. */
export function Bot({ idioma }: { idioma: Idioma }) {
  const { projects, bot: t, services, contact, common, extra } = TEXTOS[idioma];
  const lista = [...SERVICIOS.map((s) => services.items[s.id].name), services.custom.name];
  return (
    <section id="demo-bot" className="bot hoja" data-mundo="celeste" aria-labelledby="bot-title">
      <Borde de="amarillo" corte="fiesta" />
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
        <div className="robot escena">
          <span className="escena-fija" aria-hidden="true">
            <ImagenFija nombre="img/robot.webp" ancho={900} alto={900} />
          </span>
          <button type="button" className="robot-asa" data-quieto="" aria-label={extra.pet} />
        </div>
        <figure className="charla blanca" data-charla="" data-entra="cae">
          <div className="charla-cabeza">
            <Icono nombre="numeral" />
            <b>{t.channel}</b>
            <span>{t.demo}</span>
          </div>
          <div className="charla-hilo" role="log" aria-label={t.logLabel} tabIndex={0}>
            <div className="dicho" data-de="bot">
              <b>{t.title}</b>
              <div>{t.welcome}</div>
            </div>
          </div>
          <div className="comandos" role="group" aria-label={t.commandsLabel}>
            {(Object.entries(t.commands) as [keyof typeof BOLETOS, string][]).map(([id, nombre], i) => (
              <button key={id} type="button" data-comando={id} data-mundo={BOLETOS[id]} style={v({ "--i": i })}>
                <span>{nombre}</span>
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
                <a href={haciaWhatsapp(contact.greeting)} target="_blank" rel="noopener noreferrer">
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
