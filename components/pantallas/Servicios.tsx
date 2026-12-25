"use client";

import { servicios } from "@/lib/catalogo";
import { useNavegacion } from "../Navegacion";
import { TarjetaServicio } from "../TarjetaServicio";
import { Boton } from "../ui/Boton";

export function Servicios() {
  const { ir } = useNavegacion();
  return (
    <div className="contenido pantalla">
      <h1 className="titulo-pantalla">Servicios y precios</h1>
      <p className="entradilla">Bots, sitios web y videos hechos a tu medida, con precios claros desde el primer mensaje. Todos en pesos chilenos (CLP).</p>
      <ul className="pila">
        {servicios.map((s, i) => (
          <li key={s.id} style={{ "--i": i } as React.CSSProperties}>
            <TarjetaServicio servicio={s} amplia prioridad={i < 2} />
          </li>
        ))}
      </ul>
      <div className="fila-botones">
        <Boton onClick={() => ir({ pantalla: "cotizar" })}>Armar mi cotización</Boton>
        <Boton aspecto="linea" onClick={() => ir({ pantalla: "inicio" }, { hasta: "proceso" })}>
          Cómo trabajamos
        </Boton>
      </div>
    </div>
  );
}
