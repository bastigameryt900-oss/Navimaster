import type { Color } from "../../lib/paleta";
import { con, pesos, SERVICIOS, TEXTOS, WHATSAPP, type Idioma } from "../datos";
import { saludo } from "./Documento";
import { Borde, Boton, IconoWhatsapp, tinte, Titulo, v } from "./piezas";

const SIGNO = "M44 84c0-31 24-50 56-50s56 19 56 48c0 25-16 36-32 47-14 10-20 18-20 35";
/** Un signo de pregunta de varias hojas, cada una con su corte más adentro: se ve hondo, como un nicho. */
const CAPAS: [Color | "blanco" | "noche", number][] = [["azul", 62], ["celeste", 48], ["verde", 35], ["amarillo", 23], ["naranja", 12], ["blanco", 4]];
const Signo = () => (
  <svg viewBox="0 0 200 270" className="signo" aria-hidden="true" data-vista="">
    <defs>
      <filter id="signo-sombra" filterUnits="userSpaceOnUse" x="-40" y="-40" width="290" height="360">
        <feDropShadow dx="2.4" dy="4" stdDeviation="2.4" floodColor="#0b1046" floodOpacity=".42" />
      </filter>
    </defs>
    {CAPAS.map(([c, w], i) => {
      const color = c === "blanco" ? "#fff" : tinte(c as Color);
      return (
        <g key={c} className="signo-capa" style={v({ "--i": i })}>
          <g filter="url(#signo-sombra)" fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
            <path d={SIGNO} />
            <path d="M104 222h.1" strokeWidth={w * 1.08} />
          </g>
        </g>
      );
    })}
  </svg>
);

/** Las preguntas son notas dobladas: al tocarlas se despliega la respuesta (cliente/preguntas.ts). */
export function Preguntas({ idioma }: { idioma: Idioma }) {
  const { faq: t, common } = TEXTOS[idioma];
  const valores = { whatsapp: WHATSAPP.visible, ...Object.fromEntries(SERVICIOS.filter((s) => s.precios.length).map((s) => [s.id, pesos(idioma, Math.min(...s.precios))])) };
  return (
    <section id="preguntas" className="preguntas" aria-labelledby="preguntas-title">
      <Borde de="naranja" corte="roto" />
      <div className="preguntas-dentro ancho">
        <header>
          <Titulo id="preguntas-title" texto={t.title} />
          <p className="entrada" data-entra="sube">
            {t.lead}
          </p>
          <Signo />
        </header>
        <div className="notas">
          {t.items.map((p, i) => (
            <details key={p.id} id={`faq-${p.id}`} className="pregunta" data-mundo={(["azul", "rojo", "amarillo", "verde", "naranja"] as const)[i % 5]} data-entra="lado" style={v({ "--i": i })}>
              <summary className="color">
                <span>{p.q}</span>
                <i aria-hidden="true" />
              </summary>
              <div>
                <div className="respuesta blanca">
                  {p.a.map((a) => (
                    <p key={a}>{con(a, valores)}</p>
                  ))}
                </div>
              </div>
            </details>
          ))}
          <div className="mas-preguntas">
            <b>{t.more}</b>
            <Boton href={saludo(idioma)} afuera={common.newTab}>
              <IconoWhatsapp /> {t.moreCta}
            </Boton>
            <a className="plano" href="#cotizar">
              {t.formCta}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
