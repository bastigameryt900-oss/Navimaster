import { ESTUDIO, IDIOMAS, LENGUAS, TEXTOS, type Idioma, type Mundo, type Pagina } from "../datos";
import { ruta } from "../sitio";
import { saludo } from "./Documento";
import { Boton, Icono, IconoWhatsapp, Logo, v } from "./piezas";

type Clave = "servicios" | "proyectos" | "proceso" | "nosotros" | "app" | "preguntas" | "contacto";
/** Las secciones de la portada y el color del banderín que lleva a cada una. */
export const SECCIONES: { id: string; clave: Clave; mundo: Mundo }[] = [
  { id: "servicios", clave: "servicios", mundo: "verde" },
  { id: "proyectos", clave: "proyectos", mundo: "amarillo" },
  { id: "nosotros", clave: "nosotros", mundo: "rojo" },
  { id: "app", clave: "app", mundo: "naranja" },
  { id: "preguntas", clave: "preguntas", mundo: "azul" },
  { id: "contacto", clave: "contacto", mundo: "celeste" },
];
export const nombreDe = (idioma: Idioma, clave: Clave) => (clave === "app" ? TEXTOS[idioma].extra.app.nav : clave === "proceso" ? TEXTOS[idioma].services.seeProcess : TEXTOS[idioma].nav.items[clave]);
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

/** Una moneda de papel: sol por un lado y luna por el otro. Cambia entre claro y oscuro. */
export function CambiarModo({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma].theme.names;
  return (
    <button type="button" className="redondo" data-modo="" data-claro={t.light} data-oscuro={t.dark} aria-label={t.dark}>
      <svg className="astro" viewBox="0 0 40 40" aria-hidden="true">
        <g className="astro-sol">
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d="M16.6 6.5 20 .8l3.4 5.7z" transform={`rotate(${i * 36} 20 20)`} />
          ))}
          <circle cx="20" cy="20" r="11.5" />
        </g>
        <path className="astro-luna" d="M25.5 3.8a16.5 16.5 0 1 0 10.7 21.4A13.5 13.5 0 0 1 25.5 3.8z" />
      </svg>
    </button>
  );
}

export function Cabecera({ idioma, pagina }: Datos) {
  const t = TEXTOS[idioma];
  return (
    <header className="cabecera">
      <a className="marca blanca" href={pagina === "inicio" ? "#inicio" : ruta("inicio", idioma)} aria-label={`${ESTUDIO}, ${t.nav.home}`}>
        <Logo />
        <span>Aurora Studios</span>
      </a>
      <nav className="banderines" aria-label={t.nav.label}>
        {SECCIONES.map((s, i) => (
          <a key={s.id} href={hacia({ idioma, pagina }, s.id)} data-mundo={s.mundo} style={v({ "--i": i })}>
            <span className="color">{nombreDe(idioma, s.clave)}</span>
          </a>
        ))}
      </nav>
      <div className="cabecera-fin">
        <div className="tira blanca">
          <Idiomas idioma={idioma} pagina={pagina} />
          <CambiarModo idioma={idioma} />
          <button type="button" className="redondo abre-menu" aria-label={t.nav.openMenu} data-cierra={t.nav.closeMenu} aria-expanded="false" aria-controls="menu">
            <span className="rayas" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </button>
        </div>
        <Boton href={hacia({ idioma, pagina }, "cotizar")} className="boton chico cabecera-cotizar">
          {t.nav.quote}
        </Boton>
      </div>
    </header>
  );
}

/** El menú del teléfono es un folleto doblado en acordeón: cada sección es una cara que se despliega. */
export function Menu({ idioma, pagina }: Datos) {
  const t = TEXTOS[idioma];
  return (
    <dialog id="menu" className="menu" aria-label={t.nav.menu}>
      <nav aria-label={t.nav.menu}>
        {SECCIONES.map((s, i) => (
          <a key={s.id} href={hacia({ idioma, pagina }, s.id)} className="color" data-mundo={s.mundo} style={v({ "--i": i })}>
            <span>{nombreDe(idioma, s.clave)}</span>
            <Icono nombre="flecha" />
          </a>
        ))}
        <div className="menu-pie blanca" style={v({ "--i": SECCIONES.length })}>
          <Boton href={hacia({ idioma, pagina }, "cotizar")}>{t.nav.quote}</Boton>
          <Idiomas idioma={idioma} pagina={pagina} />
          <button type="button" className="plano" data-abre="personalizar">
            <Icono nombre="ajustes" /> {t.prefs.open}
          </button>
        </div>
      </nav>
    </dialog>
  );
}

/** Abajo a la derecha: WhatsApp en una calcomanía y, al bajar, el avión de papel que lleva arriba. */
export function Flotantes({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma];
  return (
    <aside className="flotantes" aria-label={t.extra.quick}>
      <a className="subir" href="#contenido" aria-label={t.floating.top}>
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <path d="M32 4 6 54l22-9 1 15 3-9 3 9 1-15 22 9z" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round" />
          <path d="M32 4 6 54l22-9z" className="avion-a" />
          <path d="M32 4 58 54l-22-9z" className="avion-b" />
          <path d="M32 4 28 45l1 15 3-9z" className="avion-c" />
          <path d="M32 4 36 45l-1 15-3-9z" className="avion-d" />
        </svg>
      </a>
      <a className="flota-whatsapp" href={saludo(idioma)} target="_blank" rel="noopener noreferrer" aria-label={`${t.footer.whatsappLabel} ${t.common.newTab}`}>
        <IconoWhatsapp />
        <span aria-hidden="true">
          <b>{t.extra.write}</b>
        </span>
      </a>
    </aside>
  );
}
