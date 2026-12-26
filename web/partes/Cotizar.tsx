import type { ReactNode } from "react";
import { FILA, IDIOMAS, LENGUAS, pesos, precioDesde, SERVICIOS, TEXTOS, type Idioma, type Mundo } from "../datos";
import { ruta } from "../sitio";
import { saludo } from "./Documento";
import { Borde, Boton, Icono, IconoWhatsapp, Imagen, Logo, Titulo, v } from "./piezas";

/** El matasellos que cae sobre la estampilla elegida. */
const Matasellos = () => (
  <svg className="matasellos" viewBox="0 0 150 80" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round">
    <circle cx="40" cy="40" r="34" />
    <circle cx="40" cy="40" r="24" />
    <path d="m29 41 8 8 15-17M82 22q8-7 16 0t16 0 16 0 14 0M82 34q8-7 16 0t16 0 16 0 14 0M82 46q8-7 16 0t16 0 16 0 14 0M82 58q8-7 16 0t16 0 16 0 14 0" />
  </svg>
);

/**
 * El formulario es una carta por avión: arma un mensaje de WhatsApp y no guarda nada (cliente/cotizar.ts).
 * Cada dato completo hace avanzar el avión una escala, y al lado se ve cómo va quedando el mensaje.
 */
export function Cotizar({ idioma }: { idioma: Idioma }) {
  const { quote: t, services, extra, hero, common } = TEXTOS[idioma];
  const Obligatorio = () => (
    <>
      <span aria-hidden="true">*</span>
      <span className="sr-only"> ({t.required})</span>
    </>
  );
  const Campo = ({ nombre, children, ancho = false, titulo }: { nombre: "name" | "email" | "whatsapp" | "description"; children: ReactNode; ancho?: boolean; titulo: string }) => (
    <div className="campo" data-campo={nombre} data-ancho={ancho || undefined}>
      <label htmlFor={`quote-${nombre}`}>
        {titulo} <Obligatorio />
      </label>
      {children}
      <p className="campo-error" id={`quote-${nombre}-error`} hidden />
    </div>
  );
  const describe = (n: string) => `quote-${n}-error`;
  const estampillas: { cual: string; valor: string; nombre: string; mundo: Mundo; precio: string }[] = [
    ...SERVICIOS.map((s) => ({ cual: s.id as string, valor: s.id as string, nombre: services.items[s.id].name, mundo: s.mundo, precio: precioDesde(idioma, s) })),
    { cual: "medida", valor: "otro", nombre: services.custom.name, mundo: "naranja", precio: services.custom.price },
  ];
  return (
    <section id="cotizar" className="cotizar hoja" data-mundo="azul" aria-labelledby="cotizar-title">
      <Borde de="blanco" corte="fiesta" />
      <div className="cotizar-dentro ancho">
        <header className="cotizar-cabeza">
          <Titulo id="cotizar-title" texto={t.title} />
          <p className="entrada" data-entra="sube">
            {t.lead}
          </p>
          <div className="boleta blanca" data-vista="">
            <h3>{t.pricesTitle}</h3>
            <dl>
              {SERVICIOS.map((s) => (
                <div key={s.id}>
                  <dt>{services.items[s.id].name}</dt>
                  <dd>{s.precios.map((p) => pesos(idioma, p)).join(" / ") || services.items.apps.price}</dd>
                </div>
              ))}
              <div>
                <dt>{services.custom.name}</dt>
                <dd>{services.custom.price}</dd>
              </div>
            </dl>
          </div>
        </header>

        <div className="carta blanca" data-vista="">
          <div className="sin-js">
            <p>{extra.direct}</p>
            <Boton href={saludo(idioma)} afuera={common.newTab}>
              <IconoWhatsapp /> {hero.ctaWhatsapp}
            </Boton>
          </div>
          <div className="avance" aria-hidden="true" data-quieto="">
            <div className="avance-anillo">
              {FILA.concat("azul", "rojo")
                .slice(0, 8)
                .map((c, i) => (
                  <i key={i} data-gajo="" data-mundo={c} style={v({ "--i": i })} />
                ))}
              <svg viewBox="0 0 64 64" className="avance-avion">
                <path d="M60 32 6 8l12 22z" fill="var(--azul)" />
                <path d="M60 32 6 56l12-22z" fill="var(--rojo)" />
                <path d="M60 32 18 30l-6 2 6 2z" fill="var(--noche)" />
              </svg>
            </div>
            <p data-avance={extra.progress}>{extra.progress.replace("{n}", "0")}</p>
          </div>
          {/* `dialog` fuera de un diálogo no manda nada: si el guion no carga, los datos no salen de aquí. */}
          <form method="dialog" noValidate data-cotizar="" aria-labelledby="cotizar-title">
            <div className="errores" role="alert" tabIndex={-1} hidden>
              <b />
              <ul />
            </div>
            <fieldset className="campo servicio-campo" data-campo="service" data-ancho="" id="quote-service">
              <legend>
                {t.fields.service.label} <Obligatorio />
              </legend>
              <div className="estampillas">
                {estampillas.map((e, i) => (
                  <label key={e.cual} className="servicio-opcion estampilla" data-mundo={e.mundo} style={v({ "--i": i })}>
                    <input id={`quote-service-${e.cual}`} type="radio" name="service" value={e.valor} data-nombre={e.nombre} aria-describedby={describe("service")} />
                    <span className="estampilla-papel">
                      <span className="estampilla-foto">
                        <Imagen nombre={`img/sello-${e.cual}.webp`} ancho={300} alto={300} />
                      </span>
                      <b>{e.nombre}</b>
                      <small>{e.precio}</small>
                    </span>
                    <Matasellos />
                  </label>
                ))}
              </div>
              <p className="campo-error" id={describe("service")} hidden />
            </fieldset>
            <Campo nombre="name" titulo={t.fields.name.label}>
              <input id="quote-name" name="name" type="text" autoComplete="name" maxLength={80} placeholder={t.fields.name.placeholder} aria-describedby={describe("name")} required />
            </Campo>
            <Campo nombre="email" titulo={t.fields.email.label}>
              <input id="quote-email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={120} placeholder={t.fields.email.placeholder} aria-describedby={describe("email")} required />
            </Campo>
            <Campo nombre="whatsapp" titulo={t.fields.whatsapp.label} ancho>
              <input id="quote-whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder={t.fields.whatsapp.placeholder} aria-describedby={`quote-whatsapp-hint ${describe("whatsapp")}`} required />
              <p className="campo-pista" id="quote-whatsapp-hint">
                {t.fields.whatsapp.hint}
              </p>
            </Campo>
            <fieldset className="campo" data-campo="budget" data-ancho="" id="quote-budget">
              <legend>
                {t.fields.budget.label} <Obligatorio />
              </legend>
              <div className="fichas">
                {Object.entries(t.budgets).map(([valor, nombre]) => (
                  <label key={valor} className="ficha-opcion">
                    <input id={`quote-budget-${valor}`} type="radio" name="budget" value={valor} data-nombre={nombre} aria-describedby={describe("budget")} />
                    <span>{nombre}</span>
                  </label>
                ))}
              </div>
              <p className="campo-error" id={describe("budget")} hidden />
            </fieldset>
            <fieldset className="campo" data-campo="language" data-ancho="" id="quote-language">
              <legend>{t.fields.language.label}</legend>
              <div className="fichas">
                {LENGUAS.map((l) => (
                  <label key={l} className="ficha-opcion">
                    <input id={`quote-language-${l}`} type="radio" name="language" value={l} data-nombre={t.languages[l]} defaultChecked={l === idioma} lang={IDIOMAS[l].html} />
                    <span>{t.languages[l]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Campo nombre="description" titulo={t.fields.description.label} ancho>
              <textarea id="quote-description" name="description" rows={5} maxLength={1200} placeholder={t.fields.description.placeholder} aria-describedby={describe("description")} required />
              <span className="contador" aria-hidden="true">
                <i />
              </span>
            </Campo>
            <div className="campo" data-campo="privacy" data-ancho="">
              <label className="casilla">
                <input id="quote-privacy" name="privacy" type="checkbox" aria-describedby={describe("privacy")} required />
                <i aria-hidden="true">
                  <Icono nombre="visto" />
                </i>
                <span>{t.privacy.label}</span>
              </label>
              <a className="plano" href={ruta("privacidad", idioma)} target="_blank" rel="noopener">
                {t.privacy.link}
                <span className="sr-only"> {TEXTOS[idioma].common.newTab}</span>
              </a>
              <p className="campo-error" id={describe("privacy")} hidden />
            </div>
            <div className="enviar" data-ancho="">
              <button type="submit" className="boton grande">
                <span className="boton-dentro">
                  <IconoWhatsapp /> {t.submit}
                </span>
              </button>
              <p className="nota">{t.note}</p>
            </div>
          </form>
          <div className="enviado" hidden tabIndex={-1}>
            <div className="sobre" aria-hidden="true">
              <span className="sobre-atras" />
              <span className="sobre-carta" />
              <span className="sobre-frente" />
              <span className="sobre-tapa" />
              <span className="sobre-sello">
                <Logo />
              </span>
            </div>
            <h3 className="titulo-2">{t.sent.title}</h3>
            <p data-bien="">{t.sent.body}</p>
            <p data-mal="" hidden>
              {t.sent.blocked}
            </p>
            <p className="acciones">
              <a className="boton" data-abrir="" target="_blank" rel="noopener noreferrer" href="#cotizar">
                <span className="boton-dentro">
                  <IconoWhatsapp /> {t.sent.open}
                </span>
              </a>
              <button type="button" className="plano" data-otra="">
                {t.sent.reset}
              </button>
            </p>
          </div>
        </div>

        <aside className="previa" aria-hidden="true" data-quieto="">
          <p className="previa-titulo">{extra.preview}</p>
          <div className="postal-previa blanca">
            <p data-previa="" />
            <div className="postal-lado">
              <span className="postal-sello">
                <Logo />
              </span>
              <b>Aurora Studios</b>
              <span>{common.location}</span>
            </div>
          </div>
        </aside>
      </div>
      <script type="application/json" data-textos="" dangerouslySetInnerHTML={{ __html: JSON.stringify({ errores: t.errors, resumen: t.errorSummary, mensaje: t.message, campos: { ...Object.fromEntries(Object.entries(t.fields).map(([k, f]) => [k, f.label])), privacy: t.privacy.label }, listo: extra.sent }).replace(/</g, "\\u003c") }} />
    </section>
  );
}
