"use client";

import { servicios } from "@/lib/catalogo";
import { abrirVideo } from "@/lib/video";
import { useNavegacion } from "../Navegacion";
import { TarjetaServicio } from "../TarjetaServicio";
import { Boton, type Aspecto } from "../ui/Boton";
import { Cabeza } from "../ui/Bloque";
import { Reproducir } from "../ui/Iconos";

/** Abre el video con voz que cuenta el proceso completo. */
const ComoTrabajamos = ({ aspecto }: { aspecto?: Aspecto }) => (
  <Boton aspecto={aspecto} antes={<Reproducir />} onClick={() => abrirVideo("proceso")}>
    Cómo trabajamos
  </Boton>
);

export function Servicios() {
  const { ir } = useNavegacion();
  return (
    <>
      <Cabeza mundo="rojo" titulo="Servicios y precios" desde={2}>
        <p>Bots, sitios web, aplicaciones y videos hechos a tu medida, con precios claros desde el primer mensaje. Todos en pesos chilenos (CLP).</p>
        <div className="fila-botones">
          <Boton antes={<Reproducir />} onClick={() => abrirVideo("servicios")}>
            Ver todo explicado
          </Boton>
          <ComoTrabajamos aspecto="suave" />
        </div>
      </Cabeza>
      <div className="contenido">
        <ul className="pila">
          {servicios.map((s, i) => (
            <li key={s.id} style={{ "--i": i } as React.CSSProperties}>
              <TarjetaServicio servicio={s} amplia prioridad={i < 2} />
            </li>
          ))}
        </ul>
        <div className="fila-botones">
          <Boton className="reluce" onClick={() => ir({ pantalla: "cotizar" })}>
            Armar mi cotización
          </Boton>
        </div>
      </div>
    </>
  );
}
