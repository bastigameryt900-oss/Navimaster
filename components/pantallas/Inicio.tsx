"use client";

import { useRef, useState } from "react";
import { conPrecios, estudio, proyectos, servicios } from "@/lib/catalogo";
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
import { Cajon, turno } from "../ui/Cajon";
import { Adelante } from "../ui/Iconos";
import { Letras } from "../ui/Letras";
import { VideoPromo } from "../VideoPromo";

const COMPROMISOS: Mundo[] = ["amarillo", "rojo", "celeste", "verde"];
const PREGUNTAS: Mundo[] = ["azul", "naranja", "rojo", "verde", "amarillo"];

export function Inicio({ activa }: { activa: boolean }) {
  const { ir } = useNavegacion();
  const hueco = useRef<HTMLDivElement>(null);
  const [pregunta, setPregunta] = useState<number>();
  const [destacado] = proyectos;
  return (
    <>
      <section className="portada">
        <Anillo activa={activa} hueco={hueco} />
        <div ref={hueco} className="portada-hueco" />
        <div className="contenido portada-texto">
          <h1 className="letras" aria-label={estudio.titular}>
            <Letras texto={estudio.titular} />
          </h1>
          <p>{estudio.entrada.split(". ")[0]}.</p>
        </div>
        <div className="contenido portada-pie">
          <Boton className="reluce" onClick={() => ir({ pantalla: "cotizar" })}>
            Cotizar proyecto
          </Boton>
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
        <div className="cajones">
          {estudio.preguntas.map((q, i) => (
            <Cajon
              key={q.pregunta}
              id={`respuesta-${i + 1}`}
              mundo={PREGUNTAS[i % PREGUNTAS.length]}
              titulo={q.pregunta}
              abierto={pregunta === i}
              alTocar={() => setPregunta(pregunta === i ? undefined : i)}
            >
              {q.respuesta.map((r, n) => (
                <p key={r} className="dobla" style={turno(n)}>
                  {conPrecios(r)}
                </p>
              ))}
            </Cajon>
          ))}
        </div>
      </section>

      <Contacto />
    </>
  );
}
