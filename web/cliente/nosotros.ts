import { $, quieto, recorrer, suave } from "./comun";

/** La guirnalda se estira a medida que se baja. */
export function nosotros() {
  const g = $(".guirnalda");
  recorrer(
    g,
    ({ top, alto, pantalla }) => [top - pantalla * 0.98, top + alto - pantalla * 0.72],
    (p) => g!.style.setProperty("--abre", quieto() ? "1" : (0.1 + suave(p) * 0.9).toFixed(3)),
  );
}
