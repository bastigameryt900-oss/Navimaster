import { NextResponse, type NextRequest } from "next/server";
import { esPais, PAIS_BASE } from "@/lib/paises";

/** La raíz lleva a cada persona a su país: el que eligió la última vez, el de su conexión o Chile. */
export function proxy(req: NextRequest) {
  const elegido = req.cookies.get("pais")?.value ?? "";
  const cercano = (req.headers.get("x-vercel-ip-country") ?? "").toLowerCase();
  return NextResponse.redirect(new URL(`/${[elegido, cercano].find(esPais) ?? PAIS_BASE}`, req.url));
}

export const config = { matcher: "/" };
