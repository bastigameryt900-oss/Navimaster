/** El modelo viaja ordenado por columnas y con diferencias, que se comprimen mucho mejor. Aquí vuelve a su forma. */
export function desempacar(b, info) {
  let u = b instanceof Uint8Array ? b : new Uint8Array(b);
  if (u.byteOffset % 4) u = new Uint8Array(u);
  if (!info?.columnas) return u;
  const abre = (en, n, paso) => { const t = u.slice(en, en + n * paso); for (let c = 0; c < paso; c++) for (let i = 0, a = 0, de = c * n; i < n; i++) u[en + i * paso + c] = a = (a + t[de + i]) & 255; };
  for (const { puntos: [en, n], caras: [ei, ni, bi] } of info.cosas) { abre(en, n, 20); abre(ei, ni, bi); }
  return u;
}
/** Lo contrario: lo usa construir.mjs. */
export function empacar(b, info) {
  const o = new Uint8Array(b), cierra = (en, n, paso) => { const t = o.slice(en, en + n * paso); for (let c = 0; c < paso; c++) for (let i = 0, a = 0; i < n; i++) { const v = t[i * paso + c]; o[en + c * n + i] = (v - a) & 255; a = v; } };
  for (const { puntos: [en, n], caras: [ei, ni, bi] } of info.cosas) { cierra(en, n, 20); cierra(ei, ni, bi); }
  return o;
}
