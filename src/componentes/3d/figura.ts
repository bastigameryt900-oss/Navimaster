import { CanvasTexture, ExtrudeGeometry, Shape, SRGBColorSpace, Vector2, type BufferGeometry } from "three";
import { cargarImagen } from "./imagen";

/**
 * Convierte la foto de un producto en una figura de acrílico troquelada: calcula el contorno
 * de lo que no es transparente, le deja un borde blanco y lo extruye.
 */
export type Figura = { cuerpo: BufferGeometry; cara: CanvasTexture; ancho: number; alto: number };

const LADO = 512;
const MALLA = 104;
const BORDE = 13;

function lienzo(lado: number) {
  const c = document.createElement("canvas");
  c.width = c.height = lado;
  return { c, x: c.getContext("2d", { willReadFrequently: lado === MALLA })! };
}

type Punto = [number, number];

/** Marching squares sobre la transparencia: devuelve el contorno cerrado más grande. */
function contorno(alfa: Uint8ClampedArray, n: number): Punto[] {
  const a = (x: number, y: number) => (x < 0 || y < 0 || x >= n || y >= n ? 0 : alfa[(y * n + x) * 4 + 3]);
  const corte = 128;
  const vecinos = new Map<string, string[]>();
  const puntos = new Map<string, Punto>();
  const unir = (p: string, q: string) => {
    vecinos.set(p, [...(vecinos.get(p) ?? []), q]);
    vecinos.set(q, [...(vecinos.get(q) ?? []), p]);
  };
  const entre = (u: number, v: number) => (corte - u) / (v - u || 1);
  for (let y = -1; y < n; y++)
    for (let x = -1; x < n; x++) {
      const [tl, tr, br, bl] = [a(x, y), a(x + 1, y), a(x + 1, y + 1), a(x, y + 1)];
      const caso = (tl > corte ? 8 : 0) | (tr > corte ? 4 : 0) | (br > corte ? 2 : 0) | (bl > corte ? 1 : 0);
      if (!caso || caso === 15) continue;
      const arriba = `h${x},${y}`;
      const abajo = `h${x},${y + 1}`;
      const izq = `v${x},${y}`;
      const der = `v${x + 1},${y}`;
      const poner = (k: string) => {
        if (puntos.has(k)) return k;
        puntos.set(k, k === arriba ? [x + entre(tl, tr), y] : k === abajo ? [x + entre(bl, br), y + 1] : k === izq ? [x, y + entre(tl, bl)] : [x + 1, y + entre(tr, br)]);
        return k;
      };
      const tramo = (p: string, q: string) => unir(poner(p), poner(q));
      if (caso === 1 || caso === 14) tramo(izq, abajo);
      else if (caso === 2 || caso === 13) tramo(abajo, der);
      else if (caso === 3 || caso === 12) tramo(izq, der);
      else if (caso === 4 || caso === 11) tramo(arriba, der);
      else if (caso === 6 || caso === 9) tramo(arriba, abajo);
      else if (caso === 7 || caso === 8) tramo(izq, arriba);
      else if (caso === 5) {
        tramo(izq, arriba);
        tramo(abajo, der);
      } else {
        tramo(arriba, der);
        tramo(izq, abajo);
      }
    }
  const vistos = new Set<string>();
  let mejor: Punto[] = [];
  let mayor = 0;
  for (const inicio of vecinos.keys()) {
    if (vistos.has(inicio)) continue;
    const vuelta: Punto[] = [];
    let actual: string | undefined = inicio;
    while (actual && !vistos.has(actual)) {
      vistos.add(actual);
      vuelta.push(puntos.get(actual)!);
      actual = vecinos.get(actual)!.find((k) => !vistos.has(k));
    }
    const area = Math.abs(vuelta.reduce((s, [px, py], i) => s + px * vuelta[(i + 1) % vuelta.length][1] - vuelta[(i + 1) % vuelta.length][0] * py, 0));
    if (area > mayor) [mayor, mejor] = [area, vuelta];
  }
  return mejor;
}

function simplificar(p: Punto[], tolerancia: number): Punto[] {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]];
  const largo = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
  let lejos = 0;
  let donde = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / largo;
    if (d > lejos) [lejos, donde] = [d, i];
  }
  if (lejos <= tolerancia) return [a, b];
  return [...simplificar(p.slice(0, donde + 1), tolerancia).slice(0, -1), ...simplificar(p.slice(donde), tolerancia)];
}

/** Redondea las esquinas cortándolas dos veces (Chaikin). */
function suavizar(p: Punto[]): Punto[] {
  return p.flatMap(([x, y], i): Punto[] => {
    const [x2, y2] = p[(i + 1) % p.length];
    return [[x * 0.75 + x2 * 0.25, y * 0.75 + y2 * 0.25], [x * 0.25 + x2 * 0.75, y * 0.25 + y2 * 0.75]];
  });
}

const hechas = new Map<string, Promise<Figura>>();

async function crear(ruta: string): Promise<Figura> {
  const img = await cargarImagen(ruta);
  const cupo = LADO - 2 * BORDE - 10;
  const k = Math.min(cupo / img.width, cupo / img.height);
  const [w, h] = [img.width * k, img.height * k];
  const [x, y] = [(LADO - w) / 2, LADO - BORDE - 5 - h];

  // Silueta con borde: la misma imagen repetida en círculo.
  const silueta = lienzo(LADO);
  for (const r of [BORDE, BORDE * 0.5])
    for (let i = 0; i < 28; i++) silueta.x.drawImage(img, x + Math.cos((i / 28) * Math.PI * 2) * r, y + Math.sin((i / 28) * Math.PI * 2) * r, w, h);
  silueta.x.drawImage(img, x, y, w, h);
  const chica = lienzo(MALLA);
  chica.x.imageSmoothingQuality = "high";
  chica.x.drawImage(silueta.c, 0, 0, MALLA, MALLA);
  const datos = chica.x.getImageData(0, 0, MALLA, MALLA).data;
  // Lo semitransparente (sombras suaves) cuenta como parte de la figura si es claramente visible.
  for (let i = 3; i < datos.length; i += 4) datos[i] = Math.min(255, datos[i] * 1.6);
  const crudo = contorno(datos, MALLA);
  const mitad = Math.floor(crudo.length / 2);
  const limpio = suavizar([...simplificar(crudo.slice(0, mitad + 1), 0.32).slice(0, -1), ...simplificar([...crudo.slice(mitad), crudo[0]], 0.32).slice(0, -1)]);

  const forma = new Shape(limpio.map(([px, py]) => new Vector2((px + 0.5) / MALLA, 1 - (py + 0.5) / MALLA)));
  const cuerpo = new ExtrudeGeometry(forma, { depth: 0.05, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelOffset: -0.004, bevelSegments: 2, curveSegments: 1, steps: 1 });
  cuerpo.computeBoundingBox();
  const caja = cuerpo.boundingBox!;
  cuerpo.translate(-(caja.min.x + caja.max.x) / 2, -caja.min.y, -(caja.min.z + caja.max.z) / 2);

  const cara = lienzo(LADO);
  cara.x.fillStyle = "#fff";
  cara.x.fillRect(0, 0, LADO, LADO);
  cara.x.imageSmoothingQuality = "high";
  cara.x.drawImage(img, x, y, w, h);
  const textura = new CanvasTexture(cara.c);
  textura.colorSpace = SRGBColorSpace;
  textura.anisotropy = 4;
  return { cuerpo, cara: textura, ancho: caja.max.x - caja.min.x, alto: caja.max.y - caja.min.y };
}

/** Las figuras se guardan mientras dura la visita: volver a un producto es instantáneo. */
export function pedirFigura(ruta: string): Promise<Figura> {
  let f = hechas.get(ruta);
  if (!f) {
    f = crear(ruta);
    f.catch(() => hechas.delete(ruta));
    hechas.set(ruta, f);
  }
  return f;
}
