"use client";

import { useRef } from "react";
import { estudio, proyectos, servicios } from "@/lib/catalogo";
import { Carrusel } from "../Carrusel";
import { BotonWhatsApp, Contacto } from "../Contacto";
import { useNavegacion } from "../Navegacion";
import { Proceso } from "../Proceso";
import { Dispositivos, Resena } from "../Proyecto";
import { Puerta } from "../Puerta";
import { TarjetaServicio } from "../TarjetaServicio";
import { Boton } from "../ui/Boton";
import { Adelante, Mas } from "../ui/Iconos";
import { VideoPromo } from "../VideoPromo";

/** El titular de la web, con cada palabra lista para salir por su horizonte. */
function Titular({ texto }: { texto: string }) {
  return (
    <h1 aria-label={texto}>
      {texto.split(" ").map((p, i) => (
        <span key={i} aria-hidden="true">
          <span style={{ "--i": i } as React.CSSProperties}>{p}</span>{" "}
        </span>
      ))}
    </h1>
  );
}

export function Inicio({ activa }: { activa: boolean }) {
  const { ir } = useNavegacion();
  const hueco = useRef<HTMLDivElement>(null);
  const [destacado] = proyectos;
  return (
    <>
      <section className="portada">
        <Puerta activa={activa} hueco={hueco} />
        <div className="contenido portada-texto">
          <Titular texto={estudio.titular} />
          <p>{estudio.entrada.split(". ")[0]}.</p>
        </div>
        <div ref={hueco} className="portada-hueco" />
        <div className="contenido portada-pie">
          <Boton onClick={() => ir({ pantalla: "cotizar" })}>Cotizar proyecto</Boton>
          <BotonWhatsApp>WhatsApp</BotonWhatsApp>
        </div>
      </section>

      <div className="contenido">
        <Carrusel titulo="Servicios y precios">
          {servicios.map((s, i) => (
            <li key={s.id}>
              <TarjetaServicio servicio={s} prioridad={i < 2} />
            </li>
          ))}
        </Carrusel>
      </div>

      <section className="banda">
        <div className="contenido destacado">
          <div>
            <h2>Sitios reales, hechos para clientes reales</h2>
            <Resena resena={destacado.resena} />
            <Boton aspecto="linea" icono={<Adelante />} onClick={() => ir({ pantalla: "proyectos" })}>
              Ver proyectos
            </Boton>
          </div>
          <Dispositivos ancha={destacado.ancha} movil={destacado.movil} />
        </div>
      </section>

      <div className="contenido">
        <Proceso />
      </div>

      <section className="tinta-banda">
        <div className="contenido">
          <div className="presentacion">
            <h2>¿Por qué Aurora Studios?</h2>
            <p>{estudio.presentacion}</p>
          </div>
          <VideoPromo activa={activa} />
          <div>
            <h3>Lo que acordamos contigo antes de empezar</h3>
            <ul className="compromisos">
              {estudio.compromisos.map((c) => (
                <li key={c.titulo}>
                  <h4>{c.titulo}</h4>
                  <p>{c.texto}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="contenido">
        <section className="seccion preguntas" id="preguntas">
          <h2>Preguntas frecuentes</h2>
          <div>
            {estudio.preguntas.map((q) => (
              <details key={q.pregunta} name="preguntas">
                <summary>
                  {q.pregunta}
                  <span aria-hidden="true">
                    <Mas />
                  </span>
                </summary>
                {q.respuesta.map((r) => (
                  <p key={r}>{r}</p>
                ))}
              </details>
            ))}
          </div>
        </section>
      </div>

      <Contacto />
    </>
  );
}
