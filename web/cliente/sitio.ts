import { instalarPulsacion } from "@/lib/movimiento";
import { ajustes, seguidor } from "./ajustes";
import { avisos } from "./avisos";
import { cabecera, enlaces } from "./cabecera";
import { $, $$, alVer, mientrasSeVe, probar, raiz } from "./comun";
import { letras } from "./letras";
import { levantar } from "./telon";

/** Lo que tienen todas las páginas: cabecera, menú, modos de color, botones vivos, titulares y telón. */
probar(
  noExiste,
  ajustes,
  () => void instalarPulsacion(document),
  cabecera,
  enlaces,
  letras,
  () => alVer($$("[data-entra], [data-vista], [data-palabras], .panel-escena, .panel-lista, .precios, .capturas, .propio-muestras, .promesas"), (el) => el.classList.add("visto")),
  () => $$("main > section, main > .legal-cabeza, .pie").forEach((s) => mientrasSeVe(s, (ve) => s.classList.toggle("lejos-de-aqui", !ve), "20% 0px")),
  indice,
  levantar,
  avisos,
  seguidor,
);

/** La 404 es una sola para los tres idiomas: se ve la que corresponde a la dirección. */
function noExiste() {
  if (raiz.dataset.pagina !== "404") return;
  const l = /^\/(en|pt)(\/|$)/.exec(location.pathname)?.[1];
  if (!l) return;
  for (const d of $$("[data-lengua]")) d.hidden = d.dataset.lengua !== l;
  raiz.lang = $(`[data-lengua="${l}"]`)!.lang;
  document.title = `${$(`[data-lengua="${l}"] h1`)!.textContent} | Aurora Studios`;
}

/** En los documentos legales, el índice marca por dónde va la lectura. */
function indice() {
  const pasos = $$<HTMLAnchorElement>(".indice ol a");
  if (!pasos.length) return;
  const o = new IntersectionObserver(
    (xs) => {
      for (const x of xs) {
        if (!x.isIntersecting) continue;
        for (const a of pasos)
          if (a.hash === `#${x.target.id}`) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
      }
    },
    { rootMargin: "-18% 0px -70%" },
  );
  $$(".legal article section").forEach((s) => o.observe(s));
}
