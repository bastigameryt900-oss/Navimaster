import type { NextRequest } from "next/server";
import { esPais, PAISES } from "@/lib/paises";
import { ipDe, no, permitir, recordar } from "@/lib/servidor/limite";
import { buscarEnVivo } from "@/lib/servidor/tiendas";
import { FUENTES } from "@/lib/tiendas/fuentes";

export const maxDuration = 20;

export async function GET(req: NextRequest) {
  const pais = req.nextUrl.searchParams.get("pais") ?? "";
  const q = (req.nextUrl.searchParams.get("q") ?? "").replace(/[^\p{L}\p{N}\s.,%'-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  if (!esPais(pais)) return no(404, "País desconocido.");
  if (q.length < 2) return no(400, "Escribe al menos dos letras.");
  if (!permitir(`buscar:${ipDe(req.headers)}`, 12, 60_000)) return no(429, "Muchas búsquedas seguidas. Espera un minuto.");
  const r = await recordar(`buscar:${pais}:${q.toLowerCase()}`, 600_000, () => buscarEnVivo(PAISES[pais], q));
  if (r.sinRespuesta.length === FUENTES[pais].length) return no(502, "Las tiendas no respondieron.");
  return Response.json(r, { headers: { "cache-control": "public, max-age=60, s-maxage=600" } });
}
