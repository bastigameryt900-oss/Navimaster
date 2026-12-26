import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LENGUAS, RUTAS, TEXTOS, type Idioma, type Pagina } from "./datos";
import { Documento } from "./partes/Documento";
import { Inicio } from "./partes/Inicio";
import { Legal } from "./partes/Legal";
import { NoExiste } from "./partes/NoExiste";

export { ESTUDIO, FECHAS, IDIOMAS, LENGUAS, RUTAS, TEXTOS, WEB } from "./datos";
export { logo } from "../lib/logo";
export { COLORES, NOCHE } from "../lib/paleta";

/**
 * Las páginas del sitio como HTML ya escrito. Las llama web/construir.mjs, que dice cómo:
 * para publicar en aurorastudios.shop o como vista previa, que se abre desde cualquier carpeta.
 */
export const AJUSTES = { vistaPrevia: false, piezas: {} as Record<string, string>, versiones: {} as Record<string, string> };

/** El nombre de la página en la vista previa: todas en la misma carpeta. */
const suelta = (pagina: Pagina, l: Idioma) => (pagina === "inicio" ? { es: "index", en: "en", pt: "pt" }[l] : RUTAS[pagina][l].replace(/^\/|\/$/g, "").replace("/", "-")) + ".html";
export const ruta = (pagina: Pagina, l: Idioma) => (AJUSTES.vistaPrevia ? `./${suelta(pagina, l)}` : RUTAS[pagina][l]);
/** Un archivo del sitio. Los videos y las imágenes llevan su versión: si cambian, nadie se queda con los de antes. */
export const recurso = (camino: string) => {
  const [archivo, parte] = camino.split("#");
  const v = AJUSTES.versiones[archivo];
  return `${AJUSTES.vistaPrevia ? "./" : "/"}${archivo}${v ? `?v=${v}` : ""}${parte ? `#${parte}` : ""}`;
};
/** El estilo y los guiones llevan una huella en el nombre: así el navegador los guarda para siempre. */
export const pieza = (nombre: string) => AJUSTES.piezas[nombre] ?? nombre;

export function paginas(ajustes: Partial<typeof AJUSTES>) {
  Object.assign(AJUSTES, ajustes);
  const html = (e: ReactElement) => `<!doctype html>${renderToStaticMarkup(e)}`;
  const salida: { archivo: string; html: string }[] = [];
  const poner = (pagina: Pagina, l: Idioma, e: ReactElement) => salida.push({ archivo: AJUSTES.vistaPrevia ? suelta(pagina, l) : `${RUTAS[pagina][l].slice(1)}index.html`, html: html(e) });
  for (const l of LENGUAS) {
    const t = TEXTOS[l];
    poner(
      "inicio",
      l,
      <Documento idioma={l} pagina="inicio" titulo={t.meta.title} descripcion={t.meta.description}>
        <Inicio idioma={l} />
      </Documento>,
    );
    for (const [pagina, clave] of [["terminos", "terms"], ["cookies", "cookies"], ["privacidad", "privacy"]] as const)
      poner(
        pagina,
        l,
        <Documento idioma={l} pagina={pagina} titulo={t.legal[clave].metaTitle} descripcion={t.legal[clave].metaDescription}>
          <Legal idioma={l} pagina={pagina} />
        </Documento>,
      );
    // La 404 de cada idioma la reparte el servidor (_redirects); en la vista previa no hay quien la muestre.
    if (!AJUSTES.vistaPrevia)
      salida.push({
        archivo: `${RUTAS.inicio[l].slice(1)}404.html`,
        html: html(
          <Documento idioma={l} pagina="404" titulo={`${t.notFound.title} | Aurora Studios`} descripcion={t.notFound.text}>
            <NoExiste idioma={l} />
          </Documento>,
        ),
      });
  }
  return salida;
}
