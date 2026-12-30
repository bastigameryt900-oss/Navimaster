/**
 * Lector de códigos de barras EAN-13 (y UPC-A, que es lo mismo con un cero adelante).
 * Los iPhone no traen uno en el navegador, así que va uno propio: mira varias líneas de la imagen de la
 * cámara y solo acepta un número si el dígito de control calza.
 */
const L = ["3211", "2221", "2122", "1411", "1132", "1231", "1114", "1312", "1213", "3112"].map((p) => [...p].map(Number));
const G = L.map((p) => [...p].reverse());
const PRIMERO = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

export function digitoOk(ean: string): boolean {
  if (!/^(\d{8}|\d{12,14})$/.test(ean)) return false;
  const suma = [...ean.slice(0, -1)].reverse().reduce((a, d, i) => a + Number(d) * (i % 2 ? 1 : 3), 0);
  return (10 - (suma % 10)) % 10 === Number(ean.at(-1));
}

const enBits = (anchos: number[], empieza: 0 | 1) => anchos.map((w, i) => String((i + empieza) % 2).repeat(w)).join("");

/** El dibujo del código, como tira de 0 (espacio) y 1 (barra). */
export function barras(ean: string): string | null {
  const d = [...ean].map(Number);
  if (ean.length === 13)
    return `101${d.slice(1, 7).map((n, i) => enBits(PRIMERO[d[0]][i] === "L" ? L[n] : G[n], 0)).join("")}01010${d.slice(7).map((n) => enBits(L[n], 1)).join("")}101`;
  if (ean.length === 8) return `101${d.slice(0, 4).map((n) => enBits(L[n], 0)).join("")}01010${d.slice(4).map((n) => enBits(L[n], 1)).join("")}101`;
  return null;
}

/** Compara cuatro anchos medidos con los patrones: menor es mejor. */
function mejorPatron(anchos: number[], patrones: number[][]): { d: number; error: number } {
  const total = anchos.reduce((a, b) => a + b, 0);
  let [d, error] = [-1, Infinity];
  patrones.forEach((p, i) => {
    const e = p.reduce((s, m, j) => s + Math.abs((anchos[j] / total) * 7 - m), 0);
    if (e < error) [d, error] = [i, e];
  });
  return { d, error };
}

/** Lee una línea de brillos (0 a 255). */
export function leerLinea(brillo: ArrayLike<number>): string | null {
  const n = brillo.length;
  // Umbral local: aguanta sombras y reflejos a lo largo del código.
  const ventana = Math.max(8, Math.round(n / 14));
  const suma = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) suma[i + 1] = suma[i] + brillo[i];
  const cortes: number[] = [];
  let oscuro = false;
  let anterior = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = [Math.max(0, i - ventana), Math.min(n, i + ventana + 1)];
    const dif = brillo[i] - ((suma[b] - suma[a]) / (b - a) - 4);
    const ahora = dif < 0;
    if (ahora !== oscuro) {
      // Interpola el cruce para medir barras de menos de dos píxeles.
      cortes.push(i === 0 ? 0 : i - Math.min(1, Math.abs(dif) / (Math.abs(dif) + Math.abs(anterior) || 1)));
      oscuro = ahora;
    }
    anterior = dif;
  }
  const anchos = cortes.slice(1).map((c, i) => c - cortes[i]);
  // Los tramos pares son barras (el primero empieza en oscuro).
  for (let s = 0; s + 59 <= anchos.length; s += 2) {
    const [a, b, c] = [anchos[s], anchos[s + 1], anchos[s + 2]];
    const m = (a + b + c) / 3;
    if (Math.max(a, b, c) > m * 1.6 || Math.min(a, b, c) < m * 0.45) continue;
    const total = anchos.slice(s, s + 59).reduce((x, y) => x + y, 0);
    if (Math.abs(total / 95 - m) > m * 0.4) continue;
    let digitos = "";
    let paridad = "";
    let error = 0;
    for (let k = 0; k < 6; k++) {
      const x = anchos.slice(s + 3 + k * 4, s + 7 + k * 4);
      const [l, g] = [mejorPatron(x, L), mejorPatron(x, G)];
      const usa = l.error <= g.error ? l : g;
      paridad += usa === l ? "L" : "G";
      digitos += usa.d;
      error += usa.error;
    }
    for (let k = 0; k < 6; k++) {
      const r = mejorPatron(anchos.slice(s + 32 + k * 4, s + 36 + k * 4), L);
      digitos += r.d;
      error += r.error;
    }
    const primero = PRIMERO.indexOf(paridad);
    if (primero < 0 || error / 12 > 0.95) continue;
    const ean = `${primero}${digitos}`;
    if (digitoOk(ean)) return ean;
  }
  return null;
}

/** Prueba líneas desde el centro hacia afuera, en los dos sentidos. */
export function leerImagen(datos: Uint8ClampedArray, ancho: number, alto: number): string | null {
  const linea = new Float32Array(ancho);
  for (let k = 0; k < 15; k++) {
    const y = Math.round(alto / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (alto / 18));
    if (y < 1 || y >= alto - 1) continue;
    for (let x = 0; x < ancho; x++) {
      let v = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const i = ((y + dy) * ancho + x) * 4;
        v += datos[i] * 0.3 + datos[i + 1] * 0.59 + datos[i + 2] * 0.11;
      }
      linea[x] = v / 3;
    }
    const r = leerLinea(linea) ?? leerLinea(Float32Array.from(linea).reverse());
    if (r) return r;
  }
  return null;
}
