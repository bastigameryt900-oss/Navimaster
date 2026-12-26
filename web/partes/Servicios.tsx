import { con, haciaWhatsapp, pesos, SERVICIOS, TEXTOS, type Idioma } from "../datos";
import { recurso } from "../sitio";
import { Anillo, Boton, Grada, Icono, IconoWhatsapp, Titulo, v } from "./piezas";
import { VerExplicacion } from "./Relato";

/** El bucle 3D de un servicio. Su suelo es del mismo color que la sección: no se le ve el borde. En modo daltónico, donde la sección cambia de color, va su imagen recortada. */
const Bucle = ({ cual }: { cual: string }) => (
  <video className="bucle" width={720} height={720} muted loop playsInline preload="none" data-poster={recurso(`media/${cual}.webp`)} data-bucle="" aria-hidden="true" tabIndex={-1}>
    <source src={recurso(`media/${cual}.mp4`)} type="video/mp4" />
  </video>
);

export function Servicios({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma].services;
  const { extra, common } = TEXTOS[idioma];
  const nombres = [...SERVICIOS.map((s) => ({ id: s.id as string, nombre: t.items[s.id].name, mundo: s.mundo })), { id: "custom", nombre: t.custom.name, mundo: "naranja" as const }];
  return (
    <section id="servicios" className="servicios" aria-labelledby="servicios-title">
      <header className="cabeza-seccion ancho">
        <Titulo id="servicios-title" texto={t.title} cinta="verde" />
        <p className="entrada" data-entra="sube">
          {t.lead} {t.currencyNote}
        </p>
        <VerExplicacion idioma={idioma} />
      </header>
      <div className="pila">
        <nav className="ruleta" aria-label={extra.servicesNav}>
          <Anillo n={nombres.length} colores={nombres.map((s) => s.mundo)} dentro={25} fuera={45} rendija={3} className="ruleta-anillo" />
          <ol>
            {nombres.map((s, i) => (
              <li key={s.id}>
                <a href={`#svc-${s.id}`} data-directo="" aria-label={s.nombre} data-mundo={s.mundo} style={v({ "--a": `${(i * 360) / nombres.length}deg` })}>
                  <span aria-hidden="true">{s.nombre}</span>
                </a>
              </li>
            ))}
          </ol>
          <span className="ruleta-numero" aria-hidden="true">
            1
          </span>
        </nav>
        {SERVICIOS.map((s, i) => {
          const suyo = t.items[s.id];
          return (
            <article key={s.id} className="panel color" data-mundo={s.mundo} aria-labelledby={`svc-${s.id}`} style={v({ "--i": i })}>
              <Grada desde={i * 5} />
              <div className="panel-dentro ancho">
                <div className="panel-escena" style={v({ "--foto": `url(${recurso(`img/servicio-${s.id}.webp`)})` })}>
                  <Bucle cual={s.id} />
                  <VerExplicacion idioma={idioma} servicio={s.id} />
                </div>
                <div className="panel-texto">
                  <h3 id={`svc-${s.id}`} className="titulo" data-letras="" tabIndex={-1}>
                    {suyo.name}
                  </h3>
                  <p className="panel-que">{suyo.description}</p>
                  <p className="panel-gancho">{suyo.benefit}</p>
                  <ul className="panel-lista" aria-label={t.includes}>
                    {suyo.features.map((f, k) => (
                      <li key={f} style={v({ "--i": k })}>
                        <Icono nombre="visto" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <dl className="precios">
                    {s.precios.map((p, k) => (
                      <div key={p} className="precio" style={v({ "--i": k })}>
                        <dt>{suyo.priceNotes[k]}</dt>
                        <dd data-cifras="">{pesos(idioma, p)}</dd>
                      </div>
                    ))}
                    {!s.precios.length && (
                      <div className="precio">
                        <dt>{suyo.priceNotes[0]}</dt>
                        <dd>{t.items.apps.price}</dd>
                      </div>
                    )}
                  </dl>
                  <p className="acciones">
                    <Boton href="#cotizar" data-servicio={s.id}>
                      {t.cta} <Icono nombre="flecha" />
                    </Boton>
                    <Boton href={haciaWhatsapp(con(t.askMessage, { n: suyo.name }))} className="boton-2" afuera={common.newTab}>
                      <IconoWhatsapp /> {t.ask}
                    </Boton>
                    {s.id === "bots" && (
                      <a className="plano" href="#demo-bot" data-mundo="celeste">
                        {t.tryBot}
                      </a>
                    )}
                    {s.id === "web" && (
                      <a className="plano" href="#proyectos" data-mundo="naranja">
                        {t.seeProjects}
                      </a>
                    )}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
        <article className="panel color" data-mundo="naranja" aria-labelledby="svc-custom" style={v({ "--i": SERVICIOS.length })}>
          <Grada desde={2} />
          <div className="panel-dentro ancho">
            <div className="panel-escena" style={v({ "--foto": `url(${recurso("img/servicio-medida.webp")})` })}>
              <Bucle cual="medida" />
              <VerExplicacion idioma={idioma} servicio="medida" />
            </div>
            <div className="panel-texto">
              <h3 id="svc-custom" className="titulo" data-letras="" tabIndex={-1}>
                {t.custom.title}
              </h3>
              <p className="panel-gancho">{t.custom.text}</p>
              <p className="precio suelto">{t.custom.price}</p>
              <p className="acciones">
                <Boton href="#cotizar" data-servicio="otro">
                  {t.custom.cta} <Icono nombre="flecha" />
                </Boton>
                <a className="plano" href="#proceso" data-mundo="amarillo">
                  {t.seeProcess}
                </a>
              </p>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
