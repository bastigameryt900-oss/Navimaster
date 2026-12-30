/**
 * Recorta un producto fotografiado sobre fondo blanco.
 *
 * El modelo que quita fondos se confunde con las fotos de supermercado: deja medio transparentes los envases
 * blancos y se queda con las cintas de color ("400 g", "Sabor original") que algunas tiendas pegan al lado.
 * Aquí el fondo se quita inundando de blanco desde los bordes, y de lo que queda se conserva solo el producto.
 * La máscara del modelo se usa como apoyo: evita que la inundación se coma un envase blanco y ayuda con las sombras.
 */
export type Recorte = { alfa: Uint8ClampedArray; /** De 0 a 1: qué tan limpia quedó la foto. */ nota: number; aviso: string[] };

type Zona = { area: number; x0: number; y0: number; x1: number; y1: number; alfa: number; borde: number; colores: Map<number, number> };

/** Rellena la envolvente convexa de la máscara: para bolsas y potes blancos cuyo borde se pierde en el fondo. */
function envolver(dentro: Uint8Array, w: number, h: number) {
  const puntos: [number, number][] = [];
  for (let y = 0; y < h; y++) {
    let [a, b] = [-1, -1];
    for (let x = 0; x < w; x++)
      if (dentro[y * w + x]) {
        if (a < 0) a = x;
        b = x;
      }
    if (a >= 0) puntos.push([a, y], [b, y]);
  }
  puntos.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const mitad = (ps: [number, number][]) => {
    const c: [number, number][] = [];
    for (const p of ps) {
      while (c.length > 1 && (c[c.length - 1][0] - c[c.length - 2][0]) * (p[1] - c[c.length - 2][1]) - (c[c.length - 1][1] - c[c.length - 2][1]) * (p[0] - c[c.length - 2][0]) <= 0) c.pop();
      c.push(p);
    }
    return c.slice(0, -1);
  };
  const casco = [...mitad(puntos), ...mitad([...puntos].reverse())];
  for (let y = 0; y < h; y++) {
    const cruces: number[] = [];
    casco.forEach(([x0, y0], i) => {
      const [x1, y1] = casco[(i + 1) % casco.length];
      if (y0 <= y !== y1 <= y) cruces.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
    });
    if (cruces.length) for (let x = Math.ceil(Math.min(...cruces)); x <= Math.max(...cruces); x++) dentro[y * w + x] = 1;
  }
}

/**
 * `rgb`: 3 bytes por píxel, ya aplanado sobre blanco. `modelo`: transparencia que propone el modelo, si hay.
 * `casco`: el envase es blanco y su borde no se distingue del fondo, así que se rellena su envolvente.
 */
export function recortar(rgb: Uint8Array, w: number, h: number, modelo?: Uint8Array, casco = false): Recorte {
  const n = w * h;
  const minimo = new Uint8Array(n);
  const croma = new Uint8Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 3) {
    const [r, g, b] = [rgb[j], rgb[j + 1], rgb[j + 2]];
    minimo[i] = Math.min(r, g, b);
    croma[i] = Math.max(r, g, b) - minimo[i];
  }
  const cree = (i: number) => (modelo ? modelo[i] : 128);

  // 1. Fondo: blanco conectado con el borde, y las sombras suaves que parten de él.
  const fondo = new Uint8Array(n);
  const cola = new Int32Array(n);
  let [lee, pone] = [0, 0];
  const entra = (i: number, desde: number) => {
    if (fondo[i]) return;
    const blanco = minimo[i] >= (casco ? 252 : 243) && croma[i] <= 9 && cree(i) < (modelo ? 150 : 255);
    const sombra = !casco && desde >= 0 && minimo[i] >= 196 && croma[i] <= 12 && Math.abs(minimo[i] - minimo[desde]) <= 3 && cree(i) < 90;
    if (blanco || sombra) {
      fondo[i] = 1;
      cola[pone++] = i;
    }
  };
  for (let x = 0; x < w; x++) {
    entra(x, -1);
    entra((h - 1) * w + x, -1);
  }
  for (let y = 0; y < h; y++) {
    entra(y * w, -1);
    entra(y * w + w - 1, -1);
  }
  const orilla = pone / (2 * (w + h));
  while (lee < pone) {
    const i = cola[lee++];
    const x = i % w;
    if (x > 0) entra(i - 1, i);
    if (x < w - 1) entra(i + 1, i);
    if (i >= w) entra(i - w, i);
    if (i < n - w) entra(i + w, i);
  }

  // 2. Zonas separadas entre sí por fondo.
  const cual = new Int32Array(n).fill(-1);
  const zonas: Zona[] = [];
  for (let s = 0; s < n; s++) {
    if (fondo[s] || cual[s] >= 0) continue;
    const z: Zona = { area: 0, x0: w, y0: h, x1: 0, y1: 0, alfa: 0, borde: 0, colores: new Map() };
    const id = zonas.push(z) - 1;
    [lee, pone] = [0, 0];
    cola[pone++] = s;
    cual[s] = id;
    while (lee < pone) {
      const i = cola[lee++];
      const [x, y] = [i % w, (i / w) | 0];
      z.area++;
      z.alfa += cree(i) / 255;
      if (x < z.x0) z.x0 = x;
      if (x > z.x1) z.x1 = x;
      if (y < z.y0) z.y0 = y;
      if (y > z.y1) z.y1 = y;
      if (x < 3 || y < 3 || x > w - 4 || y > h - 4) z.borde++;
      const c = ((rgb[i * 3] >> 5) << 6) | ((rgb[i * 3 + 1] >> 5) << 3) | (rgb[i * 3 + 2] >> 5);
      z.colores.set(c, (z.colores.get(c) ?? 0) + 1);
      const vecinos = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const v of vecinos)
        if (v >= 0 && v < n && !fondo[v] && cual[v] < 0) {
          cual[v] = id;
          cola[pone++] = v;
        }
    }
  }
  if (!zonas.length) return { alfa: new Uint8ClampedArray(n).fill(255), nota: 0, aviso: ["sin producto"] };

  // 3. Las cintas son rectángulos de color parejo a la derecha o abajo; el producto es lo demás.
  const parejo = (z: Zona) => [...z.colores.values()].sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0) / z.area;
  const esCinta = (z: Zona) => {
    const [zw, zh] = [z.x1 - z.x0 + 1, z.y1 - z.y0 + 1];
    if (z.x0 > w * 0.66 || z.y0 > h * 0.7) return true;
    const lado = z.x0 > w * 0.55 || z.y0 > h * 0.58 || z.x1 < w * 0.3 || z.y1 < h * 0.2;
    return lado && parejo(z) > 0.5 && z.area > zw * zh * 0.55;
  };
  const puntos = (z: Zona) => z.area * (0.35 + (0.65 * z.alfa) / z.area) * (esCinta(z) ? 0.1 : 1);
  const orden = zonas.map((z, i) => ({ z, i })).sort((a, b) => puntos(b.z) - puntos(a.z));
  const principal = orden[0];
  const queda = new Set([principal.i]);
  // Un pack de dos botellas son dos zonas parecidas: se quedan ambas.
  for (const { z, i } of orden.slice(1)) if (z.area > principal.z.area * 0.3 && !esCinta(z)) queda.add(i);

  // 4. Hoyos con fondo visible (el gatillo de un spray): solo si el modelo entendió bien la foto.
  const claro = principal.z.alfa / principal.z.area;
  const dentro = new Uint8Array(n);
  for (let i = 0; i < n; i++) dentro[i] = queda.has(cual[i]) && !(claro > 0.9 && minimo[i] >= 243 && croma[i] <= 9 && cree(i) < 12) ? 1 : 0;

  if (casco) envolver(dentro, w, h);

  // 5. Se come un píxel de orilla (trae el blanco del fondo mezclado) y se suaviza.
  const alfa = new Uint8ClampedArray(n);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!dentro[i]) continue;
      let suma = 0;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const [a, b] = [x + dx, y + dy];
          suma += a < 0 || b < 0 || a >= w || b >= h ? 1 : dentro[b * w + a];
        }
      alfa[i] = Math.max(0, Math.min(255, ((suma - 13) / 11) * 255));
    }

  const aviso: string[] = [];
  const tocaBorde = principal.z.borde / (principal.z.area ** 0.5 * 2);
  const cintas = zonas.filter((z, i) => !queda.has(i) && z.area > n * 0.004).length;
  if (orilla < 0.4) aviso.push("fondo no blanco");
  if (tocaBorde > 0.25) aviso.push("cortada");
  if (principal.z.area < n * 0.06) aviso.push("chica");
  if (cintas) aviso.push(`quitó ${cintas}`);
  const nota = Math.max(0, Math.min(1, orilla)) * (1 - Math.min(0.6, tocaBorde)) * (1 - Math.min(0.3, cintas * 0.08)) * (principal.z.area < n * 0.06 ? 0.4 : 1);
  return { alfa, nota, aviso };
}
