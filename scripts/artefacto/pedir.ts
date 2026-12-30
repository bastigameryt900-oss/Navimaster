/**
 * Reemplazo de src/lib/justo/pedir.ts: aquí no hay servidor, así que la pregunta va a Claude con la cuenta de
 * quien mira la página. Pide permiso la primera vez. Lo que responde pasa por la misma revisión de siempre.
 */
import { ESQUEMA, guion, mensaje, revisarModelo } from "@/lib/justo/guion";
import type { Consulta, Respuesta } from "@/lib/justo/tipos";

type Muestra = { json: (texto: string, o: { cache: false; signal: AbortSignal }) => Promise<unknown> };
declare global {
  interface Window {
    claude?: {
      use?: (nombre: string) => Promise<unknown>;
      hot?: { data?: unknown; ready?: (empezar: (x: unknown) => void) => void; snapshot?: (estado: () => unknown) => void };
    };
  }
}

let modelo: Promise<Muestra | null> | undefined;
let apagado = false;
/** Hasta cuándo no preguntar, si la cuenta llegó a su límite de uso. */
let pausa = 0;
const oNada = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);

export async function pedirAlModelo(q: Consulta): Promise<Respuesta | null> {
  if (apagado || Date.now() < pausa || !window.claude?.use) return null;
  try {
    modelo ??= window.claude.use("sample") as Promise<Muestra | null>;
    const claude = await oNada(modelo, 3000);
    if (!claude) return null;
    const texto = [guion(q.catalogo, q.pais), `Contesta solo con un JSON que cumpla este esquema:\n${JSON.stringify(ESQUEMA)}`, mensaje(q)].join("\n\n");
    return revisarModelo(q, await claude.json(texto, { cache: false, signal: AbortSignal.timeout(60_000) }));
  } catch (e) {
    const { code } = e as { code?: string };
    // Dijo que no, o esta vista no lo permite: no se vuelve a preguntar.
    if (code === "not_granted") apagado = true;
    if (code === "rate_limited") pausa = Date.now() + 5 * 60_000;
    return null;
  }
}
