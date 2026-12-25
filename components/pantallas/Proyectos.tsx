/* eslint-disable @next/next/no-img-element -- La web se exporta estática: no hay servidor que optimice imágenes. */
"use client";

import { proyectos } from "@/lib/catalogo";
import { recurso } from "@/lib/recursos";
import { BotDemo } from "../BotDemo";
import { useNavegacion } from "../Navegacion";
import { Dispositivos, EnlaceWeb, Resena } from "../Proyecto";
import { Boton, claseBoton } from "../ui/Boton";
import { Adelante, Externo } from "../ui/Iconos";

export function Proyectos() {
  const { ir } = useNavegacion();
  return (
    <>
      <div className="contenido pantalla">
        <h1 className="titulo-pantalla">Proyectos</h1>
        <p className="entradilla">Sitios reales, hechos para clientes reales. Entra a verlos funcionando.</p>
      </div>
      {proyectos.map((p, i) => (
        <article key={p.id} className="proyecto contenido" aria-labelledby={`proyecto-${p.id}`}>
          <Dispositivos ancha={p.ancha} movil={p.movil} prioridad={i === 0} />
          <div className="proyecto-texto">
            <h2 id={`proyecto-${p.id}`}>{p.nombre}</h2>
            <p>{p.descripcion}</p>
            <Resena resena={p.resena} />
            <div className="fila-botones">
              <EnlaceWeb url={p.url} className={claseBoton("tinta")}>
                <span className="boton-texto">
                  Visitar sitio <Externo />
                </span>
              </EnlaceWeb>
              <Boton aspecto="linea" onClick={() => ir({ pantalla: "servicio", id: "web" })}>
                Quiero una página así
              </Boton>
            </div>
          </div>
          <ul className="detalles carrusel">
            {p.detalles.map((d) => (
              <li key={d.url}>
                <EnlaceWeb url={d.url} className="detalle">
                  <img src={recurso(d.src)} width={d.ancho} height={d.alto} alt="" loading="lazy" decoding="async" draggable={false} />
                  <span>
                    {d.nombre} <Externo />
                  </span>
                </EnlaceWeb>
              </li>
            ))}
          </ul>
        </article>
      ))}
      <section className="banda">
        <div className="contenido demo">
          <div>
            <h2>Aurora Bot, en vivo</h2>
            <p>Un bot de muestra para que veas cómo responde uno hecho por nosotros. Toca un comando.</p>
            <Boton aspecto="linea" icono={<Adelante />} onClick={() => ir({ pantalla: "servicio", id: "bots" })}>
              Ver bots de Discord
            </Boton>
          </div>
          <BotDemo />
        </div>
      </section>
    </>
  );
}
