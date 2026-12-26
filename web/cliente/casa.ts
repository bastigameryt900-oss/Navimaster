import { app } from "./app";
import { bot } from "./bot";
import { probar } from "./comun";
import { contacto } from "./contacto";
import { cotizar } from "./cotizar";
import { nosotros } from "./nosotros";
import { portada } from "./portada";
import { preguntas } from "./preguntas";
import { cine, proceso } from "./proceso";
import { proyectos } from "./proyectos";
import { relato } from "./relato";
import { servicios } from "./servicios";

/** La portada del sitio, sección por sección. */
probar(portada, servicios, proyectos, bot, proceso, cine, nosotros, app, preguntas, cotizar, contacto, relato);
