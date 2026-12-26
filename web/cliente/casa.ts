import { robot } from "./chat";
import { probar } from "./comun";
import { contacto } from "./contacto";
import { cotizar } from "./cotizar";
import { camino, cine, nosotros, preguntas } from "./estudio";
import { cintas, portada } from "./portada";
import { proyectos } from "./proyectos";
import { relato } from "./relato";
import { servicios } from "./servicios";
import { telefono } from "./telefono";

/** La portada del sitio, sección por sección. */
probar(portada, cintas, servicios, proyectos, robot, camino, cine, nosotros, telefono, preguntas, cotizar, contacto, relato);
