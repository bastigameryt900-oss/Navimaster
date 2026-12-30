/**
 * Freno por dirección IP y memoria corta de respuestas. Viven en la memoria de cada instancia:
 * bastan para no molestar a las tiendas y para frenar abusos simples. Nada de esto se guarda ni se registra.
 */
type Cuenta = { hasta: number; van: number };
const cuentas = new Map<string, Cuenta>();

export function permitir(clave: string, maximo: number, ms: number, ahora = Date.now()): boolean {
  if (cuentas.size > 5000) for (const [k, c] of cuentas) if (c.hasta <= ahora) cuentas.delete(k);
  const c = cuentas.get(clave);
  if (!c || c.hasta <= ahora) {
    cuentas.set(clave, { hasta: ahora + ms, van: 1 });
    return true;
  }
  return ++c.van <= maximo;
}

export const ipDe = (h: Headers) => h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";

const memoria = new Map<string, { hasta: number; valor: Promise<unknown> }>();

/** Quien pregunta lo mismo dentro del plazo recibe la misma respuesta, sin volver a ir a las tiendas. */
export function recordar<T>(clave: string, ms: number, traer: () => Promise<T>, ahora = Date.now()): Promise<T> {
  const previo = memoria.get(clave);
  if (previo && previo.hasta > ahora) return previo.valor as Promise<T>;
  if (memoria.size > 400) for (const [k, m] of memoria) if (m.hasta <= ahora || memoria.size > 400) memoria.delete(k);
  const valor = traer();
  memoria.set(clave, { hasta: ahora + ms, valor });
  valor.catch(() => memoria.delete(clave));
  return valor;
}

export const no = (estado: number, error: string) => Response.json({ error }, { status: estado, headers: { "cache-control": "no-store" } });
