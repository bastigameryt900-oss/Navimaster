import Anthropic from "@anthropic-ai/sdk";
import { ESQUEMA, guion, mensaje, revisarModelo } from "@/lib/justo/guion";
import type { Consulta, Respuesta } from "@/lib/justo/tipos";
import { permitir } from "./limite";

/**
 * Parte opcional del chat. Se enciende al definir CHAT_MODEL; las credenciales las busca el SDK
 * (ANTHROPIC_API_KEY, o la sesión de `ant auth login`). Si faltan, Justo contesta con sus propias reglas.
 * Es una única llamada sin herramientas: el modelo no puede hacer nada más que proponer texto y productos.
 */
const { CHAT_MODEL, CHAT_TOPE_DIARIO } = process.env;
export const hayModelo = Boolean(CHAT_MODEL);
const TOPE = Number(CHAT_TOPE_DIARIO) || 500;
const cliente = hayModelo ? new Anthropic({ timeout: 20_000, maxRetries: 1 }) : null;
/** Si el modelo elegido no acepta un reemplazo automático cuando se niega a contestar, se sigue sin él. */
let conRespaldo = true;

async function llamar(q: Consulta) {
  const pedido = {
    model: CHAT_MODEL!,
    max_tokens: 3000,
    // Las instrucciones y el catálogo no cambian entre preguntas: se guardan en caché y cuestan una fracción.
    system: [{ type: "text" as const, text: guion(q.catalogo, q.pais), cache_control: { type: "ephemeral" as const } }],
    output_config: { effort: "low" as const, format: { type: "json_schema" as const, schema: ESQUEMA } },
    messages: [{ role: "user" as const, content: mensaje(q) }],
  };
  if (conRespaldo) {
    try {
      return await cliente!.beta.messages.create({ ...pedido, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });
    } catch (e) {
      if (!(e instanceof Anthropic.BadRequestError)) throw e;
      conRespaldo = false;
    }
  }
  return cliente!.messages.create(pedido);
}

export async function preguntarAlModelo(q: Consulta): Promise<Respuesta | null> {
  if (!cliente || !permitir("modelo", TOPE, 86_400_000)) return null;
  try {
    const r = await llamar(q);
    // Cualquier otro final (negativa, corte por largo, formato inválido) no se muestra.
    if (r.stop_reason !== "end_turn") return null;
    const texto = r.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).at(-1);
    return texto ? revisarModelo(q, JSON.parse(texto)) : null;
  } catch (e) {
    // Solo el tipo de error: la pregunta de la persona nunca se escribe en los registros.
    console.error("chat:", e instanceof Anthropic.APIError ? `${e.name} ${e.status ?? ""}` : e instanceof SyntaxError ? "respuesta con formato inválido" : "no se pudo consultar el modelo, revisa las credenciales");
    return null;
  }
}
