/**
 * Reemplazo de src/componentes/3d/imagen.ts. Dentro del marco, una imagen cargada por dirección puede contar
 * como ajena y bloquear el canvas; leída como archivo es siempre propia.
 */
async function decodificar(direccion: string) {
  const img = new Image();
  img.src = direccion;
  await img.decode();
  return img;
}

export async function cargarImagen(ruta: string): Promise<HTMLImageElement> {
  if (ruta.startsWith("data:")) return decodificar(ruta);
  const r = await fetch(ruta);
  if (!r.ok) throw new Error(`No se pudo leer ${ruta}`);
  const direccion = URL.createObjectURL(await r.blob());
  return decodificar(direccion).finally(() => URL.revokeObjectURL(direccion));
}
