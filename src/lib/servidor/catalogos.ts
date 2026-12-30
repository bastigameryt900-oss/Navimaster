import type { Catalogo, PaisId } from "@/lib/tipos";

const CARGAR: Record<PaisId, () => Promise<{ default: unknown }>> = {
  cl: () => import("@/data/precios/cl.json"),
  ar: () => import("@/data/precios/ar.json"),
  pe: () => import("@/data/precios/pe.json"),
  co: () => import("@/data/precios/co.json"),
  cr: () => import("@/data/precios/cr.json"),
};
export const catalogoDe = async (pais: PaisId) => (await CARGAR[pais]()).default as Catalogo;
