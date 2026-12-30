/**
 * Genera src/data/mapa.json: la silueta de cada país de Latinoamérica, lista para levantarla en 3D.
 *   node scripts/mapa.ts
 * Fuente: Natural Earth (dominio público), vía el paquete world-atlas.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import type { Feature, MultiPolygon, Polygon, Position } from "geojson";
import type { GeometryCollection, Topology } from "topojson-specification";

const requerir = createRequire(import.meta.url);
const { feature } = requerir("topojson-client") as typeof import("topojson-client");
const topo = JSON.parse(readFileSync(requerir.resolve("world-atlas/countries-50m.json"), "utf8")) as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const mundo = feature(topo, topo.objects.countries).features as Feature<Polygon | MultiPolygon, { name: string }>[];

const IDS = "484 320 084 222 340 558 188 591 192 332 214 630 388 170 862 328 740 218 604 076 068 600 858 032 152 780 250".split(" ");
const GRADOS = Math.PI / 180;
const CENTRO: Position = [-72, -14];

/** Lambert azimutal: conserva las áreas, así ningún país se ve más grande de lo que es. */
function proyectar([lon, lat]: Position): [number, number] {
  const [l, f, l0, f0] = [lon * GRADOS, lat * GRADOS, CENTRO[0] * GRADOS, CENTRO[1] * GRADOS];
  const k = Math.sqrt(2 / (1 + Math.sin(f0) * Math.sin(f) + Math.cos(f0) * Math.cos(f) * Math.cos(l - l0)));
  return [k * Math.cos(f) * Math.sin(l - l0), k * (Math.cos(f0) * Math.sin(f) - Math.sin(f0) * Math.cos(f) * Math.cos(l - l0))];
}

function simplificar(p: [number, number][], tolerancia: number): [number, number][] {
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
const area = (p: [number, number][]) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0) / 2);

const paises = IDS.map((id) => {
  const f = mundo.find((x) => String(x.id) === id)!;
  let anillos = (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).map((p) => p[0]);
  // De Francia solo interesa la Guayana Francesa.
  if (id === "250") anillos = anillos.filter((a) => a[0][0] < -50 && a[0][1] > 0 && a[0][1] < 8);
  // Islas del Pacífico muy lejanas (Rapa Nui, Galápagos) dejarían el mapa muy ancho.
  anillos = anillos.filter((a) => a[0][0] > -118 && !(id === "152" && a[0][0] < -78) && !(id === "218" && a[0][0] < -85));
  const formas = anillos.map((a) => a.map(proyectar)).map((p) => {
    // El primer y el último punto son el mismo: se corta en dos para simplificar bien.
    const mitad = Math.floor(p.length / 2);
    return [...simplificar(p.slice(0, mitad + 1), 0.0042).slice(0, -1), ...simplificar(p.slice(mitad), 0.0042).slice(0, -1)];
  });
  const grande = Math.max(...formas.map(area));
  return { id, nombre: id === "250" ? "French Guiana" : f.properties.name, formas: formas.filter((p) => p.length >= 4 && (area(p) > 0.00022 || (area(p) === grande && p.length >= 3))) };
});

const xs = paises.flatMap((p) => p.formas.flat().map((q) => q[0]));
const ys = paises.flatMap((p) => p.formas.flat().map((q) => q[1]));
const alto = Math.max(...ys) - Math.min(...ys);
const [cx, cy] = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2];
const ESCALA = 10 / alto;
const salida = paises
  .filter((p) => p.formas.length)
  .map((p) => ({ ...p, formas: p.formas.map((f) => f.flatMap(([x, y]) => [Math.round((x - cx) * ESCALA * 100) / 100, Math.round((y - cy) * ESCALA * 100) / 100])) }));
const ruta = join(import.meta.dirname, "../src/data/mapa.json");
writeFileSync(ruta, JSON.stringify(salida));
console.log(`${salida.length} países, ${salida.reduce((a, p) => a + p.formas.reduce((b, f) => b + f.length / 2, 0), 0)} puntos, ancho ${((Math.max(...xs) - Math.min(...xs)) * ESCALA).toFixed(1)} x alto 10, ${(JSON.stringify(salida).length / 1024).toFixed(0)} KB`);
