"use client";

import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";

/** Puente con el teléfono. En la web cada función hace lo que el navegador permita. */
export const esNativa = () => Capacitor.isNativePlatform();

type Toque = "suave" | "medio" | "exito";

export function vibrar(toque: Toque) {
  if (!esNativa()) return;
  import("@capacitor/haptics")
    .then(({ Haptics, ImpactStyle, NotificationType }) =>
      toque === "exito"
        ? Haptics.notification({ type: NotificationType.Success })
        : Haptics.impact({ style: toque === "medio" ? ImpactStyle.Medium : ImpactStyle.Light }),
    )
    .catch(() => {}); // Teléfonos sin motor de vibración.
}

/** Los iconos de la barra de estado, claros de noche y oscuros de día. */
export function pintarBarras(luz: "dia" | "noche") {
  if (!esNativa()) return;
  SystemBars.setStyle({ style: luz === "dia" ? SystemBarsStyle.Light : SystemBarsStyle.Dark }).catch(() => {});
}

type Clic = { preventDefault(): void };
const enlace = (url: string, enTelefono: () => void) => ({
  href: url,
  target: "_blank",
  rel: "noopener",
  // En la web lo abre el navegador, como cualquier enlace.
  onClick(e: Clic) {
    if (!esNativa()) return;
    e.preventDefault();
    enTelefono();
  },
});

/** Enlace a una página web: en el teléfono se ve dentro de la app. */
export const haciaWeb = (url: string) =>
  enlace(url, async () => {
    const { Browser } = await import("@capacitor/browser");
    await Browser.open({ url, toolbarColor: "#15141b", presentationStyle: "popover" });
  });

/** Enlace a WhatsApp o Instagram: en el teléfono se abre su app, si está instalada. */
export const haciaApp = (url: string) => enlace(url, () => abrirApp(url));

/** Lo mismo sin enlace de por medio, para cuando se envía el formulario. */
export function abrirApp(url: string) {
  // Dentro de la app, salir hacia otro dominio lo recoge Capacitor y se lo pasa al sistema.
  if (esNativa()) location.href = url;
  else Object.assign(document.createElement("a"), { href: url, target: "_blank", rel: "noopener" }).click();
}

/** Devuelve "copiado" si hubo que recurrir al portapapeles. */
export async function compartir(datos: { titulo: string; url: string }): Promise<"compartido" | "copiado" | "nada"> {
  const { titulo: title, url } = datos;
  try {
    if (esNativa()) {
      const { Share } = await import("@capacitor/share");
      await Share.share({ title, url });
      return "compartido";
    }
    if (navigator.share) {
      await navigator.share({ title, url });
      return "compartido";
    }
  } catch {
    return "nada"; // Cerró el menú de compartir.
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copiado";
  } catch {
    return "nada";
  }
}

export async function ocultarPantallaDeCarga() {
  if (!esNativa()) return;
  const { SplashScreen } = await import("@capacitor/splash-screen");
  await SplashScreen.hide({ fadeOutDuration: 240 });
}

/** Botón atrás de Android: `atras` devuelve false cuando ya no hay a dónde volver. */
export function alPulsarAtras(atras: () => boolean) {
  if (!esNativa()) return () => {};
  let quitar = () => {};
  let cancelado = false;
  import("@capacitor/app").then(async ({ App }) => {
    const oyente = await App.addListener("backButton", () => {
      if (!atras()) App.minimizeApp();
    });
    quitar = () => void oyente.remove();
    if (cancelado) quitar();
  });
  return () => {
    cancelado = true;
    quitar();
  };
}
