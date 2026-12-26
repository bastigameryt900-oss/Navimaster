import { bot } from "./bot";
import { probar } from "./comun";
import { portada } from "./portada";
import { cine, proceso } from "./proceso";
import { proyectos } from "./proyectos";
import { servicios } from "./servicios";

/** La portada del sitio, sección por sección. */
probar(portada, servicios, proyectos, bot, proceso, cine);
