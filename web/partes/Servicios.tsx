import type { ReactNode } from "react";
import { con, haciaWhatsapp, pesos, SERVICIOS, TEXTOS, type Idioma, type Mundo } from "../datos";
import { Borde, Boton, Icono, IconoWhatsapp, ImagenFija, Titulo, v } from "./piezas";
import { VerExplicacion } from "./Relato";

/** Un precio en su etiqueta de cartulina, con el hilo todavía puesto. */
const Etiqueta = ({ nota, precio, i }: { nota: string; precio: string; i: number }) => (
  <div className="precio" style={v({ "--i": i })}>
    <dt>{nota}</dt>
    <dd>{precio}</dd>
  </div>
);

/** La ficha de un servicio y, al lado, la mesa donde se arma desde una hoja plana (cliente/servicios.ts). */
function Ficha({ idioma, id, cual, mundo, nombre, children }: { idioma: Idioma; id: string; cual: string; mundo: Mundo; nombre: string; children: ReactNode }) {
  return (
    <article id={id} className="servicio" data-mundo={mundo} data-cual={cual} aria-labelledby={`${id}-nombre`}>
      <div className="servicio-mesa escena" aria-hidden="true">
        <span className="escena-fija">
          <ImagenFija nombre={`img/modelo-${cual}.webp`} ancho={900} alto={900} />
        </span>
      </div>
      <div className="ficha blanca">
        <h3 id={`${id}-nombre`} className="titulo titulo-2" data-letras="">
          {nombre}
        </h3>
        {children}
        <VerExplicacion idioma={idioma} servicio={cual} />
      </div>
    </article>
  );
}

/** En las lengüetas caben dos líneas: «Videos para / YouTube», «Proyecto / a medida». */
const enDosLineas = (nombre: string) => nombre.replace(/ para /, "\u00a0para ").replace(/ (a|sob) /, " $1\u00a0");

export function Servicios({ idioma }: { idioma: Idioma }) {
  const { services: t, extra, common } = TEXTOS[idioma];
  const nombres = [...SERVICIOS.map((s) => ({ id: s.id as string, nombre: t.items[s.id].name, mundo: s.mundo })), { id: "custom", nombre: t.custom.name, mundo: "naranja" as Mundo }];
  return (
    <section id="servicios" className="servicios hoja" data-mundo="verde" aria-labelledby="servicios-title">
      <Borde de="azul" />
      <header className="cabeza-seccion ancho">
        <Titulo id="servicios-title" texto={t.title} />
        <p className="entrada" data-entra="sube">
          {t.lead} {t.currencyNote}
        </p>
        <VerExplicacion idioma={idioma} />
      </header>
      <div className="taller">
        <div className="taller-mesa escena" aria-hidden="true" />
        <nav className="lenguetas" aria-label={extra.servicesNav}>
          <ol>
            {nombres.map((s, i) => (
              <li key={s.id}>
                <a href={`#svc-${s.id}`} data-directo="" className="color" data-mundo={s.mundo} style={v({ "--i": i })}>
                  {enDosLineas(s.nombre)}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="taller-lista">
          {SERVICIOS.map((s) => {
            const suyo = t.items[s.id];
            const precios = s.precios.length ? s.precios.map((p) => pesos(idioma, p)) : [t.items.apps.price];
            return (
              <Ficha key={s.id} idioma={idioma} id={`svc-${s.id}`} cual={s.id} mundo={s.mundo} nombre={suyo.name}>
                <p>{suyo.description}</p>
                <ul className="lista-vistos" aria-label={t.includes}>
                  {suyo.features.map((f, k) => (
                    <li key={f} style={v({ "--i": k })}>
                      <Icono nombre="visto" />
                      {f}
                    </li>
                  ))}
                </ul>
                <p className="gancho">{suyo.benefit}</p>
                <dl className="precios">
                  {precios.map((p, k) => (
                    <Etiqueta key={suyo.priceNotes[k]} nota={suyo.priceNotes[k]} precio={p} i={k} />
                  ))}
                </dl>
                <p className="acciones">
                  <Boton href="#cotizar" data-servicio={s.id}>
                    {t.cta} <Icono nombre="flecha" />
                  </Boton>
                  <Boton href={haciaWhatsapp(con(t.askMessage, { n: suyo.name }))} className="boton-2" afuera={common.newTab}>
                    <IconoWhatsapp /> {t.ask}
                  </Boton>
                  {s.id === "bots" && (
                    <a className="plano" href="#demo-bot">
                      {t.tryBot}
                    </a>
                  )}
                  {s.id === "web" && (
                    <a className="plano" href="#proyectos">
                      {t.seeProjects}
                    </a>
                  )}
                </p>
              </Ficha>
            );
          })}
          <Ficha idioma={idioma} id="svc-custom" cual="medida" mundo="naranja" nombre={t.custom.title}>
            <p>{t.custom.text}</p>
            <dl className="precios">
              <Etiqueta nota={t.custom.name} precio={t.custom.price} i={0} />
            </dl>
            <p className="acciones">
              <Boton href="#cotizar" data-servicio="otro">
                {t.custom.cta} <Icono nombre="flecha" />
              </Boton>
              <a className="plano" href="#proceso">
                {t.seeProcess}
              </a>
            </p>
          </Ficha>
        </div>
      </div>
    </section>
  );
}
