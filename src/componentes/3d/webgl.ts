/** Aparte de `utiles` a propósito: decidir si hay 3D no debe obligar a bajar three.js. */
let soporte: boolean | null = null;
export function hayWebGL(): boolean {
  if (soporte !== null) return soporte;
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    soporte = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    soporte = false;
  }
  return soporte;
}
