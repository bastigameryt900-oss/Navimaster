import { pesos } from "@/lib/catalogo";
import { Listo } from "./Iconos";

/** La casilla de toda la app: un gajo que se llena y se marca. */
export const Casilla = () => (
  <span className="casilla gajo" aria-hidden="true">
    <Listo />
  </span>
);

/** Una opción con su precio. Al elegirla, el color entra de lado con el canto inclinado del gajo. */
export function FilaPrecio({
  nombre,
  precio,
  elegida,
  tipo,
  grupo,
  alCambiar,
}: {
  nombre: string;
  precio: number;
  elegida: boolean;
  /** "radio" si se elige una sola; "checkbox" si se pueden sumar o quitar. */
  tipo: "radio" | "checkbox";
  grupo: string;
  alCambiar: () => void;
}) {
  return (
    <label className="fila-precio gajo pulsa">
      <input type={tipo} name={grupo} className="sr-only" checked={elegida} onChange={alCambiar} />
      <Casilla />
      <span className="fila-precio-nombre">{nombre}</span>
      <span className="fila-precio-cifra">
        {pesos(precio)} <small>CLP</small>
      </span>
    </label>
  );
}
