import type { PaisId } from "@/lib/tipos";

/** Banderas dibujadas a mano: los emoji de bandera no se ven en Windows. */
const DIBUJOS: Record<PaisId, React.ReactNode> = {
  cl: <><path fill="#fff" d="M0 0h30v10H0z" /><path fill="#d52b1e" d="M0 10h30v10H0z" /><path fill="#0039a6" d="M0 0h10v10H0z" /><path fill="#fff" d="m5 2.200.65 2h2.100L6.050 5.400l.65 2L5 6.200 3.300 7.400l.65-2L2.250 4.200h2.100z" /></>,
  ar: <><path fill="#74acdf" d="M0 0h30v20H0z" /><path fill="#fff" d="M0 6.670h30v6.660H0z" /><circle cx="15" cy="10" r="2.100" fill="#f6b40e" /></>,
  pe: <><path fill="#d91023" d="M0 0h30v20H0z" /><path fill="#fff" d="M10 0h10v20H10z" /></>,
  co: <><path fill="#fcd116" d="M0 0h30v10H0z" /><path fill="#003893" d="M0 10h30v5H0z" /><path fill="#ce1126" d="M0 15h30v5H0z" /></>,
  cr: <><path fill="#002b7f" d="M0 0h30v20H0z" /><path fill="#fff" d="M0 3.330h30v13.340H0z" /><path fill="#ce1126" d="M0 6.670h30v6.660H0z" /></>,
};

export function Bandera({ pais, ancho = 24 }: { pais: PaisId; ancho?: number }) {
  return (
    <svg viewBox="0 0 30 20" width={ancho} height={(ancho * 2) / 3} aria-hidden="true" className="shrink-0 rounded-[2px]" style={{ boxShadow: "0 0 0 1px rgb(0 0 0 / .16)" }}>
      {DIBUJOS[pais]}
    </svg>
  );
}
