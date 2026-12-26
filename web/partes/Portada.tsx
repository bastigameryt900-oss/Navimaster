import { SIMBOLOS } from "../../scripts/logos/simbolos.mjs";
import { con, pesos, PROYECTOS, SERVICIOS, TEXTOS, type Idioma } from "../datos";
import { saludo } from "./Documento";
import { Boton, Estrella, Icono, IconoWhatsapp, Imagen, tinte, Titulo, v } from "./piezas";

export const plural = (n: number, t: { uno: string; varios: string }) => (n === 1 ? t.uno : con(t.varios, { n }));

/** Los servicios que giran alrededor del anillo, con su enlace: los mueve cliente/portada.ts. */
export const juguetes = (idioma: Idioma) => {
  const t = TEXTOS[idioma];
  return [
    ...SERVICIOS.map((s) => ({ cual: s.id as string, hacia: `#svc-${s.id}`, mundo: s.mundo, nombre: t.services.items[s.id].name, precio: `${t.common.from} ${pesos(idioma, Math.min(...s.precios))}`, foto: { bots: [560, 395], web: [560, 420], reels: [304, 523], video: [560, 459] }[s.id] })),
    { cual: "medida", hacia: "#svc-custom", mundo: "naranja" as const, nombre: t.services.custom.name, precio: t.services.custom.price, foto: [549, 507] },
  ];
};

export function Portada({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma];
  const estrellas = PROYECTOS.filter((p) => p.estrellas === 5).length;
  return (
    <section id="inicio" className="portada" aria-labelledby="hero-title">
      <div className="portada-escena" data-escena="anillo">
        <span className="portada-fija" aria-hidden="true">
          <Imagen nombre="media/anillo-dia.webp" ancho={1200} alto={1200} pronto className="de-dia" />
          <Imagen nombre="media/anillo-noche.webp" ancho={1200} alto={1200} className="de-noche" />
        </span>
        <canvas aria-hidden="true" />
        <button type="button" className="portada-asa" data-quieto="" aria-label={t.extra.ring.label} />
        <span className="portada-pista" aria-hidden="true">
          <svg viewBox="0 0 64 24">
            <path d="M4 7c10 12 46 12 56 0M52 5l8 2-3 8" />
          </svg>
          {t.extra.ring.hint}
        </span>
        <ul className="juguetes" aria-label={t.hero.quickLabel}>
          {juguetes(idioma).map((j) => (
            <li key={j.cual}>
              <a href={j.hacia} data-cual={j.cual} data-mundo={j.mundo}>
                <span className="juguete-rotulo color">
                  <b>{j.nombre}</b> <small>{j.precio}</small>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="portada-texto">
        <Titulo como="h1" id="hero-title" texto={t.hero.title} cinta="rojo" className="portada-titulo" />
        <p className="entrada" data-entra="sube">
          {t.hero.lead}
        </p>
        <p className="acciones" data-entra="sube">
          <Boton href="#cotizar">
            {t.hero.ctaPrimary} <Icono nombre="flecha" />
          </Boton>
          <Boton href={saludo(idioma)} className="boton-2" afuera={t.common.newTab}>
            <IconoWhatsapp /> {t.hero.ctaWhatsapp}
          </Boton>
        </p>
        <div className="prueba" data-entra="sube">
          <p className="prueba-estrellas">
            {[0, 1, 2, 3, 4].map((i) => (
              <Estrella key={i} i={i} />
            ))}
            <span>{plural(estrellas, t.proof.reviews)}</span>
          </p>
          <p>
            {t.proof.label}{" "}
            {PROYECTOS.map((p, i) => (
              <span key={p.id}>
                {i > 0 && " · "}
                <a href={`#proj-${p.id}`} data-mundo={p.mundo}>
                  {p.nombre}
                </a>
              </span>
            ))}
          </p>
        </div>
      </div>
      <a className="portada-baja" href="#servicios" data-directo="" aria-label={t.hero.ctaSecondary}>
        <span aria-hidden="true">{t.extra.scroll}</span>
        <Icono nombre="abajo" />
      </a>
      <Cintas idioma={idioma} />
    </section>
  );
}

const pinta = (c: string) => (c === "tinta" ? "currentColor" : tinte(c as "rojo"));
/** Dos cintas que se cruzan: corren solas, más rápido si se baja rápido, y entre las palabras van los símbolos de la marca. */
function Cintas({ idioma }: { idioma: Idioma }) {
  const palabras = TEXTOS[idioma].extra.ribbon;
  const simbolos = Object.entries(SIMBOLOS).filter(([n]) => n !== "cortina").map(([, s]) => s);
  const fila = (corre: number) => (
    <span>
      {palabras.map((_, i) => (
        <span key={i} className="cinta-palabra">
          {palabras[(i + corre) % palabras.length]}
          <svg viewBox="0 0 100 100" dangerouslySetInnerHTML={{ __html: simbolos[(i + corre) % simbolos.length](pinta) }} />
        </span>
      ))}
    </span>
  );
  return (
    <div className="cintas" aria-hidden="true">
      {(["amarillo", "azul"] as const).map((m, i) => (
        <div key={m} className="cinta color" data-mundo={m} style={v({ "--sentido": i ? -1 : 1 })}>
          <div className="cinta-corre">
            {fila(i * 2)}
            {fila(i * 2)}
            {fila(i * 2)}
          </div>
        </div>
      ))}
    </div>
  );
}
