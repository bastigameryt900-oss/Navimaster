/** Carga una imagen propia y la deja lista para dibujarla en un canvas. */
export async function cargarImagen(ruta: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = "async";
  img.src = ruta;
  await img.decode();
  return img;
}
