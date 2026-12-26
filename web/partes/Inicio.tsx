import type { Idioma } from "../datos";
import { Bot } from "./Bot";
import { Proceso } from "./Proceso";
import { Portada } from "./Portada";
import { Proyectos } from "./Proyectos";
import { Servicios } from "./Servicios";

export const Inicio = ({ idioma }: { idioma: Idioma }) => (
  <>
    <Portada idioma={idioma} />
    <Servicios idioma={idioma} />
    <Proyectos idioma={idioma} />
    <Bot idioma={idioma} />
    <Proceso idioma={idioma} />
  </>
);
