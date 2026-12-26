import { $, $$, espera, guardado, quieto, raiz } from "./comun";

/** Avisos chicos y de a uno: si conviene, otro idioma; después, qué se guarda en el navegador. No tapan ni bloquean nada. */
export function avisos() {
  const cola: { el: HTMLElement; clave: string }[] = [];
  const suyo = navigator.languages?.map((l) => l.slice(0, 2)).find((l) => /^(es|en|pt)$/.test(l));
  const otro = $(`[data-aviso="idioma"][data-para="${suyo}"]`);
  if (otro && suyo !== raiz.dataset.idioma && !guardado.leer("aurora-lang") && !guardado.leer("aurora-lang-suggest-dismissed")) cola.push({ el: otro, clave: "aurora-lang-suggest-dismissed" });
  const cookies = $('[data-aviso="cookies"]');
  if (cookies && !guardado.leer("aurora-cookies-ok")) cola.push({ el: cookies, clave: "aurora-cookies-ok" });

  const mostrar = async (ms: number) => {
    const a = cola.shift();
    if (!a) return;
    await espera(ms);
    a.el.hidden = false;
    for (const b of $$("[data-cerrar]", a.el))
      b.addEventListener("click", async () => {
        guardado.poner(a.clave, "1");
        if (!quieto()) {
          a.el.classList.add("cierra");
          await espera(240);
        }
        a.el.hidden = true;
        void mostrar(900);
      });
  };
  void mostrar(4200);
}
