import type { ReactNode } from "react";
import { con, PROYECTOS, TEXTOS, type Idioma, type Proyecto } from "../datos";
import { Borde, Boton, Estrella, Icono, Imagen, tinte, Titulo, v } from "./piezas";
import { plural } from "./Portada";

const n = (x: number) => Math.round(x * 10) / 10;

// ---------- El dojo ----------
/** El alero: baja al medio y se levanta en las puntas. */
const alero = (u: number) => 196 + 34 * (1 - Math.abs(2 * u - 1) ** 3);
const PUNTAS = Array.from({ length: 21 }, (_, i) => i / 20);
const borde = (baja: number) => PUNTAS.map((u) => `${n(-30 + 1060 * u)} ${n(alero(u) + baja)}`);
const TECHO = `M232 58L768 58C832 130 930 184 1040 190L${borde(0).reverse().join("L")}L-40 190C70 184 168 130 232 58Z`;
const VIGA_ALERO = `M${borde(-2).join("L")}L${borde(16).reverse().join("L")}Z`;
const Farol = ({ x, color }: { x: number; color: "amarillo" | "rojo" }) => (
  <svg className="farol" viewBox="0 0 80 150" style={v({ "--x": `${x}cqw` })}>
    <path d="M40 0V22M40 104V124" stroke="var(--noche)" strokeWidth="3" />
    <rect x="22" y="20" width="36" height="9" fill="var(--noche)" />
    <path d="M22 29H58C82 44 82 82 58 97H22C-2 82-2 44 22 29Z" fill={tinte(color)} />
    <path d="M10 43Q40 51 70 43M4 63Q40 71 76 63M10 83Q40 91 70 83" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3" />
    <rect x="22" y="97" width="36" height="9" fill="var(--noche)" />
    <path d="M33 124h14l3 24H30z" fill="var(--rojo)" />
  </svg>
);
const Dojo = ({ children, celular }: { children: ReactNode; celular: ReactNode }) => (
  <div className="maqueta dojo" data-maqueta="puertas">
    <svg className="capa" viewBox="0 0 1000 800" aria-hidden="true">
      <g fill="var(--verde-hondo)">
        <path d="M-60 800V560q70-60 150 0v240zM930 800V590q60-70 140-10v220z" />
      </g>
      <path d="M70 200H930V700H70Z" fill="#fff" />
      <path d="M-24 748h1048v52H-24z" fill="var(--naranja)" />
      <path d="M8 716h984v40H8z" fill="var(--naranja-claro)" />
      <path d="M40 684h920v38H40z" fill="var(--naranja)" />
      <path d="M58 200h30v488H58zM912 200h30v488h-30zM140 200h32v488h-32zM828 200h32v488h-32zM58 660h884v30H58z" fill="var(--azul-hondo)" />
      <path d="M88 420h52M860 420h52M88 540h52M860 540h52" stroke="var(--azul-hondo)" strokeWidth="9" />
    </svg>
    <div className="ventana">{children}</div>
    {[0, 1, 2, 3].map((i) => (
      <span key={i} className="shoji" aria-hidden="true" style={v({ "--i": i, "--va": [-1, -2, 2, 1][i] })} />
    ))}
    <svg className="capa techo" viewBox="0 0 1000 800" aria-hidden="true">
      <path d="M58 214h884v40H58z" fill="var(--azul-hondo)" />
      <path d={VIGA_ALERO} fill="var(--rojo-hondo)" />
      <path d={TECHO} fill="var(--rojo)" />
      <path d={PUNTAS.slice(1, -1).map((u) => `M${n(236 + 528 * u)} 62Q${n(236 + 528 * u + (u - 0.5) * 190)} 150 ${n(-24 + 1048 * u)} ${n(alero(u) - 3)}`).join("")} fill="none" stroke="var(--rojo-hondo)" strokeWidth="6" strokeLinecap="round" />
      <path d="M206 34H794l-14 34H220z" fill="var(--amarillo-claro)" />
      <circle cx="204" cy="42" r="22" fill="var(--rojo-hondo)" />
      <circle cx="796" cy="42" r="22" fill="var(--rojo-hondo)" />
    </svg>
    <Farol x={5.4} color="amarillo" />
    <Farol x={86.6} color="amarillo" />
    {celular}
  </div>
);

// ---------- El food truck ----------
const Rueda = ({ x }: { x: number }) => (
  <svg className="rueda" viewBox="0 0 160 160" style={v({ "--x": `${x}cqw` })}>
    <circle cx="80" cy="80" r="78" fill="var(--noche)" />
    <circle cx="80" cy="80" r="50" fill="#fff" />
    <g fill="var(--celeste)">
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <path key={a} d="M80 80 62 38a45 45 0 0 1 36 0z" transform={`rotate(${a} 80 80)`} />
      ))}
    </g>
    <circle cx="80" cy="80" r="17" fill="var(--rojo)" />
  </svg>
);
/** Una fila de ondas a rayas: el toldo. */
const FRANJAS = 14;
const Carro = ({ children, celular }: { children: ReactNode; celular: ReactNode }) => (
  <div className="maqueta carro" data-maqueta="cortina">
    <span className="calle" aria-hidden="true" />
    <div className="carro-entero">
      <svg className="capa" viewBox="0 0 1200 760" aria-hidden="true">
        {/* El sándwich del techo. */}
        <g transform="translate(860 0)">
          <path d="M0 62C0 22 40 6 98 6s98 16 98 56z" fill="var(--naranja-claro)" />
          <path d="M-8 60q14 18 28 0t28 0 28 0 28 0 28 0 28 0 28 0 24 0v14H-8z" fill="var(--verde)" />
          <path d="M-2 72h200l-30 16-22-10-30 14-34-14-34 12-26-12z" fill="var(--amarillo)" />
          <rect x="0" y="82" width="196" height="16" rx="8" fill="var(--rojo-hondo)" />
          <path d="M4 98h188v12c0 10-10 16-22 16H26c-12 0-22-6-22-16z" fill="var(--naranja-claro)" />
          <path d="M40 30l10-5M76 20l10 1M112 22l10 3M148 32l8 6M96 40l10 0" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        </g>
        <path d="M868 250h176c36 0 54 18 64 48l36 132c12 34 22 44 22 76v144H868z" fill="var(--rojo)" />
        <path d="M906 286h124c22 0 32 10 38 28l30 112H906z" fill="var(--celeste-claro)" />
        <path d="M930 400l52-88M966 414l40-68" stroke="#fff" strokeWidth="13" strokeLinecap="round" />
        <path d="M890 262v372M1118 440v194" stroke="var(--rojo-hondo)" strokeWidth="5" />
        <rect x="910" y="470" width="58" height="13" rx="6" fill="#fff" />
        <circle cx="1140" cy="530" r="25" fill="var(--amarillo)" />
        <rect x="1084" y="612" width="108" height="34" rx="8" fill="#fff" />
        <path d="M74 112H842c20 0 32 12 32 32v506H42V144c0-20 12-32 32-32z" fill="var(--naranja)" />
        <path d="M42 598h832v52H42z" fill="var(--rojo)" />
        <path d="M42 584h832v16H42z" fill="#fff" />
        <path d="M136 650a94 94 0 0 1 188 0zM916 650a94 94 0 0 1 188 0z" fill="var(--rojo-hondo)" />
      </svg>
      <div className="ventana">
        {children}
        <span className="cortina" aria-hidden="true" />
      </div>
      <svg className="capa toldo" viewBox="0 0 1200 760" aria-hidden="true">
        <g transform="translate(104 128)">
          {Array.from({ length: FRANJAS }, (_, i) => (
            <path key={i} d={`M${i * 50} 0h50v64a25 22 0 0 1-50 0z`} fill={i % 2 ? "#fff" : "var(--rojo)"} />
          ))}
        </g>
      </svg>
      <svg className="capa" viewBox="0 0 1200 760" aria-hidden="true">
        <path d="M100 582h708v20H100z" fill="var(--amarillo)" />
        <g transform="translate(716 498)">
          <path d="M6 84V34q0-12 10-14V0h10v20q10 2 10 14v50zM50 84V34q0-12 10-14V0h10v20q10 2 10 14v50z" fill="var(--rojo)" />
          <path d="M50 84V34q0-12 10-14V0h10v20q10 2 10 14v50z" fill="var(--amarillo)" />
          <path d="M6 44h30v18H6zM50 44h30v18H50z" fill="#fff" />
        </g>
      </svg>
      <Rueda x={12.7} />
      <Rueda x={77.7} />
      {celular}
    </div>
    {[0, 1, 2].map((i) => (
      <i key={i} className="vapor" aria-hidden="true" style={v({ "--i": i })} />
    ))}
  </div>
);

function Pantallas({ p, idioma }: { p: Proyecto; idioma: Idioma }) {
  const suyo = TEXTOS[idioma].projects.items[p.id];
  const Lugar = p.id === "kenpo" ? Dojo : Carro;
  const celular = (
    <div className="celular">
      <Imagen nombre={p.movil.src.slice(1)} ancho={p.movil.ancho} alto={p.movil.alto} alt={suyo.mobileAlt} />
    </div>
  );
  return (
    <Lugar celular={celular}>
      <Imagen nombre={p.ancha.src.slice(1)} ancho={p.ancha.ancho} alto={p.ancha.alto} alt={suyo.coverAlt} />
    </Lugar>
  );
}

export function Proyectos({ idioma }: { idioma: Idioma }) {
  const { projects: t, reviews, proof, common, extra } = TEXTOS[idioma];
  return (
    <section id="proyectos" className="proyectos hoja" data-mundo="amarillo" aria-labelledby="proyectos-title">
      <Borde de="verde" corte="punta" />
      <header className="cabeza-seccion ancho">
        <Titulo id="proyectos-title" texto={t.title} />
        <p className="entrada" data-entra="sube">
          {t.lead}
        </p>
        <p className="prueba">
          <span className="cinco" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <Estrella key={i} i={i} />
            ))}
          </span>
          {plural(PROYECTOS.length, proof.reviews)}
        </p>
      </header>
      {PROYECTOS.map((p) => {
        const suyo = t.items[p.id];
        const detalles = Object.values(suyo.details) as string[];
        return (
          <article key={p.id} id={`proj-${p.id}`} className={`proyecto proyecto-${p.id}`} data-mundo={p.mundo} aria-labelledby={`proj-${p.id}-nombre`}>
            <Pantallas p={p} idioma={idioma} />
            <div className="proyecto-texto">
              <p className="proyecto-tipo">
                {suyo.category}. {t.client}: {p.cliente}
              </p>
              <h3 id={`proj-${p.id}-nombre`} className="titulo titulo-2" data-letras="">
                {p.nombre}
              </h3>
              <p>{suyo.description}</p>
              <p className="acciones">
                <Boton href={p.url} afuera={common.newTab}>
                  {t.visit} <Icono nombre="afuera" />
                </Boton>
                <Boton href="#cotizar" className="boton-2" data-servicio="web">
                  {t.similar}
                </Boton>
              </p>
              <figure className="resena blanca" data-entra="cae">
                <span className="cinco" role="img" aria-label={con(reviews.stars, { n: p.estrellas })}>
                  {Array.from({ length: p.estrellas }, (_, i) => (
                    <Estrella key={i} i={i} />
                  ))}
                </span>
                <blockquote>{reviews.items[p.resena]}</blockquote>
                {reviews.translatedNote && <small>{reviews.translatedNote}</small>}
                <figcaption>{p.autor}</figcaption>
              </figure>
            </div>
            {/* Las otras pantallas cuelgan de un cordel: al tocarlas se ven dentro del dojo o del carro. */}
            <ul className="cordel" aria-label={con(extra.screens, { n: p.nombre })}>
              {p.detalles.map((d, i) => (
                <li key={d.src} style={v({ "--i": i })}>
                  <a className="blanca" href={(d as unknown as { url: string }).url} target="_blank" rel="noopener noreferrer" data-captura="">
                    <Imagen nombre={d.src.slice(1)} ancho={d.ancho} alto={d.alto} />
                    <span>{detalles[i]}</span>
                  </a>
                </li>
              ))}
            </ul>
          </article>
        );
      })}
      <Propio idioma={idioma} />
    </section>
  );
}

/** «Este sitio también lo hicimos nosotros»: un muestrario de cartulinas para cambiarle el color ahí mismo. */
function Propio({ idioma }: { idioma: Idioma }) {
  const { projects, prefs } = TEXTOS[idioma];
  const colores = Object.entries(prefs.palette.names);
  return (
    <div className="propio ancho">
      <div className="muestrario" role="group" aria-label={prefs.palette.label} data-vista="">
        {colores.map(([valor, nombre], i) => (
          <button key={valor} type="button" className="muestra blanca" data-pone={`palette:${valor}`} data-muestra={`palette-${valor}`} aria-label={`${prefs.palette.label}: ${nombre}`} style={v({ "--i": i })}>
            <span aria-hidden="true">{nombre}</span>
            <i aria-hidden="true" />
          </button>
        ))}
        <span className="remache" aria-hidden="true" />
      </div>
      <div className="propio-texto">
        <p>{projects.own.text}</p>
        <button type="button" className="boton-2" data-abre="personalizar">
          <span className="boton-dentro">
            <Icono nombre="ajustes" /> {projects.own.cta}
          </span>
        </button>
      </div>
    </div>
  );
}
