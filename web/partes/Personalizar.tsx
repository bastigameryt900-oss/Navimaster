import { TEXTOS, type Idioma } from "../datos";
import { Icono, Logo } from "./piezas";

type Grupo = { nombre: "theme" | "palette" | "motion" | "text"; titulo: string; opciones: [string, string][]; nota?: [string, string] };

/** El cajón para cambiar colores, movimiento y letra. Se guarda en este navegador (cliente/ajustes.ts). */
export function Personalizar({ idioma }: { idioma: Idioma }) {
  const { prefs: t, theme, common } = TEXTOS[idioma];
  const grupos: Grupo[] = [
    { nombre: "theme", titulo: theme.label, opciones: [["light", theme.short.light], ["dark", theme.short.dark], ["daltonic", theme.short.daltonic]] },
    { nombre: "palette", titulo: t.palette.label, opciones: Object.entries(t.palette.names), nota: ["daltonico", t.palette.daltonicNote] },
    { nombre: "motion", titulo: t.motion.label, opciones: Object.entries(t.motion.names), nota: ["sistema", t.motion.systemNote] },
    { nombre: "text", titulo: t.text.label, opciones: Object.entries(t.text.names) },
  ];
  return (
    <dialog id="personalizar" className="cajon" aria-labelledby="personalizar-titulo">
      <form method="dialog">
        <header>
          <Logo />
          <h2 id="personalizar-titulo">{t.title}</h2>
          <button className="redondo" aria-label={common.close} data-cerrar-cajon="">
            <Icono nombre="cerrar" />
          </button>
        </header>
        <p>{t.lead}</p>
        {grupos.map((g) => (
          <fieldset key={g.nombre} data-grupo={g.nombre}>
            <legend>{g.titulo}</legend>
            <div className="opciones">
              {g.opciones.map(([valor, nombre]) => (
                <label key={valor} className="opcion pulsa">
                  <input type="radio" name={g.nombre} value={valor} />
                  <span className="opcion-muestra" data-muestra={`${g.nombre}-${valor}`} aria-hidden="true">
                    {g.nombre === "text" ? "Aa" : <i />}
                  </span>
                  <span>{nombre}</span>
                </label>
              ))}
            </div>
            {g.nota && (
              <p className="nota" data-nota={g.nota[0]} hidden>
                {g.nota[1]}
              </p>
            )}
          </fieldset>
        ))}
        <footer>
          <button type="button" className="plano" data-restablecer="">
            {t.reset}
          </button>
          <button className="boton ola" data-cerrar-cajon="">
            <span className="boton-dentro">{t.done}</span>
          </button>
        </footer>
      </form>
    </dialog>
  );
}
