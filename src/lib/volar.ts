/** El producto salta de la repisa a la canasta. */
export function volarACanasta(origen: HTMLElement | null) {
  navigator.vibrate?.(12);
  const destino = [...document.querySelectorAll<HTMLElement>("[data-canasta]")].find((x) => x.offsetParent !== null || x.getClientRects().length > 0);
  if (!destino) return;
  const golpe = () => destino.animate([{ transform: "scale(1)" }, { transform: "scale(1.28)" }, { transform: "scale(1)" }], { duration: 320, easing: "cubic-bezier(.34,1.56,.64,1)" });
  if (!origen || matchMedia("(prefers-reduced-motion: reduce)").matches) return void golpe();

  const a = origen.getBoundingClientRect();
  const b = destino.getBoundingClientRect();
  const copia = origen.cloneNode(true) as HTMLElement;
  copia.removeAttribute("id");
  Object.assign(copia.style, {
    position: "fixed", left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: "0", zIndex: "200", pointerEvents: "none", objectFit: "contain", viewTransitionName: "none", animation: "none", transition: "none",
  });
  document.body.append(copia);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const altura = Math.min(-60, dy * 0.25 - 90);
  const cuadros = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    const y = dy * t + altura * 4 * t * (1 - t) * 0.6;
    return { transform: `translate(${dx * t}px, ${y}px) rotate(${t * 38}deg) scale(${1 - t * 0.86})`, opacity: t > 0.9 ? 0.4 : 1 };
  });
  copia.animate(cuadros, { duration: 640, easing: "cubic-bezier(.45,.05,.55,.95)" }).finished.finally(() => {
    copia.remove();
    golpe();
  });
}
