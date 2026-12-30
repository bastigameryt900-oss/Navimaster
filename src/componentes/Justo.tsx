/** Justo, el ayudante: una etiqueta de precio con cara. */
export function Justo({ tamano = 40, estado = "quieto", contorno = false }: { tamano?: number; estado?: "quieto" | "pensando" | "contento"; contorno?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" width={tamano} height={tamano} aria-hidden="true" focusable="false" className="shrink-0 overflow-visible">
      <g transform="rotate(-6 32 32)">
        <path d="M13 17.500 32 5l19 12.500V56a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3z" fill="#ffd60a" stroke={contorno ? "#111311" : "none"} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="32" cy="16.500" r="3.600" fill={contorno ? "#111311" : "#e3b900"} />
        <g style={{ transformBox: "fill-box", transformOrigin: "50% 50%", animation: "parpadeo 4.600s infinite" }}>
          <g transform={estado === "pensando" ? "translate(2.500 -3)" : undefined} style={{ transition: "transform 240ms" }}>
            <ellipse cx="24" cy="33" rx="4" ry="5.200" fill="#111311" />
            <ellipse cx="40" cy="33" rx="4" ry="5.200" fill="#111311" />
            <circle cx="25.400" cy="31" r="1.400" fill="#fff" />
            <circle cx="41.400" cy="31" r="1.400" fill="#fff" />
          </g>
        </g>
        {estado === "pensando" ? (
          <g fill="#111311">
            {[24, 28.500, 33, 37.500].map((x, i) => (
              <rect key={x} x={x} y="43" width="2.600" height="9" style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animation: `pensar 900ms ${i * 130}ms infinite` }} />
            ))}
          </g>
        ) : (
          <path d={estado === "contento" ? "M24 43.500c2.200 6.500 13.800 6.500 16 0z" : "M25.500 45c2.600 3.600 10.400 3.600 13 0"} fill={estado === "contento" ? "#111311" : "none"} stroke="#111311" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </g>
    </svg>
  );
}
