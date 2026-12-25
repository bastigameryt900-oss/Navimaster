import { Fragment, type CSSProperties } from "react";

/**
 * Un titular partido en letras, para que se levanten una a una como el público en la grada
 * (animaciones.css). El título que lo contiene lleva el texto entero en `aria-label`.
 */
export function Letras({ texto }: { texto: string }) {
  let n = 0;
  return texto.split(" ").map((palabra, i) => (
    <Fragment key={i}>
      <span aria-hidden="true">
        {[...palabra].map((letra) => (
          <i key={n} style={{ "--i": n++ } as CSSProperties}>
            {letra}
          </i>
        ))}
      </span>{" "}
    </Fragment>
  ));
}
