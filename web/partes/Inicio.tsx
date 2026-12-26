import type { Idioma } from "../datos";
import { Bot } from "./Bot";
import { App } from "./App";
import { Contacto } from "./Contacto";
import { Cotizar } from "./Cotizar";
import { Nosotros } from "./Nosotros";
import { Preguntas } from "./Preguntas";
import { Proceso } from "./Proceso";
import { Portada } from "./Portada";
import { Proyectos } from "./Proyectos";
import { Relato } from "./Relato";
import { Servicios } from "./Servicios";

export const Inicio = ({ idioma }: { idioma: Idioma }) => (
  <>
    <Portada idioma={idioma} />
    <Servicios idioma={idioma} />
    <Proyectos idioma={idioma} />
    <Bot idioma={idioma} />
    <Proceso idioma={idioma} />
    <Nosotros idioma={idioma} />
    <App idioma={idioma} />
    <Preguntas idioma={idioma} />
    <Cotizar idioma={idioma} />
    <Contacto idioma={idioma} />
    <Relato idioma={idioma} />
  </>
);
