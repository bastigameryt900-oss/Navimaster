/** Lo que se ve un instante mientras el navegador lee la dirección. */
export function Esqueleto({ titulo }: { titulo: string }) {
  return (
    <>
      <section className="bg-campo pb-4 pt-2 text-sobre-campo">
        <div className="envoltura">
          <p className="cartel mb-3 text-[clamp(2.9rem,14vw,4.600rem)]">{titulo}</p>
          <div className="h-14 max-w-2xl rounded-lg bg-white shadow-[0_0_0_2.5px_#111311]" />
        </div>
      </section>
      <div className="envoltura min-h-[80dvh] pt-24">
        <div className="repisa -mx-4 md:mx-0">{Array.from({ length: 10 }, (_, i) => <div key={i}><div className="nicho" /><div className="canto" /></div>)}</div>
      </div>
    </>
  );
}
