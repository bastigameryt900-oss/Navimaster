import { TiendaNoDisponible } from "./tipos.ts";

const AGENTE = "PrecioJusto/1.0 (comparador de precios; solo lectura)";

/**
 * GET con límite de tiempo. Si el sitio dice que no (401, 403, 429 o un bloqueo),
 * se respeta: no hay reintentos disfrazados ni rodeos.
 */
export async function leer(tienda: string, url: string, ms = 20_000): Promise<string> {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), ms);
  try {
    const r = await fetch(url, {
      signal: control.signal,
      headers: {
        "user-agent": AGENTE,
        accept: "application/json, text/html;q=0.9",
        "accept-language": "es-CL,es;q=0.9",
      },
    });
    if (!r.ok) throw new TiendaNoDisponible(tienda, r.status);
    return await r.text();
  } finally {
    clearTimeout(reloj);
  }
}

/** Un precio "normal" solo sirve si es mayor que el actual y no es un dato basura del catálogo. */
export function precioNormalCreible(precio: number, normal: number | null | undefined): number | null {
  if (!normal || !Number.isFinite(normal)) return null;
  if (normal <= precio * 1.005 || normal > precio * 3) return null;
  return normal;
}

export function limpiarEan(ean: unknown): string | null {
  const s = String(ean ?? "").replace(/\D/g, "").replace(/^0+/, "");
  return s.length >= 7 && s.length <= 14 ? s : null;
}
