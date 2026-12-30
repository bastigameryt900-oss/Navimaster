import { buscarAcuenta } from "./acuenta.ts";
import { buscarTottus } from "./tottus.ts";
import { buscarVtex } from "./vtex.ts";
import type { Fuente, OfertaCruda } from "./tipos.ts";

/** Catálogos públicos que la app sabe leer, por país. */
export const FUENTES: Record<string, Fuente[]> = {
  cl: [
    { tienda: "cl-jumbo", plataforma: "vtex", host: "jumbocl.vtexcommercestable.com.br", hostPublico: "www.jumbo.cl", grupoRef: "cencosud-cl" },
    { tienda: "cl-santaisabel", plataforma: "vtex", host: "santaisabel.vtexcommercestable.com.br", hostPublico: "www.santaisabel.cl", grupoRef: "cencosud-cl" },
    { tienda: "cl-tottus", plataforma: "tottus", host: "www.tottus.cl", hostPublico: "www.tottus.cl" },
    { tienda: "cl-acuenta", plataforma: "acuenta", host: "www.acuenta.cl", hostPublico: "www.acuenta.cl" },
  ],
  ar: [
    { tienda: "ar-carrefour", plataforma: "vtex", host: "www.carrefour.com.ar", hostPublico: "www.carrefour.com.ar" },
    { tienda: "ar-dia", plataforma: "vtex", host: "diaonline.supermercadosdia.com.ar", hostPublico: "diaonline.supermercadosdia.com.ar" },
    { tienda: "ar-jumbo", plataforma: "vtex", host: "www.jumbo.com.ar", hostPublico: "www.jumbo.com.ar" },
    { tienda: "ar-vea", plataforma: "vtex", host: "www.vea.com.ar", hostPublico: "www.vea.com.ar" },
    { tienda: "ar-masonline", plataforma: "vtex", host: "www.masonline.com.ar", hostPublico: "www.masonline.com.ar" },
  ],
  pe: [
    { tienda: "pe-plazavea", plataforma: "vtex", host: "www.plazavea.com.pe", hostPublico: "www.plazavea.com.pe" },
    { tienda: "pe-wong", plataforma: "vtex", host: "www.wong.pe", hostPublico: "www.wong.pe" },
    { tienda: "pe-metro", plataforma: "vtex", host: "www.metro.pe", hostPublico: "www.metro.pe" },
  ],
  co: [
    { tienda: "co-exito", plataforma: "vtex", host: "exitocol.vtexcommercestable.com.br", hostPublico: "www.exito.com" },
    { tienda: "co-olimpica", plataforma: "vtex", host: "www.olimpica.com", hostPublico: "www.olimpica.com" },
    { tienda: "co-jumbo", plataforma: "vtex", host: "www.jumbocolombia.com", hostPublico: "www.jumbocolombia.com" },
  ],
  mx: [{ tienda: "mx-chedraui", plataforma: "vtex", host: "www.chedraui.com.mx", hostPublico: "www.chedraui.com.mx" }],
  cr: [
    { tienda: "cr-walmart", plataforma: "vtex", host: "www.walmart.co.cr", hostPublico: "www.walmart.co.cr" },
    { tienda: "cr-masxmenos", plataforma: "vtex", host: "www.masxmenos.cr", hostPublico: "www.masxmenos.cr" },
  ],
};

/** Países donde hay más de una tienda legible: con una sola no hay nada que comparar. */
export const CON_COMPARACION = Object.keys(FUENTES).filter((p) => FUENTES[p].length > 1);

export function buscarEn(fuente: Fuente, texto: string): Promise<OfertaCruda[]> {
  switch (fuente.plataforma) {
    case "vtex":
      return buscarVtex(fuente, texto);
    case "tottus":
      return buscarTottus(fuente, texto);
    case "acuenta":
      return buscarAcuenta(fuente, texto);
  }
}
