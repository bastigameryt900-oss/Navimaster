"use client";

import { Aviso } from "@/componentes/Aviso";
import { VolverAlPais } from "@/componentes/VolverAlPais";

export default function Falla({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <Aviso titulo="Algo se cayó de la repisa" acciones={<><button type="button" className="boton" onClick={() => retry()}>Intentar de nuevo</button><VolverAlPais /></>}>
      Esta página tuvo un problema. Tu lista sigue guardada en este dispositivo.
    </Aviso>
  );
}
