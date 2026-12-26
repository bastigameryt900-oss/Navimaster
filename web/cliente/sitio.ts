import { ajustes } from "./ajustes";
import { avisos } from "./avisos";
import { cabecera, enlaces } from "./cabecera";
import { $$, alVer, mientrasSeVe, probar } from "./comun";
import { letras } from "./letras";
import { levantar } from "./paso";

/** Lo que tienen todas las páginas: cabecera, menú, modos de color, titulares y la hoja que pasa entre una y otra. */
probar(
  ajustes,
  cabecera,
  enlaces,
  letras,
  () => alVer($$("[data-entra], [data-vista]"), (el) => el.classList.add("visto")),
  () => $$("main > section, main > .legal-cabeza, .pie").forEach((s) => mientrasSeVe(s, (ve) => s.classList.toggle("lejos-de-aqui", !ve), "20% 0px")),
  indice,
  levantar,
  avisos,
);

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
