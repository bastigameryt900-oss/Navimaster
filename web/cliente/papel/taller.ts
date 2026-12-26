import earcut from "earcut";
import { COLORES, lineal, type Color } from "@/lib/paleta";
import { aplica, QUIETA, type Afin, type Punto, type V3 } from "./cuentas";

/** Las cartulinas: los colores de la marca, el blanco del papel y la noche. */
export const TINTAS = [...Object.keys(COLORES), "blanco", "noche"] as (Color | "blanco" | "noche")[];
export type Tinta = (typeof TINTAS)[number];
/** Los colores de ahora mismo, listos para sumarles luz. Cambian con el modo daltónico. */
export const tintasLineales = () => new Float32Array(TINTAS.flatMap((t) => (t === "blanco" ? [0.97, 0.97, 1] : t === "noche" ? lineal("#0b1046") : lineal(COLORES[t]))));

/** De qué está hecha una cara. */
export const CLASE = { papel: 0, canto: 1, ventana: 2, estampa: 3, luz: 4, farol: 5 } as const;
type Clase = keyof typeof CLASE;

const POR_VERTICE = 7;
export const BYTES = POR_VERTICE * 4;
/** Una figura lista para la tarjeta gráfica: triángulos sueltos, cada uno con el número de la pieza rígida a la que pertenece. */
export type Figura = { datos: ArrayBuffer; vertices: number; piezas: number };

type Hoja = { color: Tinta; dorso?: Tinta; canto?: Tinta; grosor?: number; m?: Afin; huecos?: Punto[][]; estampa?: (p: Punto) => Punto; clase?: Clase; tono?: number; azar?: number };

/** El taller corta, dobla y pega. Todo lo que se hace va a la pieza en curso, que después se mueve entera. */
export class Taller {
  private sueltos: number[] = [];
  private marcas: number[] = [];
  private pieza = -1;
  /** Dónde se está trabajando dentro de la pieza. */
  base: Afin = QUIETA;

  /** Empieza una pieza nueva y dice su número. */
  nueva(base: Afin = QUIETA) {
    this.base = base;
    return ++this.pieza;
  }
  /** Cuántas piezas van. */
  get van() {
    return this.pieza + 1;
  }
  private vertice(p: V3, [u, v]: Punto, color: Tinta, clase: Clase, azar: number, tono: number) {
    this.sueltos.push(...aplica(this.base, p), u, v);
    this.marcas.push(TINTAS.indexOf(color) | (CLASE[clase] << 8) | (Math.round(azar * 255) << 16) | (Math.round(Math.min(1, tono * 0.5) * 255) << 24), this.pieza);
  }
  /** Una cara plana y convexa, con sus puntas en orden. */
  cara(puntas: V3[], color: Tinta, { clase = "papel", azar = 0, tono = 1, uv, m = QUIETA }: { clase?: Clase; azar?: number; tono?: number; uv?: Punto[]; m?: Afin } = {}) {
    const p = puntas.map((x) => aplica(m, x));
    for (let i = 1; i < p.length - 1; i++) for (const k of [0, i, i + 1]) this.vertice(p[k], uv?.[k] ?? [0, 0], color, clase, azar, tono);
  }
  /** Una hoja recortada: tiene frente, dorso y un canto claro que se ve en los bordes. La forma va en contra del reloj. */
  hoja(forma: Punto[], { color, dorso = color, canto = color, grosor = 0.03, m = QUIETA, huecos = [], estampa, clase = "papel", tono = 1, azar = 0 }: Hoja) {
    const anillos = [forma, ...huecos];
    const todos = anillos.flat();
    const donde = huecos.map((_, i) => forma.length + huecos.slice(0, i).reduce((s, h) => s + h.length, 0));
    const tri = earcut(todos.flat(), donde);
    const g = grosor / 2;
    const uv = estampa ?? ((p: Punto): Punto => p);
    for (let i = 0; i < tri.length; i += 3) {
      const [a, b, c] = [todos[tri[i]], todos[tri[i + 1]], todos[tri[i + 2]]];
      const gira = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0;
      const t = gira ? [a, c, b] : [a, b, c];
      for (const p of t) this.vertice(aplica(m, [p[0], p[1], g]), uv(p), color, estampa ? "estampa" : clase, azar, tono);
      for (const p of [t[0], t[2], t[1]]) this.vertice(aplica(m, [p[0], p[1], -g]), uv(p), dorso, clase, azar, tono);
    }
    if (!grosor) return;
    for (const anillo of anillos)
      anillo.forEach((a, i) => {
        const b = anillo[(i + 1) % anillo.length];
        const q = [aplica(m, [a[0], a[1], -g]), aplica(m, [b[0], b[1], -g]), aplica(m, [b[0], b[1], g]), aplica(m, [a[0], a[1], g])];
        for (const k of [0, 1, 2, 0, 2, 3]) this.vertice(q[k], [0, 0], canto, "canto", azar, tono);
      });
  }
  /** Una tira fina entre dos puntos: hilos, cuerdas y tallos. */
  hilo(a: V3, b: V3, ancho: number, color: Tinta) {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [(-dy / l) * ancho * 0.5, (dx / l) * ancho * 0.5];
    this.cara([[a[0] - nx, a[1] - ny, a[2]], [b[0] - nx, b[1] - ny, b[2]], [b[0] + nx, b[1] + ny, b[2]], [a[0] + nx, a[1] + ny, a[2]]], color);
  }
  lista(): Figura {
    const vertices = this.marcas.length / 2;
    const datos = new ArrayBuffer(vertices * BYTES);
    const [f, u] = [new Float32Array(datos), new Uint32Array(datos)];
    for (let i = 0; i < vertices; i++) {
      for (let k = 0; k < 5; k++) f[i * POR_VERTICE + k] = this.sueltos[i * 5 + k];
      u[i * POR_VERTICE + 5] = this.marcas[i * 2] >>> 0;
      u[i * POR_VERTICE + 6] = this.marcas[i * 2 + 1];
    }
    return { datos, vertices, piezas: this.pieza + 1 };
  }
}

// ---------- Formas ----------
export const rect = (x: number, y: number, w: number, h: number): Punto[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** Un rectángulo con las puntas cortadas en redondo. */
export function redondeado(x: number, y: number, w: number, h: number, r: number, n = 5): Punto[] {
  const esquina = (cx: number, cy: number, desde: number): Punto[] => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(desde + (i / n) * (Math.PI / 2)) * r, cy + Math.sin(desde + (i / n) * (Math.PI / 2)) * r]);
  return [...esquina(x + w - r, y + r, -Math.PI / 2), ...esquina(x + w - r, y + h - r, 0), ...esquina(x + r, y + h - r, Math.PI / 2), ...esquina(x + r, y + r, Math.PI)];
}
export const disco = (cx: number, cy: number, r: number, n = 28, desde = 0): Punto[] => Array.from({ length: n }, (_, i) => [cx + Math.cos(desde + (i / n) * Math.PI * 2) * r, cy + Math.sin(desde + (i / n) * Math.PI * 2) * r]);
