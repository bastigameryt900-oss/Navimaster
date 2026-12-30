export const CLAVE_TEMA = "pj:tema";

/** Corre antes de pintar la página para que no haya un destello con el tema equivocado. */
export const GUION_TEMA = `try{var t=localStorage.getItem("${CLAVE_TEMA}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

const oscuroAhora = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
};

/** Cambia el tema abriendo un círculo desde el botón. */
export function cambiarTema(desde: DOMRect) {
  const raiz = document.documentElement;
  const nuevo = oscuroAhora() ? "light" : "dark";
  const aplicar = () => {
    raiz.dataset.theme = nuevo;
    window.dispatchEvent(new Event("pj:tema"));
    try {
      localStorage.setItem(CLAVE_TEMA, nuevo);
    } catch {
      // Sin permiso para guardar: vale solo para esta visita.
    }
  };
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return aplicar();
  raiz.style.setProperty("--cx", `${desde.left + desde.width / 2}px`);
  raiz.style.setProperty("--cy", `${desde.top + desde.height / 2}px`);
  raiz.dataset.cambioTema = "";
  document.startViewTransition(aplicar).finished.finally(() => delete raiz.dataset.cambioTema);
}

/** Avisa cuando cambia el tema, venga del botón o del sistema. Lo usan las escenas 3D. */
export function suscribirTema(aviso: () => void) {
  const m = matchMedia("(prefers-color-scheme: dark)");
  window.addEventListener("pj:tema", aviso);
  m.addEventListener("change", aviso);
  return () => {
    window.removeEventListener("pj:tema", aviso);
    m.removeEventListener("change", aviso);
  };
}
export const temaOscuro = oscuroAhora;
