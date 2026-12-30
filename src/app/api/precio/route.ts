import type { NextRequest } from "next/server";
import { esPais, PAISES } from "@/lib/paises";
import { catalogoDe } from "@/lib/servidor/catalogos";
import { ipDe, no, permitir, recordar } from "@/lib/servidor/limite";
import { releer } from "@/lib/servidor/tiendas";

export const maxDuration = 20;

/** Solo productos del catálogo: esta dirección no sirve para leer otras páginas. */
export async function GET(req: NextRequest) {
  const [pais, id] = ["pais", "id"].map((x) => req.nextUrl.searchParams.get(x) ?? "");
  if (!esPais(pais)) return no(404, "País desconocido.");
  const p = (await catalogoDe(pais)).productos.find((x) => x.id === id);
  if (!p) return no(404, "Producto desconocido.");
  if (!permitir(`precio:${ipDe(req.headers)}`, 20, 60_000)) return no(429, "Muchas consultas seguidas. Espera un minuto.");
  const r = await recordar(`precio:${pais}:${id}`, 600_000, () => releer(PAISES[pais], p));
  if (r.sinRespuesta.length === p.precios.length) return no(502, "Las tiendas no respondieron.");
  return Response.json(r, { headers: { "cache-control": "public, max-age=60, s-maxage=600" } });
}
