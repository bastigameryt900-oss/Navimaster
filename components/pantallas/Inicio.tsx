"use client";

import { useRef, type CSSProperties } from "react";
import { estudio, proyectos, servicios } from "@/lib/catalogo";
import type { Mundo } from "@/lib/paleta";
import { Anillo } from "../Anillo";
import { Carrusel } from "../Carrusel";
import { BotonWhatsApp, Contacto } from "../Contacto";
import { useNavegacion } from "../Navegacion";
import { Proceso } from "../Proceso";
import { Dispositivos, Resena } from "../Proyecto";
import { TarjetaServicio } from "../TarjetaServicio";
import { Banda } from "../ui/Bloque";
import { Boton } from "../ui/Boton";
import { Adelante, Mas } from "../ui/Iconos";
import { VideoPromo } from "../VideoPromo";

const COMPROMISOS: Mundo[] = ["amarillo", "rojo", "celeste", "verde"];
const PREGUNTAS: Mundo[] = ["azul", "naranja", "rojo", "verde", "amarillo"];

/** El titular de la web: cada letra se levanta en su turno. */
function Titular({ texto }: { texto: string }) {
  let n = 0;
  return (
    <h1 aria-label={texto}>
      {texto.split(" ").map((palabra, i) => (
        <span key={i} aria-hidden="true">
          {[...palabra].map((letra) => (
            <i key={n} style={{ "--i": n++ } as CSSProperties}>
              {letra}
            </i>
          ))}{" "}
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
        <Anillo activa={activa} hueco={hueco} />
        <div ref={hueco} className="portada-hueco" />
        <div className="contenido portada-texto">
          <Titular texto={estudio.titular} />
          <p>{estudio.entrada.split(". ")[0]}.</p>
        </div>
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

      <Banda mundo="celeste">
        <div className="contenido destacado">
          <div>
            <h2>Sitios reales, hechos para clientes reales</h2>
            <Resena resena={destacado.resena} />
            <Boton icono={<Adelante />} onClick={() => ir({ pantalla: "proyectos" })}>
              Ver proyectos
            </Boton>
          </div>
          <Dispositivos ancha={destacado.ancha} movil={destacado.movil} />
        </div>
      </Banda>

      <Proceso />

      <section className="contenido seccion porque">
        <div className="presentacion">
          <h2>¿Por qué Aurora Studios?</h2>
          <p>{estudio.presentacion}</p>
        </div>
        <VideoPromo activa={activa} />
        <div>
          <h3>Lo que acordamos contigo antes de empezar</h3>
          <ul className="compromisos">
            {estudio.compromisos.map((c, i) => (
              <li key={c.titulo} className="gajo" data-mundo={COMPROMISOS[i % COMPROMISOS.length]}>
                <h4>{c.titulo}</h4>
                <p>{c.texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="contenido seccion preguntas" id="preguntas">
        <h2>Preguntas frecuentes</h2>
        <div>
          {estudio.preguntas.map((q, i) => (
            <details key={q.pregunta} name="preguntas" className="gajo" data-mundo={PREGUNTAS[i % PREGUNTAS.length]}>
              <summary>
                {q.pregunta}
                <span className="gajo" aria-hidden="true">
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

      <Contacto />
    </>
  );
}
