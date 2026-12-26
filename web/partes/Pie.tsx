import { ESTUDIO, INSTAGRAM, SERVICIOS, TEXTOS, WHATSAPP, type Idioma, type Pagina } from "../datos";
import { ruta } from "../sitio";
import { hacia, Idiomas, nombreDe, SECCIONES } from "./Cabecera";
import { saludo } from "./Documento";
import { Borde, Icono, IconoWhatsapp, Logo } from "./piezas";

/** La contratapa: todo lo del sitio a mano, y el nombre recortado letra por letra. */
export function Pie({ idioma, pagina }: { idioma: Idioma; pagina: Pagina | "404" }) {
  const t = TEXTOS[idioma];
  const aqui = { idioma, pagina };
  return (
    <footer className="pie hoja" aria-label={t.nav.footerLabel}>
      <Borde de={pagina === "inicio" ? "azul" : pagina === "404" ? "celeste" : "blanco"} corte={pagina === "inicio" ? "ola" : "roto"} />
      <div className="pie-dentro">
        <div className="pie-marca">
          <Logo />
          <p>{t.footer.tagline}</p>
        </div>
        <nav aria-label={t.footer.navTitle}>
          <h2>{t.footer.navTitle}</h2>
          <ul>
            {SECCIONES.map((s) => (
              <li key={s.id}>
                <a href={hacia(aqui, s.id)} data-mundo={s.mundo}>
                  {nombreDe(idioma, s.clave)}
                </a>
              </li>
            ))}
            <li>
              <a href={hacia(aqui, "proceso")} data-mundo="azul">
                {nombreDe(idioma, "proceso")}
              </a>
            </li>
          </ul>
        </nav>
        <nav aria-label={t.footer.servicesTitle}>
          <h2>{t.footer.servicesTitle}</h2>
          <ul>
            {SERVICIOS.map((s) => (
              <li key={s.id}>
                <a href={hacia(aqui, `svc-${s.id}`)} data-mundo={s.mundo}>
                  {t.services.items[s.id].name}
                </a>
              </li>
            ))}
            <li>
              <a href={hacia(aqui, "svc-custom")} data-mundo="naranja">
                {t.services.custom.name}
              </a>
            </li>
          </ul>
        </nav>
        <div>
          <h2>{t.footer.contactTitle}</h2>
          <ul>
            <li>
              <a href={saludo(idioma)} target="_blank" rel="noopener noreferrer" aria-label={`${t.footer.whatsappLabel}, ${WHATSAPP.visible} ${t.common.newTab}`}>
                <IconoWhatsapp /> {WHATSAPP.visible}
              </a>
            </li>
            <li>
              <a href={INSTAGRAM.url} target="_blank" rel="noopener noreferrer" aria-label={`${t.footer.instagramLabel} ${t.common.newTab}`}>
                <Icono nombre="instagram" /> @{INSTAGRAM.cuenta}
              </a>
            </li>
            <li className="pie-lugar">
              <Icono nombre="lugar" /> {t.common.location}
            </li>
          </ul>
        </div>
        <div>
          <h2>{t.footer.prefsTitle}</h2>
          <Idiomas {...aqui} />
          <button type="button" className="plano" data-abre="personalizar">
            <Icono nombre="ajustes" /> {t.prefs.footerLink}
          </button>
          <h2>{t.footer.legalTitle}</h2>
          <ul>
            {([["terminos", "terms"], ["privacidad", "privacy"], ["cookies", "cookies"]] as const).map(([p, clave]) => (
              <li key={p}>
                <a href={ruta(p, idioma)} aria-current={p === pagina ? "page" : undefined}>
                  {t.legal[clave].nav}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="pie-firma" data-letras="" aria-hidden="true">
        Aurora Studios
      </p>
      <p className="pie-derechos">
        © {new Date().getFullYear()} {ESTUDIO}. {t.footer.rights}
      </p>
    </footer>
  );
}
