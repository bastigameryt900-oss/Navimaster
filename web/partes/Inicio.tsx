import type { Idioma } from "../datos";
import { Portada } from "./Portada";
import { Servicios } from "./Servicios";

export const Inicio = ({ idioma }: { idioma: Idioma }) => (
  <>
    <Portada idioma={idioma} />
    <Servicios idioma={idioma} />
  </>
);
