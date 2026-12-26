import { gajosQuietos, type Encaje } from "@/lib/escena/anillo";
import { $, $$, conRaton, entre, mezcla, quieto, raiz, recorrer, suave } from "./comun";
import { encender, gajosEn, montar, muelle, pedir, perseguir, vivas, type Ola } from "./gl/escenario";

/** «Próximamente, nuestra app»: la sección se queda quieta, el teléfono sale del anillo al bajar y pasa sus cuatro pantallas. */
export function telefono() {
  const seccion = $("#app");
  const caja = $('[data-escena="telefono"]');
  if (!seccion || !caja) return;
  seccion.dataset.larga = "";
  const puntos = $$(".app-puntos li", seccion);
  const gajos = gajosQuietos();
  const s = { p: 0, olas: [] as Ola[], pagina: 0 };
  const m = { x: 0, y: 0 };
  const sigue = { p: perseguir(0, 70, 15), pagina: perseguir(0, 90, 15), x: perseguir(0, 50, 11), y: perseguir(0, 50, 11) };
  let encaje: Encaje = { x: 0, y: 0, ancho: 1 };
  let talla = 0.42;
  new ResizeObserver(() => {
    const [w, h] = [caja.clientWidth, caja.clientHeight];
    const ancha = w >= 900;
    // En el computador el teléfono va a la derecha; en el celular, debajo del texto.
    const ancho = ancha ? Math.min(w * 0.4, h * 0.62) : Math.min(w * 0.86, h * 0.72);
    encaje = { x: ancha ? w * 0.72 : w / 2, y: h * (ancha ? 0.75 : 0.8), ancho };
    talla = ancha ? 0.47 : 0.42;
    pedir();
  }).observe(caja);

  recorrer(
    seccion,
    ({ top, alto, pantalla }) => [top - pantalla * 0.35, top + alto - pantalla],
    (p) => {
      s.p = p;
      const pagina = entre((p - 0.36) / 0.56) * 3;
      // Se queda un rato en cada pantalla y pasa rápido a la siguiente.
      const k = Math.floor(pagina);
      const nueva = Math.min(3, k + suave(entre((pagina - k - 0.55) / 0.45)));
      if (Math.floor(nueva + 0.5) !== Math.floor(s.pagina + 0.5) && !quieto()) s.olas.push([0, performance.now(), 0.7]);
      s.pagina = nueva;
      puntos.forEach((l, i) => l.classList.toggle("dentro", p > 0.2 + i * 0.17));
      pedir();
    },
  );
  montar(
    caja,
    {
      cuadro(t, dt, ahora) {
        const sin = quieto();
        const seg = ahora / 1000;
        const p = sin ? 1 : sigue.p(s.p, dt);
        const sale = suave(entre(p / 0.27));
        s.olas = vivas(s.olas, ahora);
        gajosEn(gajos, seg * (sin ? 0 : 0.1) + p * 2.2, s.olas, ahora, (i) => muelle(t - 0.05 - i * 0.02, 12, 0.56));
        const [x, y] = [sigue.x(m.x, dt), sigue.y(m.y, dt)];
        const pagina = sin ? 0 : sigue.pagina(s.pagina, dt);
        return {
          momento: { giro: seg * (sin ? 0 : 0.1) + p * 2.2, gajos, a: 0, bola: -50, altura: mezcla(0.95, 0.36, sale), lado: x * 0.07 },
          encaje,
          poses: [
            {
              cual: "telefono",
              sitio: [0, mezcla(-2.4, 1.36, sale) + (sin ? 0 : Math.sin(seg * 1.4) * 0.04), 0],
              giro: [-0.02 + y * 0.12, mezcla(-2.6, 0.3, sale) - p * 0.52 + x * 0.32, mezcla(0.3, 0.035, sale)],
              escala: talla * mezcla(0.6, 1, sale),
              pagina: entre(pagina, 0, 3),
            },
          ],
          tranquilo: Math.abs(p - s.p) < 0.002 && !s.olas.length && Math.abs(m.x - x) < 0.01,
        };
      },
    },
    "400px",
  );
  // La textura con las pantallas pesa: se baja cuando falta poco.
  const o = new IntersectionObserver(
    ([x]) => {
      if (!x.isIntersecting) return;
      o.disconnect();
      encender(`${raiz.dataset.base}img/pantallas.webp`);
    },
    { rootMargin: "1400px" },
  );
  o.observe(caja);
  if (conRaton.matches)
    seccion.addEventListener("pointermove", (e) => {
      m.x = entre((e.clientX / innerWidth) * 2 - 1, -1, 1);
      m.y = entre((e.clientY / innerHeight) * 2 - 1, -1, 1);
    });
}
