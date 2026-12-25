import { pesos } from "@/lib/catalogo";

/** La casilla de toda la app: una ventanita por la que sale el sol cuando está marcada. */
export const Ventanita = () => (
  <span className="ventanita" aria-hidden="true">
    <i />
  </span>
);

/** Una opción con su precio. */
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
    <label className="fila-precio pulsa">
      <input type={tipo} name={grupo} className="sr-only" checked={elegida} onChange={alCambiar} />
      <Ventanita />
      <span className="fila-precio-nombre">{nombre}</span>
      <span className="fila-precio-cifra">
        {pesos(precio)} <small>CLP</small>
      </span>
    </label>
  );
}
