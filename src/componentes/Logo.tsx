/** "precio" impreso y "justo" en la etiqueta. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[5px] text-[1.42rem] font-black leading-none tracking-[-0.03em] [font-stretch:76%] ${className}`}>
      precio
      <span className="relative -rotate-3 rounded-[3px] px-[7px] pb-[5px] pt-[3px]" style={{ background: "var(--marca-fondo)", color: "var(--marca-texto)" }}>justo</span>
    </span>
  );
}
