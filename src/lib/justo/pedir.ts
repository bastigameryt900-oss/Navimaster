"use client";

/**
 * Consulta al modelo de lenguaje a través del servidor. La versión de una sola página (scripts/artefacto)
 * reemplaza este archivo por otro con la misma forma.
 */
import type { Consulta, Respuesta } from "./tipos.ts";

let apagado = false;

/** `null`: no hay modelo, se cayó o su respuesta no pasó la revisión. Justo contesta entonces con lo propio. */
export async function pedirAlModelo(q: Consulta): Promise<Respuesta | null> {
  if (apagado) return null;
  try {
    const r = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pais: q.pais.id, pregunta: q.pregunta, antes: q.antes, vistos: q.vistos, canasta: q.canasta }),
      signal: AbortSignal.timeout(25_000),
    });
    // 204: este sitio no tiene un modelo configurado. No se vuelve a preguntar en esta visita.
    if (r.status === 204) apagado = true;
    return r.status === 200 ? ((await r.json()) as Respuesta) : null;
  } catch {
    return null;
  }
}
