import type { Busqueda } from "../tipos.ts";
import { AR } from "./ar.ts";
import { CL } from "./cl.ts";
import { CO } from "./co.ts";
import { CR } from "./cr.ts";
import { GENERALES } from "./generales.ts";
import { MX } from "./mx.ts";
import { PE } from "./pe.ts";

export const BUSQUEDAS: Record<string, Busqueda[]> = {
  cl: CL,
  ar: [...AR, ...GENERALES],
  pe: [...PE, ...GENERALES],
  co: [...CO, ...GENERALES],
  mx: [...MX, ...GENERALES],
  cr: [...CR, ...GENERALES],
};
