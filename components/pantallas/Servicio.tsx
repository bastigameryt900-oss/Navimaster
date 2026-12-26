"use client";

import { useEffect, useRef, useState } from "react";
import { avisar } from "@/lib/avisos";
import { mundo, pesos, porUnidad, proyectos, servicioPorId, servicios, type Servicio as Datos } from "@/lib/catalogo";
import { agregar, useCotizacion } from "@/lib/cotizacion";
import { ponerBorde } from "@/lib/luz";
import { marca } from "@/lib/marca";
import { volarACotizar } from "@/lib/movimiento";
import { compartir } from "@/lib/nativo";
import { recurso } from "@/lib/recursos";
import { abrirVideo } from "@/lib/video";
import { preguntaPor } from "@/lib/whatsapp";
import { BotDemo } from "../BotDemo";
import { Carrusel } from "../Carrusel";
import { BotonWhatsApp } from "../Contacto";
import { useNavegacion } from "../Navegacion";
import { Dispositivos } from "../Proyecto";
import { TarjetaServicio } from "../TarjetaServicio";
import { Banda } from "../ui/Bloque";
import { Boton, BotonIcono } from "../ui/Boton";
import { Cantidad } from "../ui/Cantidad";
import { Escena } from "../ui/Escena";
import { FilaPrecio } from "../ui/FilaPrecio";
import { Grada } from "../ui/Grada";
import { Adelante, Atras, Compartir, Listo, Reproducir } from "../ui/Iconos";
import { Rodillo } from "../ui/Rodillo";

export function Servicio({ id }: { id: string }) {
  const { ir } = useNavegacion();
  const servicio = servicioPorId(id);
  if (!servicio)
    return (
      <div className="contenido vacio">
        <h1>Este servicio ya no está</h1>
        <p>Puede que haya cambiado de nombre.</p>
        <Boton onClick={() => ir({ pantalla: "servicios" })}>Ver servicios</Boton>
      </div>
    );
  return <Ficha key={id} servicio={servicio} />;
}

function Ficha({ servicio }: { servicio: Datos }) {
  const { volver, ir } = useNavegacion();
  const { lineas } = useCotizacion();
  const { opciones } = servicio;
  const [elegida, setElegida] = useState(opciones[0]?.id ?? servicio.id);
  const [cantidad, setCantidad] = useState(1);
  const [volando, setVolando] = useState(false);
  const [pegada, setPegada] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const opcion = opciones.find((o) => o.id === elegida);
  const dentro = lineas.some((l) => l.id === elegida);
  const cambia = !porUnidad(servicio) && lineas.some((l) => l.servicio.id === servicio.id);

  // Mientras la escena está bajo la hora del teléfono, manda su color; al bajar, el de la página.
  useEffect(() => {
    const escena = caja.current!.querySelector<HTMLElement>(".ficha-escena")!;
    let asoma = false;
    // Con el teléfono acostado y en tabletas la escena ocupa media pantalla: la hora queda sobre la página.
    const pintar = () => {
      ponerBorde("arriba", escena, asoma && escena.offsetWidth >= innerWidth ? mundo(servicio) : undefined);
    };
    const o = new IntersectionObserver(
      ([e]) => {
        asoma = e.isIntersecting;
        setPegada(!asoma);
        pintar();
      },
      { root: document, rootMargin: "-7% 0px 0px" },
    );
    o.observe(escena);
    addEventListener("resize", pintar);
    return () => {
      o.disconnect();
      removeEventListener("resize", pintar);
      ponerBorde("arriba", escena);
    };
  }, [servicio]);

  async function sumar() {
    if (volando) return;
    if (dentro) return ir({ pantalla: "cotizar" });
    agregar(elegida, cantidad);
    setVolando(true);
    await volarACotizar(caja.current?.querySelector<HTMLElement>("[data-escena]") ?? null, recurso(`/media/${servicio.id}.webp`));
    setVolando(false);
    setCantidad(1);
  }

  async function mandar() {
    const url = `${marca.web}/#svc-${servicio.id === "medida" ? "custom" : servicio.id}`;
    const aviso = await compartir({ titulo: `${servicio.nombre} · ${marca.nombre}`, url });
    if (aviso) avisar(aviso);
  }

  const [web] = proyectos;
  return (
    <>
      <div className="ficha" ref={caja} data-mundo={mundo(servicio)}>
        <div className="ficha-escena">
          <Escena servicio={servicio} prioridad />
        </div>
        <div className="ficha-barra" data-pegada={pegada}>
          <BotonIcono nombre="Volver" onClick={volver}>
            <Atras />
          </BotonIcono>
          <BotonIcono nombre="Compartir" onClick={mandar}>
            <Compartir />
          </BotonIcono>
        </div>
        <div className="ficha-datos">
          <Grada desde={6} />
          <h1>{servicio.nombre}</h1>
          {servicio.gancho && <p className="ficha-gancho">{servicio.gancho}</p>}
          <p className="ficha-descripcion">{servicio.descripcion}</p>
          <Boton aspecto="suave" antes={<Reproducir />} onClick={() => abrirVideo("servicios", servicio.id)}>
            Ver explicación
          </Boton>

          {opciones.length > 0 ? (
            <fieldset className="filas-precio">
              <legend className="sr-only">Opciones y precios</legend>
              {opciones.map((o) => (
                <FilaPrecio key={o.id} tipo="radio" grupo="opcion" nombre={o.nombre} precio={o.precio} elegida={o.id === elegida} alCambiar={() => setElegida(o.id)} />
              ))}
            </fieldset>
          ) : (
            <p className="ficha-alcance">
              Precio: <b>{servicio.precioTexto?.toLowerCase()}</b>
            </p>
          )}

          <div className="dock">
            {opcion && porUnidad(servicio) && !dentro && <Cantidad valor={cantidad} de={`${servicio.nombre} (${opcion.nombre})`} alCambiar={setCantidad} />}
            <Boton className="ancho reluce" onClick={sumar}>
              {dentro && !volando ? (
                <span className="entra" key="dentro">
                  Ver mi cotización <Adelante />
                </span>
              ) : (
                <span className="entra" key="fuera">
                  {/* Al lado de la cantidad no cabe la frase entera. */}
                  {porUnidad(servicio) ? "Agregar" : cambia && !volando ? "Cambiar en mi cotización" : "Agregar a mi cotización"}
                  {opcion && <Rodillo texto={pesos(opcion.precio * cantidad)} />}
                </span>
              )}
            </Boton>
          </div>

          {servicio.incluye.length > 0 && (
            <ul className="incluye" aria-label="Incluye">
              {servicio.incluye.map((t, i) => (
                <li key={t} style={{ "--i": i } as React.CSSProperties}>
                  <span className="gajo">
                    <Listo />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          )}
          {servicio.beneficio && <p className="ficha-beneficio">{servicio.beneficio}</p>}
          <BotonWhatsApp mensaje={preguntaPor(servicio)}>Preguntar por WhatsApp</BotonWhatsApp>
        </div>
      </div>

      {servicio.id === "bots" && (
        <section className="contenido seccion demo" id="demo">
          <div>
            <h2>Aurora Bot, en vivo</h2>
            <p>No es un proyecto de cliente: es un bot de muestra. Elige un comando y contesta con los servicios, precios y contacto reales del estudio.</p>
          </div>
          <BotDemo />
        </section>
      )}
      {servicio.id === "web" && (
        <Banda mundo="celeste">
          <div className="contenido destacado">
            <div>
              <h2>Mira páginas que ya hicimos</h2>
              <p>{web.descripcion}</p>
              <Boton icono={<Adelante />} onClick={() => ir({ pantalla: "proyectos" })}>
                Ver proyectos reales
              </Boton>
            </div>
            <Dispositivos ancha={web.ancha} movil={web.movil} />
          </div>
        </Banda>
      )}
      <div className="contenido con-dock">
        <Carrusel titulo="Otros servicios">
          {servicios
            .filter((s) => s.id !== servicio.id)
            .map((s) => (
              <li key={s.id}>
                <TarjetaServicio servicio={s} />
              </li>
            ))}
        </Carrusel>
      </div>
    </>
  );
}
