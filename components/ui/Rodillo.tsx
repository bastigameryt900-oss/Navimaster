/** Número que rueda como un cuentakilómetros cada vez que cambia. */
export function Rodillo({ texto, className = "" }: { texto: string; className?: string }) {
  const letras = [...texto];
  return (
    <span className={`rodillo ${className}`}>
      <span className="sr-only">{texto}</span>
      <span aria-hidden="true">
        {letras.map((c, i) => {
          // Las claves cuentan desde la derecha: las unidades siguen siendo las unidades.
          const clave = letras.length - i;
          return /\d/.test(c) ? (
            <span key={clave} className="rodillo-cifra">
              <span style={{ transform: `translateY(${-Number(c) * 10}%)` }}>
                {"0123456789".split("").map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={clave}>{c === " " || c === "\u00a0" ? "\u00a0" : c}</span>
          );
        })}
      </span>
    </span>
  );
}
