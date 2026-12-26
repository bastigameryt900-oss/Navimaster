import { $, $$, quieto } from "./comun";
import { papelitos } from "./papelitos";

/**
 * El formulario de cotización. No envía ni guarda nada: arma el mensaje y abre WhatsApp.
 * Cada dato completo hace avanzar el avión una escala, y el mensaje se va escribiendo en la postal.
 */
type Campo = "name" | "email" | "whatsapp" | "service" | "budget" | "language" | "description" | "privacy";
const ORDEN: Exclude<Campo, "language">[] = ["name", "email", "whatsapp", "service", "budget", "description", "privacy"];
const NUMERO = "56920999516";
type Textos = { errores: Record<string, string>; resumen: { uno: string; varios: string }; mensaje: Record<string, string>; campos: Record<string, string>; listo: string };

/** Deja el WhatsApp con su código de país, o nada si no parece un número. */
export function telefono(crudo: string) {
  const n = crudo.replace(/[^\d+]/g, "");
  const d = n.replace(/\D/g, "");
  if (/^9\d{8}$/.test(d)) return `+56${d}`;
  if (/^569\d{8}$/.test(d)) return `+${d}`;
  return n.startsWith("+") && d.length >= 8 && d.length <= 15 ? `+${d}` : "";
}

export function cotizar() {
  const seccion = $("#cotizar")!;
  const f = $<HTMLFormElement>("[data-cotizar]", seccion)!;
  const t = JSON.parse($("[data-textos]", seccion)!.textContent!) as Textos;
  const enviado = $(".enviado", seccion)!;
  const errores = $(".errores", f)!;
  const [vuelo, cuenta] = [$(".avance-anillo", seccion)!, $("[data-avance]", seccion)!];
  const escalas = $$(".avance-anillo [data-gajo]", seccion);
  const previa = $("[data-previa]", seccion)!;
  let intentado = false;
  let sucio = false;
  let listos = 0;

  const caja = (c: Campo) => $(`[data-campo="${c}"]`, f)!;
  const marcado = (n: string) => $<HTMLInputElement>(`[name="${n}"]:checked`, f);
  const valor = (c: Campo) => (c === "service" || c === "budget" || c === "language" ? (marcado(c)?.value ?? "") : c === "privacy" ? (f.elements.namedItem("privacy") as HTMLInputElement).checked ? "1" : "" : (f.elements.namedItem(c) as HTMLInputElement).value.trim());
  const nombre = (c: "service" | "budget" | "language") => marcado(c)?.dataset.nombre ?? "";
  const falla = (c: Campo): string => {
    const v = valor(c);
    switch (c) {
      case "name":
        return v.length >= 2 ? "" : t.errores.nameRequired;
      case "email":
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : t.errores.emailInvalid;
      case "whatsapp":
        return telefono(v) ? "" : t.errores.whatsappInvalid;
      case "service":
        return v ? "" : t.errores.serviceRequired;
      case "budget":
        return v ? "" : t.errores.budgetRequired;
      case "description":
        return v.length < 20 ? t.errores.descriptionShort.replace("{n}", String(v.length)) : v.length > 1200 ? t.errores.descriptionLong : "";
      case "privacy":
        return v ? "" : t.errores.privacyRequired;
      default:
        return "";
    }
  };
  const mostrar = (c: Campo, error: string) => {
    const [p, k] = [$(".campo-error", caja(c)), $$("input, textarea", caja(c))];
    if (!p) return;
    if (p.textContent !== error) p.textContent = error;
    p.hidden = !error;
    k.forEach((i) => (error ? i.setAttribute("aria-invalid", "true") : i.removeAttribute("aria-invalid")));
  };

  // ---------- El mensaje, para WhatsApp y para verlo mientras se escribe ----------
  const partes = () => {
    const m = t.mensaje;
    return [
      ["name", m.name, valor("name")],
      ["email", m.email, valor("email")],
      ["whatsapp", m.whatsapp, telefono(valor("whatsapp")) || valor("whatsapp")],
      ["service", m.service, nombre("service")],
      ["budget", m.budget, nombre("budget")],
      ["language", m.language, nombre("language")],
    ] as const;
  };
  const mensaje = () => [t.mensaje.greeting, "", ...partes().map(([, etiqueta, v]) => `${etiqueta}: ${v}`), "", `${t.mensaje.description}:`, valor("description")].join("\n");
  const enlace = () => `https://wa.me/${NUMERO}?text=${encodeURIComponent(mensaje())}`;
  const escrito: Record<string, string> = {};
  const pintarPrevia = () => {
    const trozos: (string | Node)[] = [`${t.mensaje.greeting}\n\n`];
    const poner = (clave: string, v: string) => {
      if (!v) return "…";
      if (escrito[clave] === v) return v;
      escrito[clave] = v;
      return Object.assign(document.createElement("mark"), { textContent: v });
    };
    for (const [clave, etiqueta, v] of partes()) trozos.push(`${etiqueta}: `, poner(clave, v), "\n");
    trozos.push(`\n${t.mensaje.description}:\n`, poner("description", valor("description")));
    previa.replaceChildren(...trozos);
  };

  /** En el mismo orden en que se leen. El avión lleva la cuenta de los que ya están bien. */
  const TODOS: Campo[] = ["service", "name", "email", "whatsapp", "budget", "language", "description", "privacy"];
  const avanzar = () => {
    const bien = TODOS.map((c) => !falla(c));
    bien.forEach((b, i) => {
      caja(TODOS[i]).classList.toggle("bien", b && TODOS[i] !== "language" && TODOS[i] !== "privacy");
    });
    const n = bien.filter(Boolean).length;
    $<HTMLElement>(".contador", f)!.style.setProperty("--lleno", Math.min(1, valor("description").length / 20).toFixed(2));
    if (n !== listos) {
      escalas.forEach((e, i) => e.classList.toggle("lleno", i < n));
      vuelo.style.setProperty("--listos", String(n));
      cuenta.textContent = n === 8 ? t.listo : cuenta.dataset.avance!.replace("{n}", String(n));
      vuelo.classList.toggle("todo", n === 8);
      if (n === 8 && listos < 8) papelitos(vuelo, 20);
      listos = n;
    }
    pintarPrevia();
  };

  const alCambiar = (e: Event) => {
    const c = (e.target as Element).closest<HTMLElement>("[data-campo]")?.dataset.campo as Campo | undefined;
    if (!c) return;
    sucio = true;
    if (intentado || !$(".campo-error", caja(c))?.hidden) mostrar(c, falla(c));
    avanzar();
    if (e.type === "change" && c === "service") papelitos((e.target as Element).closest(".servicio-opcion")!, 9);
  };
  f.addEventListener("input", alCambiar);
  f.addEventListener("change", alCambiar);
  f.addEventListener("focusout", (e) => {
    const c = (e.target as Element).closest<HTMLElement>("[data-campo]")?.dataset.campo as Campo | undefined;
    // Al salir de un campo se revisa, si algo se escribió.
    if (c && /^(name|email|whatsapp|description)$/.test(c) && valor(c)) mostrar(c, falla(c));
  });

  const foco = (c: Campo) => (c === "service" || c === "budget" ? $(`[name="${c}"]`, f)! : (f.elements.namedItem(c) as HTMLElement));
  errores.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>("a");
    if (!a) return;
    e.preventDefault();
    e.stopPropagation();
    const el = foco(a.dataset.para as Campo);
    el.focus({ preventScroll: true });
    el.closest(".campo")!.scrollIntoView({ block: "center", behavior: quieto() ? "instant" : "smooth" });
  });
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    intentado = true;
    const mal = ORDEN.map((c) => [c, falla(c)] as const).filter(([, x]) => x);
    ORDEN.forEach((c) => mostrar(c, falla(c)));
    if (mal.length) {
      $("b", errores)!.textContent = mal.length === 1 ? t.resumen.uno : t.resumen.varios.replace("{n}", String(mal.length));
      $("ul", errores)!.replaceChildren(
        ...mal.map(([c]) => {
          const li = document.createElement("li");
          const a = Object.assign(document.createElement("a"), { href: `#quote-${c}`, textContent: t.campos[c] });
          a.dataset.para = c;
          li.append(a);
          return li;
        }),
      );
      errores.hidden = false;
      errores.focus({ preventScroll: true });
      errores.scrollIntoView({ block: "center", behavior: quieto() ? "instant" : "smooth" });
      return;
    }
    errores.hidden = true;
    const url = enlace();
    const ventana = window.open(url, "_blank");
    if (ventana) ventana.opener = null;
    sucio = false;
    f.hidden = true;
    enviado.hidden = false;
    $("[data-bien]", enviado)!.hidden = !ventana;
    $("[data-mal]", enviado)!.hidden = !!ventana;
    $<HTMLAnchorElement>("[data-abrir]", enviado)!.href = url;
    enviado.focus({ preventScroll: true });
    enviado.scrollIntoView({ block: "center", behavior: quieto() ? "instant" : "smooth" });
    // Los recortes saltan cuando el sobre queda sellado.
    setTimeout(() => papelitos($(".sobre", enviado)!, 26), 1900);
  });
  $("[data-otra]", enviado)!.addEventListener("click", () => {
    f.reset();
    intentado = sucio = false;
    for (const k of Object.keys(escrito)) delete escrito[k];
    ORDEN.forEach((c) => mostrar(c, ""));
    enviado.hidden = true;
    f.hidden = false;
    avanzar();
    $<HTMLElement>('[name="service"]', f)!.focus();
  });
  addEventListener("beforeunload", (e) => {
    if (sucio && TODOS.some((c) => /^(name|email|whatsapp|description)$/.test(c) && valor(c))) e.preventDefault();
  });

  // «Cotizar este servicio» deja el servicio elegido.
  document.addEventListener("click", (e) => {
    const s = (e.target as Element).closest<HTMLElement>("[data-servicio]")?.dataset.servicio;
    const i = s && $<HTMLInputElement>(`[name="service"][value="${s}"]`, f);
    if (!i) return;
    i.checked = true;
    mostrar("service", "");
    avanzar();
  });
  // Lo que el navegador recuerda de una visita anterior también cuenta.
  avanzar();
  setTimeout(avanzar, 400);
}
