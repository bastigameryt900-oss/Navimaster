import type { Idioma } from "../datos";
import { Contacto } from "./Contacto";
import { Cotizar } from "./Cotizar";
import { Portada } from "./Portada";
import { Proyectos, RobotEnVivo, Propio } from "./Proyectos";
import { ProximaApp, Nosotros, Preguntas, Proceso } from "./Estudio";
import { Relato } from "./Relato";
import { Servicios } from "./Servicios";

export const Inicio = ({ idioma }: { idioma: Idioma }) => (
  <>
    <Portada idioma={idioma} />
    <Servicios idioma={idioma} />
    <Proyectos idioma={idioma} />
    <RobotEnVivo idioma={idioma} />
    <Propio idioma={idioma} />
    <Proceso idioma={idioma} />
    <Nosotros idioma={idioma} />
    <ProximaApp idioma={idioma} />
    <Preguntas idioma={idioma} />
    <Cotizar idioma={idioma} />
    <Contacto idioma={idioma} />
    <Relato idioma={idioma} />
  </>
);
