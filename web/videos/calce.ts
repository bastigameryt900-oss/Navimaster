import { mezcla } from "../cliente/papel/cuentas";
import type { Escena, Frase } from "./papeles";

export type Guion = { cuadros: number; escenas: (Omit<Escena, "frases" | "mundo"> & { mundo: string; frases: (string | number)[][] })[] };
export const enFrases = (x: Guion["escenas"][number]) => ({ ...x, frases: x.frases.map((f) => Array.from({ length: f.length / 2 }, (_, j) => [f[j * 2], f[j * 2 + 1]]) as Frase) }) as Escena;
/**
 * Los dibujos están puestos con los tiempos de tiempos.json. Si se graba otra voz (por ejemplo, porque cambió un precio),
 * esto lleva cada cuadro de la grabación nueva al que le toca aquí: así todo sigue saliendo con su palabra.
 */
export function calce(era: Escena, es: Escena) {
  if (era.frases.length !== es.frases.length) throw new Error(`Una parte tenía ${era.frases.length} frases y ahora tiene ${es.frases.length}: hay que acomodarla en web/videos/escenas.tsx.`);
  const hitos: [number, number][] = [[0, 0]];
  era.frases.forEach((antes, j) => {
    const ahora = es.frases[j];
    const comunes = (desde: 0 | 1) => {
      let n = 0;
      const [a, b] = desde ? [antes.toReversed(), ahora.toReversed()] : [antes, ahora];
      while (n < Math.min(a.length, b.length) && a[n][1] === b[n][1]) n++;
      return n;
    };
    const [inicio, final] = [Math.max(1, comunes(0)), comunes(1)];
    for (let k = 0; k < inicio; k++) hitos.push([ahora[k][0], antes[k][0]]);
    for (let k = Math.min(final, ahora.length - inicio, antes.length - inicio); k > 0; k--) hitos.push([ahora.at(-k)![0], antes.at(-k)![0]]);
  });
  hitos.push([es.calla, era.calla], [es.dura, era.dura]);
  return (f: number) => {
    const i = Math.max(1, hitos.findIndex(([x]) => x > f));
    const [[a, b], [c, d]] = f >= es.dura ? hitos.slice(-2) : [hitos[i - 1], hitos[i]];
    return mezcla(b, d, (f - a) / (c - a || 1));
  };
}
