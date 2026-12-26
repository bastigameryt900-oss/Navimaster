import { BLANCO, con, DURACION, EXPLICA, FILA, haciaWhatsapp, NOCHE, TEXTOS, type Idioma } from "../datos";
import { recurso } from "../sitio";
import { Anillo, Boton, Icono, IconoWhatsapp } from "./piezas";

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
/** Sin guiones, el mismo enlace muestra el video en la parte que toca. */
const enlace = (i: number) => recurso(`media/servicios.mp4${i < 0 ? "" : `#t=${EXPLICA[i].desde},${EXPLICA[i].hasta}`}`);

/** «Ver explicación»: abre el video en ese servicio, o entero si no se dice cuál. Lo lleva cliente/relato.ts. */
export function VerExplicacion({ idioma, servicio }: { idioma: Idioma; servicio?: string }) {
  const x = TEXTOS[idioma].extra.explain;
  const i = EXPLICA.findIndex((p) => p.servicio && p.servicio === servicio);
  const dura = i < 0 ? DURACION : EXPLICA[i].hasta - EXPLICA[i].desde;
  return (
    <a className={`explica ola ${i < 0 ? "entera" : ""}`} href={enlace(i)} data-relato={i < 0 ? "todo" : i}>
      <span className="explica-bola" aria-hidden="true">
        <Icono nombre="play" />
      </span>
      <span className="explica-texto">
        <b>{i < 0 ? x.all : x.one}</b>
        <small>
          {reloj(dura)} · {x.note}
        </small>
      </span>
    </a>
  );
}

/**
 * La explicación de los servicios, contada con voz. En el teléfono llena la pantalla y las partes son barras;
 * si hay sitio a los lados, van con su nombre a la izquierda y lo que se puede hacer, a la derecha.
 */
export function Relato({ idioma }: { idioma: Idioma }) {
  const { extra, services: t, common, contact, nav } = TEXTOS[idioma];
  const x = extra.explain;
  const nombre = (p: (typeof EXPLICA)[number], i: number) => (p.servicio === "medida" ? t.custom.name : p.servicio ? t.items[p.servicio].name : i ? x.last : x.hello);
  return (
    <dialog id="relato" className="relato color" data-mundo={EXPLICA[0].mundo} aria-label={x.title} data-siguiente={x.next}>
      <Anillo n={22} colores={FILA} dentro={29} fuera={49} rendija={1.6} className="relato-anillo" />
      <ol className="relato-partes" aria-label={x.chapters}>
        {EXPLICA.map((p, i) => (
          <li key={p.desde} style={{ flexGrow: Math.round(p.hasta - p.desde) }}>
            <button
              type="button"
              className="ola"
              data-parte={i}
              data-desde={p.desde}
              data-hasta={p.hasta}
              data-mundo={p.mundo}
              data-suyo={p.servicio === "medida" ? "otro" : p.servicio}
              data-pide={p.servicio ? haciaWhatsapp(con(t.askMessage, { n: nombre(p, i) })) : undefined}
            >
              <i aria-hidden="true" />
              <span>{nombre(p, i)}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="relato-caja">
        <div className="relato-marco">
          <video width={720} height={1280} playsInline preload="none" data-poster={recurso("media/servicios.webp")} src={recurso("media/servicios.mp4")}>
            {idioma !== "es" && <track kind="subtitles" src={recurso(`media/servicios-${idioma}.vtt`)} srcLang={idioma} label={idioma === "en" ? "English" : "Português"} default />}
          </video>
          <div className="relato-toque" aria-hidden="true" />
          <p className="relato-texto" aria-hidden="true" hidden />
          <svg className="relato-pausa" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="12" fill={NOCHE} />
            <path d="M9.4 7.300v9.400l7.400-4.700z" fill={BLANCO} stroke={BLANCO} strokeWidth="1.4" strokeLinejoin="round" />
          </svg>
          <div className="relato-fin" hidden>
            <Boton href="#cotizar" data-hace="cotizar" data-otro={nav.quote}>
              <span>{t.cta}</span> <Icono nombre="flecha" />
            </Boton>
            <Boton href={haciaWhatsapp(contact.greeting)} data-hace="escribir" className="boton-2" afuera={common.newTab}>
              <IconoWhatsapp /> {t.ask}
            </Boton>
            <button type="button" className="boton-2 ola" data-hace="siguiente">
              <span className="boton-dentro" />
            </button>
            <button type="button" className="plano" data-hace="otra">
              <Icono nombre="otra" /> {x.again}
            </button>
          </div>
          <div className="relato-falla" role="alert" hidden>
            <b>{x.failed}</b>
            <p>{x.failedText}</p>
            <button type="button" className="boton ola" data-hace="reintentar">
              <span className="boton-dentro">
                <Icono nombre="otra" /> {x.retry}
              </span>
            </button>
            <Boton href={haciaWhatsapp(contact.greeting)} className="boton-2" afuera={common.newTab}>
              <IconoWhatsapp /> {t.ask}
            </Boton>
          </div>
        </div>
        <div className="relato-botones">
          <button type="button" className="redondo" data-hace="cerrar" aria-label={common.close}>
            <Icono nombre="cerrar" />
          </button>
          <button type="button" className="redondo" data-hace="pausa" aria-label={x.pause} data-otro={x.play} data-de-nuevo={x.again}>
            <Icono nombre="pausa" />
            <Icono nombre="play" />
            <Icono nombre="otra" />
          </button>
          <button type="button" className="redondo" data-hace="sonido" aria-label={x.mute} data-otro={x.unmute}>
            <Icono nombre="sonido" />
          </button>
        </div>
      </div>
    </dialog>
  );
}
