import { con, FECHAS, IDIOMAS, MUNDO_DE, TEXTOS, type Idioma, type Mundo } from "../datos";
import { ruta } from "../sitio";
import { Borde, Icono, Titulo, v } from "./piezas";

type Bloque = { title: string; before?: string[]; list?: string[]; after?: string[] };
const DOCUMENTOS = [["terminos", "terms"], ["privacidad", "privacy"], ["cookies", "cookies"]] as const;

/** Lo único que el sitio deja en el navegador, en el orden en que lo explica la política. */
const GUARDADO = ["aurora-lang", "aurora-theme", "aurora-prefs", "aurora-lang-suggest-dismissed", "aurora-cookies-ok"];

const COLOR_DE: Mundo[] = ["azul", "rojo", "amarillo", "verde", "naranja", "celeste"];

/** Términos, privacidad y cookies: el mismo texto de siempre, con índice y secciones numeradas. */
export function Legal({ idioma, pagina }: { idioma: Idioma; pagina: "terminos" | "cookies" | "privacidad" }) {
  const t = TEXTOS[idioma].legal;
  const clave = DOCUMENTOS.find(([p]) => p === pagina)![1];
  const doc = t[clave] as unknown as { title: string; intro: string[]; sections: Bloque[]; table?: { caption: string; name: string; purpose: string; duration: string; rows: string[]; until: string } };
  const fecha = new Intl.DateTimeFormat(IDIOMAS[idioma].html, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(FECHAS[pagina]));
  return (
    <>
      <header className="legal-cabeza hoja" data-mundo={MUNDO_DE[pagina]}>
        <div className="ancho">
          <a className="plano" href={ruta("inicio", idioma)}>
            <Icono nombre="flecha" className="al-reves" /> {t.back}
          </a>
          <Titulo como="h1" texto={doc.title} />
          <p className="legal-fecha">{con(t.updated, { n: fecha })}</p>
          {t.translationNote && <p>{t.translationNote}</p>}
          {doc.intro.map((p) => (
            <p key={p} className="entrada">
              {p}
            </p>
          ))}
        </div>
      </header>
      <div className="legal-cuerpo hoja" data-mundo="blanco">
        <Borde de={MUNDO_DE[pagina]} corte="roto" />
        <div className="legal ancho">
        <nav className="indice" aria-label={t.contents}>
          <h2>{t.contents}</h2>
          <ol>
            {doc.sections.map((s, i) => (
              <li key={s.title}>
                <a href={`#s${i + 1}`} data-directo="">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
          <h2>{t.related}</h2>
          <ul>
            {DOCUMENTOS.filter(([p]) => p !== pagina).map(([p, k]) => (
              <li key={p}>
                <a href={ruta(p, idioma)}>{t[k].nav}</a>
              </li>
            ))}
          </ul>
        </nav>
        <article>
          {doc.sections.map((s, i) => (
            <section key={s.title} id={`s${i + 1}`} data-entra="sube">
              <h2 style={v({ "--i": i })}>
                <span aria-hidden="true" data-mundo={COLOR_DE[i % 6]}>
                  {i + 1}
                </span>{" "}
                <span>{s.title}</span>
              </h2>
              {s.before?.map((p) => (
                <p key={p}>{p}</p>
              ))}
              {doc.table && i === 1 && (
                <div className="tabla" tabIndex={0} role="region" aria-label={s.title}>
                  <table role="table">
                    <caption className="sr-only">{doc.table.caption}</caption>
                    <thead>
                      <tr>
                        <th scope="col">{doc.table.name}</th>
                        <th scope="col">{doc.table.purpose}</th>
                        <th scope="col">{doc.table.duration}</th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup">
                      {doc.table.rows.map((f, k) => (
                        <tr key={f} role="row">
                          <td role="cell">
                            <code>{GUARDADO[k]}</code>
                          </td>
                          <td role="cell">{f}</td>
                          <td role="cell" data-dura={doc.table!.duration}>
                            {doc.table!.until}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {s.list && (
                <ul>
                  {s.list.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
              {s.after?.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </section>
          ))}
        </article>
        </div>
      </div>
    </>
  );
}
