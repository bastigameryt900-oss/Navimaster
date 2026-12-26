import type { ReactNode } from "react";
import { IDIOMAS, LENGUAS, pesos, SERVICIOS, TEXTOS, type Idioma } from "../datos";
import { ruta } from "../sitio";
import { Anillo, Boton, Grada, Icono, IconoWhatsapp, Imagen, Titulo } from "./piezas";
import { A, BOLA } from "../../lib/logo";
import { saludo } from "./Documento";
import { juguetes } from "./Portada";

/**
 * El formulario arma un mensaje de WhatsApp y no guarda nada (cliente/cotizar.ts).
 * Cada dato completo enciende un gajo del anillo, y al lado se ve cómo va quedando el mensaje.
 */
export function Cotizar({ idioma }: { idioma: Idioma }) {
  const { quote: t, services, extra, hero, common } = TEXTOS[idioma];
  const Campo = ({ nombre, children, ancho = false, titulo }: { nombre: "name" | "email" | "whatsapp" | "description"; children: ReactNode; ancho?: boolean; titulo: string }) => (
    <div className="campo" data-campo={nombre} data-ancho={ancho || undefined}>
      <label htmlFor={`quote-${nombre}`}>
        {titulo} <Obligatorio />
      </label>
      {children}
      <p className="campo-error" id={`quote-${nombre}-error`} hidden />
    </div>
  );
  const Obligatorio = () => (
    <>
      <span aria-hidden="true">*</span>
      <span className="sr-only"> ({t.required})</span>
    </>
  );
  const describe = (n: string) => `quote-${n}-error`;
  return (
    <section id="cotizar" className="cotizar color" data-mundo="rojo" aria-labelledby="cotizar-title">
      <Grada desde={12} />
      <div className="cotizar-dentro ancho">
        <header className="cotizar-cabeza">
          <Titulo id="cotizar-title" texto={t.title} cinta="amarillo" />
          <p className="entrada">{t.lead}</p>
          <div className="lista-precios">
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
        <div className="cotizar-tarjeta" data-entra="pieza">
          <div className="sin-js">
            <p>{extra.direct}</p>
            <Boton href={saludo(idioma)} className="boton grande" afuera={common.newTab}>
              <IconoWhatsapp /> {hero.ctaWhatsapp}
            </Boton>
          </div>
          {/* `dialog` fuera de un diálogo no manda nada: si el guion no carga, los datos no salen de aquí. */}
          <form method="dialog" noValidate data-cotizar="" aria-labelledby="cotizar-title">
            <div className="errores" role="alert" tabIndex={-1} hidden>
              <b />
              <ul />
            </div>
            <fieldset className="campo servicio" data-campo="service" data-ancho="" id="quote-service">
              <legend>
                {t.fields.service.label} <Obligatorio />
              </legend>
              <div className="servicio-opciones">
                {juguetes(idioma).map((j) => (
                  <label key={j.cual} className="servicio-opcion pulsa" data-mundo={j.mundo}>
                    <input id={`quote-service-${j.cual}`} type="radio" name="service" value={j.cual === "medida" ? "otro" : j.cual} data-nombre={j.nombre} aria-describedby={describe("service")} />
                    <span className="servicio-foto">
                      <Imagen nombre={`img/servicio-${j.cual}.webp`} ancho={j.foto[0]} alto={j.foto[1]} />
                    </span>
                    <span>{j.nombre}</span>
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
                  <label key={valor} className="ficha pulsa">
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
                  <label key={l} className="ficha pulsa">
                    <input id={`quote-language-${l}`} type="radio" name="language" value={l} data-nombre={t.languages[l]} defaultChecked={l === idioma} lang={IDIOMAS[l].html} />
                    <span>{t.languages[l]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Campo nombre="description" titulo={t.fields.description.label} ancho>
              <textarea id="quote-description" name="description" rows={4} maxLength={1200} placeholder={t.fields.description.placeholder} aria-describedby={describe("description")} required />
              <span className="contador" aria-hidden="true">
                <i />
              </span>
            </Campo>
            <div className="campo" data-campo="privacy" data-ancho="">
              <label className="casilla pulsa">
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
              <button type="submit" className="boton grande ola">
                <span className="boton-dentro">
                  <IconoWhatsapp /> {t.submit}
                </span>
              </button>
              <p className="nota">{t.note}</p>
            </div>
          </form>
          <div className="enviado" hidden tabIndex={-1}>
            <div className="enviado-anillo" aria-hidden="true">
              <Anillo n={12} colores={["azul", "amarillo", "rojo", "celeste", "naranja", "verde"]} dentro={34} fuera={48} rendija={3} />
              <Icono nombre="visto" />
            </div>
            <h3>{t.sent.title}</h3>
            <p data-bien="">{t.sent.body}</p>
            <p data-mal="" hidden>
              {t.sent.blocked}
            </p>
            <p className="acciones">
              <a className="boton ola" data-abrir="" target="_blank" rel="noopener noreferrer" href="#cotizar">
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
        <aside className="previa" aria-hidden="true">
          <div className="avance">
            <div className="avance-anillo">
              <Anillo n={8} colores={["amarillo", "celeste", "verde", "naranja", "azul", "amarilloClaro", "verde", "celeste"]} dentro={34} fuera={48} rendija={3.4} />
              <svg viewBox="0 0 100 100" className="avance-a">
                <path d={A.d} fill="none" stroke="currentColor" strokeWidth={A.trazo} strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={BOLA.x} cy={BOLA.y} r={BOLA.r} fill="var(--bola)" />
              </svg>
            </div>
            <p data-avance={extra.progress}>{extra.progress.replace("{n}", "0")}</p>
          </div>
          <p className="previa-titulo">{extra.preview}</p>
          <div className="previa-globo">
            <p data-previa="" />
          </div>
        </aside>
      </div>
      <script type="application/json" data-textos="" dangerouslySetInnerHTML={{ __html: JSON.stringify({ errores: t.errors, resumen: t.errorSummary, mensaje: t.message, campos: { ...Object.fromEntries(Object.entries(t.fields).map(([k, f]) => [k, f.label])), privacy: t.privacy.label }, listo: extra.sent }).replace(/</g, "\\u003c") }} />
    </section>
  );
}
