"use client";

import { useEffect, useRef, useState } from "react";
import { desde, estudio, pesos, servicios } from "@/lib/catalogo";
import { abrirApp, vibrar } from "@/lib/nativo";
import { enlaceWhatsApp } from "@/lib/whatsapp";
import { Enlace } from "./Navegacion";
import { Marca } from "./ui/Iconos";

const ORDENES = ["servicios", "precios", "contacto"] as const;
type Orden = (typeof ORDENES)[number];
type Mensaje = { id: number; de: "tu" | "bot"; orden?: Orden };

function Respuesta({ orden }: { orden?: Orden }) {
  if (orden === "servicios")
    return (
      <>
        Esto es lo que hacemos:
        <ul>
          {servicios.map((s) => (
            <li key={s.id}>
              <Enlace a={{ pantalla: "servicio", id: s.id }}>{s.nombre}</Enlace>
            </li>
          ))}
        </ul>
      </>
    );
  if (orden === "precios")
    return (
      <>
        Precios publicados, en pesos chilenos:
        <ul>
          {servicios.map((s) => (
            <li key={s.id}>
              {s.nombre}: {s.opciones.length ? `desde ${pesos(desde(s))}` : s.precioTexto?.toLowerCase()}
            </li>
          ))}
        </ul>
      </>
    );
  if (orden === "contacto")
    return (
      <>
        Escríbenos y te respondemos con una cotización clara:
        <ul>
          <li>
            <a href={enlaceWhatsApp()} onClick={(e) => (e.preventDefault(), abrirApp(enlaceWhatsApp()))}>
              WhatsApp {estudio.whatsappVisible}
            </a>
          </li>
          <li>
            <a href={estudio.instagram} onClick={(e) => (e.preventDefault(), abrirApp(estudio.instagram))}>
              Instagram @{new URL(estudio.instagram).pathname.slice(1)}
            </a>
          </li>
        </ul>
      </>
    );
  return estudio.bot.saludo;
}

/** El mismo bot de muestra de la web: contesta con los servicios, precios y contacto reales. */
export function BotDemo() {
  const [mensajes, setMensajes] = useState<Mensaje[]>([{ id: 0, de: "bot" }]);
  const [escribe, setEscribe] = useState(false);
  const hilo = useRef<HTMLDivElement>(null);
  const reloj = useRef(0);

  useEffect(() => {
    const el = hilo.current!;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [mensajes, escribe]);
  useEffect(() => () => clearTimeout(reloj.current), []);

  function pedir(orden: Orden) {
    if (escribe) return;
    setMensajes((m) => [...m.slice(-8), { id: m.at(-1)!.id + 1, de: "tu", orden }]);
    setEscribe(true);
    reloj.current = window.setTimeout(() => {
      setEscribe(false);
      vibrar("suave");
      setMensajes((m) => [...m, { id: m.at(-1)!.id + 1, de: "bot", orden }]);
    }, 750);
  }

  return (
    <div className="chat">
      <div className="chat-cabeza">
        <b aria-hidden="true">#</b> cotizaciones <small>Demo</small>
      </div>
      <div ref={hilo} className="chat-hilo" role="log" aria-live="polite" aria-label="Conversación con Aurora Bot" tabIndex={0}>
        {mensajes.map(({ id, de, orden }) =>
          de === "tu" ? (
            <p key={id} className="chat-orden">
              <span className="sr-only">Tú: </span>Usaste <b>/{orden}</b>
            </p>
          ) : (
            <div key={id} className="chat-mensaje">
              <Marca />
              <div>
                <p>
                  <b>Aurora Bot</b> <small>APP</small>
                </p>
                <Respuesta orden={orden} />
              </div>
            </div>
          ),
        )}
        {escribe && (
          <div className="chat-mensaje">
            <Marca />
            <div>
              <p>
                <b>Aurora Bot</b> <small>APP</small>
              </p>
              <span className="chat-puntos" aria-label="escribiendo">
                <i />
                <i />
                <i />
              </span>
            </div>
          </div>
        )}
      </div>
      <div className="chat-ordenes" role="group" aria-label="Comandos del bot">
        {ORDENES.map((o) => (
          <button key={o} type="button" className="chat-boton amanece" onClick={() => pedir(o)}>
            <span>/{o}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
