import type { NextRequest } from "next/server";
import { pensar } from "@/lib/justo/local";
import { LARGO_MAXIMO } from "@/lib/justo/reglas";
import type { Consulta } from "@/lib/justo/tipos";
import { esPais, PAISES } from "@/lib/paises";
import { catalogoDe } from "@/lib/servidor/catalogos";
import { ipDe, no, permitir } from "@/lib/servidor/limite";
import { hayModelo, preguntarAlModelo } from "@/lib/servidor/modelo";

export const maxDuration = 30;

const textos = (x: unknown, cuantos: number, largo: number) => (Array.isArray(x) ? x.filter((y): y is string => typeof y === "string" && y.length <= largo).slice(-cuantos) : []);

/**
 * El navegador manda solo preguntas de la persona y códigos de productos. No hay forma de mandar
 * "respuestas" ya dadas por Justo, instrucciones ni precios: todo eso se arma aquí, con datos propios.
 */
export async function POST(req: NextRequest) {
  const origen = req.headers.get("origin");
  if (origen && URL.parse(origen)?.host !== req.headers.get("host")) return no(403, "Este chat solo funciona dentro de Precio Justo.");
  if (!permitir(`chat:${ipDe(req.headers)}`, 15, 60_000)) return no(429, "Muchas preguntas seguidas. Espera un minuto.");
  const crudo = await req.text();
  if (crudo.length > 8_000) return no(413, "Mensaje demasiado largo.");
  let x: Record<string, unknown>;
  try {
    x = JSON.parse(crudo) as Record<string, unknown>;
  } catch {
    return no(400, "Mensaje inválido.");
  }
  if (typeof x?.pais !== "string" || !esPais(x.pais) || typeof x.pregunta !== "string") return no(400, "Mensaje inválido.");

  const catalogo = await catalogoDe(x.pais);
  const existen = new Set(catalogo.productos.map((p) => p.id));
  const q: Consulta = {
    catalogo,
    pais: PAISES[x.pais],
    pregunta: x.pregunta,
    antes: textos(x.antes, 6, LARGO_MAXIMO),
    vistos: textos(x.vistos, 8, 100).filter((id) => existen.has(id)),
    canasta: Object.fromEntries(Object.entries(typeof x.canasta === "object" && x.canasta ? x.canasta : {}).filter(([id, n]) => existen.has(id) && Number.isInteger(n) && n > 0 && n < 100).slice(0, 60)),
  };
  // Las reglas se aplican aquí otra vez, aunque el navegador ya las haya aplicado.
  const { respuesta, seguro } = pensar(q);
  if (!seguro && !hayModelo) return new Response(null, { status: 204 });
  return Response.json(seguro ? respuesta : ((await preguntarAlModelo(q)) ?? respuesta), { headers: { "cache-control": "no-store" } });
}
