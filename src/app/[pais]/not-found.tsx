import { Aviso } from "@/componentes/Aviso";
import { VolverAlPais } from "@/componentes/VolverAlPais";

export default function NoEncontrada() {
  return <Aviso titulo="No lo encontramos" acciones={<VolverAlPais />}>Ese producto ya no está en la lista o la dirección quedó mal escrita.</Aviso>;
}
