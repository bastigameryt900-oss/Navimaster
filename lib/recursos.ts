import { RUTAS_EN_ANCLA } from "./rutas";

/** Dirección de un archivo de /public. La vista previa vive en una subcarpeta y necesita rutas relativas. */
export const recurso = (ruta: string) => (RUTAS_EN_ANCLA ? `.${ruta}` : ruta);
