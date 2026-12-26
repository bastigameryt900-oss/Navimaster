import { seguirDia } from "./ajustes";
import { $, $$, quieto, recorrer, suave } from "./comun";

/** El final: al llegar abajo amanece sobre Valparaíso. De noche se prenden las ventanas. */
export function contacto() {
  const p = $("[data-paisaje]")!;
  const capas = $$<HTMLImageElement>("img[data-fuente]", p);
  let cerca = false;
  let dia = 1;
  /** Cada imagen se baja solo si se va a ver, y chica en las pantallas chicas. */
  const traer = () => {
    if (!cerca) return;
    const chica = p.clientWidth * Math.min(2, devicePixelRatio) < 1500 ? "-1200" : "";
    for (const i of capas) {
      if (i.src || (i.matches(".de-noche") && dia === 1) || (i.matches(".de-dia") && dia === 0)) continue;
      i.src = `${i.dataset.fuente}${i.className ? chica : ""}.webp`;
    }
  };
  new IntersectionObserver(
    ([x], o) => {
      if (!x.isIntersecting) return;
      o.disconnect();
      cerca = true;
      traer();
    },
    { rootMargin: "1600px" },
  ).observe(p);
  seguirDia((d) => {
    dia = d;
    traer();
  });
  recorrer(
    p,
    ({ top, alto, pantalla }) => [top - pantalla * 0.92, top + alto * 0.92 - pantalla],
    (x) => {
      p.style.setProperty("--p", quieto() ? "1" : suave(x).toFixed(3));
      p.classList.toggle("amanecio", x > 0.97);
    },
  );
}
