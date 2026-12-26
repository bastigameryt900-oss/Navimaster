import { ESTUDIO, IDIOMAS, LENGUAS, TEXTOS, type Idioma, type Mundo, type Pagina } from "../datos";
import { ruta } from "../sitio";
import { saludo } from "./Documento";
import { Boton, Icono, IconoWhatsapp, Logo, v } from "./piezas";

/** Las secciones de la portada y el color del telón que lleva hasta cada una. */
export const SECCIONES: { id: string; clave: "servicios" | "proyectos" | "proceso" | "nosotros" | "app" | "preguntas" | "contacto"; mundo: Mundo }[] = [
  { id: "servicios", clave: "servicios", mundo: "azul" },
  { id: "proyectos", clave: "proyectos", mundo: "naranja" },
  { id: "nosotros", clave: "nosotros", mundo: "celeste" },
  { id: "app", clave: "app", mundo: "azul" },
  { id: "preguntas", clave: "preguntas", mundo: "verde" },
  { id: "contacto", clave: "contacto", mundo: "amarillo" },
];
export const nombreDe = (idioma: Idioma, clave: (typeof SECCIONES)[number]["clave"]) => {
  const t = TEXTOS[idioma];
  return clave === "app" ? t.extra.app.nav : clave === "proceso" ? t.services.seeProcess : t.nav.items[clave];
};
type Datos = { idioma: Idioma; pagina: Pagina | "404" };

/** Dentro de la portada se baja hasta la sección; desde otra página, se vuelve a ella. */
export const hacia = ({ idioma, pagina }: Datos, id: string) => (pagina === "inicio" ? `#${id}` : `${ruta("inicio", idioma)}#${id}`);

export function Idiomas({ idioma, pagina }: Datos) {
  return (
    <ul className="idiomas" aria-label={TEXTOS[idioma].lang.label}>
      {LENGUAS.map((l) => (
        <li key={l}>
          <a href={ruta(pagina === "404" ? "inicio" : pagina, l)} lang={IDIOMAS[l].html} hrefLang={IDIOMAS[l].hreflang} aria-label={IDIOMAS[l].nombre} aria-current={l === idioma ? "true" : undefined} data-idioma={l}>
            {l.toUpperCase()}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** El sol se esconde y sale la luna: cambia entre claro y oscuro. */
const Astro = () => (
  <svg className="astro" viewBox="0 0 40 40" aria-hidden="true">
    <g className="astro-rayos">
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d="M18 3.500h4l-1 6.500h-2z" transform={`rotate(${i * 45} 20 20)`} style={v({ "--i": i })} />
      ))}
    </g>
    <mask id="mordisco">
      <rect width="40" height="40" fill="#fff" />
      <circle className="astro-sombra" cx="26" cy="14" r="8.500" fill="#000" />
    </mask>
    <circle className="astro-bola" cx="20" cy="20" r="8" mask="url(#mordisco)" />
  </svg>
);
export function CambiarModo({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma].theme.names;
  return (
    <button type="button" className="redondo" data-modo="" data-claro={t.light} data-oscuro={t.dark} aria-label={t.dark}>
      <Astro />
    </button>
  );
}

export function Cabecera({ idioma, pagina }: Datos) {
  const t = TEXTOS[idioma];
  return (
    <header className="cabecera">
      <div className="cabecera-dentro">
        <a className="marca" href={pagina === "inicio" ? "#inicio" : ruta("inicio", idioma)} aria-label={`${ESTUDIO}, ${t.nav.home}`}>
          <Logo />
          <span className="marca-nombre">Aurora Studios</span>
        </a>
        <nav className="secciones" aria-label={t.nav.label}>
          {SECCIONES.map((s) => (
            <a key={s.id} href={hacia({ idioma, pagina }, s.id)} data-mundo={s.mundo}>
              <span data-texto={nombreDe(idioma, s.clave)}>{nombreDe(idioma, s.clave)}</span>
            </a>
          ))}
        </nav>
        <div className="cabecera-fin">
          <Idiomas idioma={idioma} pagina={pagina} />
          <CambiarModo idioma={idioma} />
          <Boton href={hacia({ idioma, pagina }, "cotizar")} className="boton chico cabecera-cotizar">
            {t.nav.quote}
          </Boton>
          <button type="button" className="redondo abre-menu" aria-label={t.nav.openMenu} data-cierra={t.nav.closeMenu} aria-expanded="false" aria-controls="menu">
            <span className="rayas" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

/** El menú del teléfono: cada sección es una franja de su color que entra como un gajo. */
export function Menu({ idioma, pagina }: Datos) {
  const t = TEXTOS[idioma];
  return (
    <dialog id="menu" className="menu" aria-label={t.nav.menu}>
      <nav aria-label={t.nav.menu}>
        {SECCIONES.map((s, i) => (
          <a key={s.id} href={hacia({ idioma, pagina }, s.id)} className="color ola" data-mundo={s.mundo} style={v({ "--i": i })}>
            <span>{nombreDe(idioma, s.clave)}</span>
            <Icono nombre="flecha" />
          </a>
        ))}
      </nav>
      <div className="menu-pie" style={v({ "--i": SECCIONES.length })}>
        <Boton href={hacia({ idioma, pagina }, "cotizar")}>{t.nav.quote}</Boton>
        <Idiomas idioma={idioma} pagina={pagina} />
        <button type="button" className="plano" data-abre="personalizar">
          <Icono nombre="ajustes" /> {t.prefs.open}
        </button>
      </div>
    </dialog>
  );
}

/** Abajo a la derecha: WhatsApp y, al bajar, el anillo que cuenta lo recorrido y lleva arriba. */
export function Flotantes({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma];
  return (
    <aside className="flotantes" aria-label={t.extra.quick}>
      <a className="subir" href="#contenido" aria-label={t.floating.top}>
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="20" className="subir-pista" />
          <circle cx="24" cy="24" r="20" className="subir-recorrido" pathLength={1} />
        </svg>
        <Icono nombre="arriba" />
      </a>
      <a className="flota-whatsapp ola" href={saludo(idioma)} target="_blank" rel="noopener noreferrer" aria-label={`${t.footer.whatsappLabel} ${t.common.newTab}`}>
        <IconoWhatsapp />
        <span aria-hidden="true">
          <b>{t.extra.write}</b>
        </span>
      </a>
    </aside>
  );
}
