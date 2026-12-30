import { barras } from "@/lib/ean13";

/** Dibuja el código de barras real del producto (EAN-13 o EAN-8), igual que en el envase. */
export function CodigoBarras({ ean, alto = 34, className }: { ean: string; alto?: number; className?: string }) {
  const codigo = barras(ean.length > 8 ? ean.padStart(13, "0") : ean.padStart(8, "0"));
  if (!codigo) return null;
  const tramos: { x: number; w: number }[] = [];
  for (let i = 0; i < codigo.length; i++) {
    if (codigo[i] !== "1") continue;
    const ultimo = tramos.at(-1);
    if (ultimo && ultimo.x + ultimo.w === i) ultimo.w++;
    else tramos.push({ x: i, w: 1 });
  }
  return (
    <svg viewBox={`0 0 ${codigo.length} ${alto}`} role="img" aria-label={`Código de barras ${ean}`} className={className} preserveAspectRatio="none">
      {tramos.map((t) => <rect key={t.x} x={t.x} width={t.w} height={alto} fill="currentColor" />)}
    </svg>
  );
}
