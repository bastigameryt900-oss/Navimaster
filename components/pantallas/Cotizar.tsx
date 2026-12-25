/* eslint-disable @next/next/no-img-element -- La web se exporta estática: no hay servidor que optimice imágenes. */
"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { mundo, pesos, porUnidad, servicios, type Servicio } from "@/lib/catalogo";
import { agregar, cambiarCantidad, quitar, useCotizacion, vaciar, type Linea } from "@/lib/cotizacion";
import { confeti, sinMovimiento } from "@/lib/movimiento";
import { abrirApp, haciaApp, vibrar } from "@/lib/nativo";
import { recurso } from "@/lib/recursos";
import { enlaceWhatsApp, mensajeCotizacion } from "@/lib/whatsapp";
import { Enlace } from "../Navegacion";
import { PrecioDesde } from "../TarjetaServicio";
import { Boton, BotonEnlace } from "../ui/Boton";
import { Cabeza } from "../ui/Bloque";
import { Pliegue, turno } from "../ui/Cajon";
import { Cantidad } from "../ui/Cantidad";
import { Fichas } from "../ui/Fichas";
import { Casilla, FilaPrecio } from "../ui/FilaPrecio";
import { Marca, Mas, WhatsApp } from "../ui/Iconos";
import { Rodillo } from "../ui/Rodillo";

const VACIOS = { nombre: "", correo: "", descripcion: "", presupuesto: "", acepta: false };
const PRESUPUESTOS = ["Menos de $50.000", "$50.000 a $90.000", "$90.000 a $150.000", "Más de $150.000", "Aún no lo sé"] as const;
const LARGO = { minimo: 20, maximo: 1200 };

type Campo = keyof typeof VACIOS | "servicios";

/** Los mensajes de la web. Van en el orden en que se lee la pantalla: el primero es adonde se lleva el foco. */
function revisar(d: typeof VACIOS, lineas: Linea[]) {
  const largo = d.descripcion.trim().length;
  const fallas: [Campo, string | false][] = [
    ["servicios", !lineas.length && "Elige al menos un servicio."],
    ["nombre", d.nombre.trim().length < 2 && "Escribe tu nombre."],
    ["correo", !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.correo.trim()) && "Revisa el correo. Ejemplo: nombre@correo.cl"],
    ["descripcion", largo < LARGO.minimo && `Cuéntanos un poco más: mínimo ${LARGO.minimo} caracteres, llevas ${largo}.`],
    ["presupuesto", !d.presupuesto && lineas.some((l) => !l.opcion) && "Elige un rango, o la opción Aún no lo sé."],
    ["acepta", !d.acepta && "Acepta el aviso de privacidad para continuar."],
  ];
  return Object.fromEntries(fallas.filter(([, texto]) => texto)) as Partial<Record<Campo, string>>;
}

/** Un servicio de la lista: se abre como un cajón y dentro se marcan sus opciones. */
function Grupo({ servicio, elegidas, abierto, alAbrir }: { servicio: Servicio; elegidas: Linea[]; abierto: boolean; alAbrir: () => void }) {
  const { opciones } = servicio;
  const marcado = elegidas.length > 0;
  const cabeza = (
    <>
      <span className="grupo-foto gajo" data-escena={servicio.id} data-mundo={mundo(servicio)}>
        <img src={recurso(`/media/${servicio.id}.webp`)} alt="" width={720} height={720} loading="lazy" decoding="async" draggable={false} />
      </span>
      <span className="grupo-texto">
        <b>{servicio.nombre}</b>
        {marcado && opciones.length > 0 ? (
          <span className="grupo-elegido">
            {elegidas.map((l) => `${l.cantidad > 1 ? `${l.cantidad} × ` : ""}${l.opcion?.nombre}`).join(" y ")}
          </span>
        ) : (
          <PrecioDesde servicio={servicio} />
        )}
      </span>
    </>
  );

  if (!opciones.length)
    return (
      <li className="grupo gajo" data-mundo={mundo(servicio)} data-marcado={marcado}>
        <label className="grupo-cabeza pulsa">
          <input type="checkbox" className="sr-only" checked={marcado} onChange={() => (marcado ? quitar(servicio.id) : agregar(servicio.id))} />
          {cabeza}
          <Casilla />
        </label>
      </li>
    );

  return (
    <li className="grupo gajo" data-mundo={mundo(servicio)} data-marcado={marcado} data-abierto={abierto}>
      <button type="button" name={servicio.id} className="grupo-cabeza" aria-expanded={abierto} aria-controls={`opciones-${servicio.id}`} onClick={alAbrir}>
        {cabeza}
        <span className="grupo-abre gajo" aria-hidden="true">
          <Mas />
        </span>
      </button>
      <Pliegue id={`opciones-${servicio.id}`} className="grupo-cuerpo" abierto={abierto}>
        {opciones.map((o, i) => {
          const linea = elegidas.find((l) => l.id === o.id);
          return (
            <div key={o.id} className="grupo-opcion dobla" style={turno(i)}>
              <FilaPrecio
                tipo="checkbox"
                grupo={servicio.id}
                nombre={o.nombre}
                precio={o.precio}
                elegida={!!linea}
                alCambiar={() => (linea ? quitar(o.id) : agregar(o.id))}
              />
              {linea && porUnidad(servicio) && (
                <div className="grupo-cantidad entra">
                  <span>¿Cuántos?</span>
                  <Cantidad valor={linea.cantidad} de={`${servicio.nombre} (${o.nombre})`} alCambiar={(n) => cambiarCantidad(o.id, n)} alQuitar={() => quitar(o.id)} />
                </div>
              )}
            </div>
          );
        })}
      </Pliegue>
    </li>
  );
}

function Campo({ id, etiqueta, error, children, pie }: { id: string; etiqueta: string; error?: string; children: ReactNode; pie?: ReactNode }) {
  return (
    <div className="campo" data-error={!!error}>
      <label htmlFor={id}>{etiqueta}</label>
      {children}
      <p id={`${id}-nota`} className="campo-nota" role={error ? "alert" : undefined}>
        {error ?? pie}
      </p>
    </div>
  );
}

export function Cotizar() {
  const { lineas, total } = useCotizacion();
  const [datos, setDatos] = useState(VACIOS);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [intentos, setIntentos] = useState(0);
  const [enviada, setEnviada] = useState<string | null>(null);
  const formulario = useRef<HTMLFormElement>(null);

  const poner = (cambio: Partial<typeof VACIOS>) => setDatos((d) => ({ ...d, ...cambio }));
  const errores = intentos ? revisar(datos, lineas) : {};
  const aMedida = lineas.some((l) => !l.opcion);
  const largo = datos.descripcion.trim().length;

  function enviar(e: FormEvent) {
    e.preventDefault();
    const [falla] = Object.keys(revisar(datos, lineas));
    setIntentos((n) => n + 1);
    if (falla) {
      vibrar("medio");
      const nombre = falla === "servicios" ? servicios[0].id : falla;
      const campo = formulario.current?.querySelector<HTMLElement>(`[name="${nombre}"]`);
      campo?.focus({ preventScroll: true });
      campo?.scrollIntoView({ block: "center", behavior: sinMovimiento() ? "instant" : "smooth" });
      return;
    }
    const url = enlaceWhatsApp(mensajeCotizacion({ ...datos, presupuesto: aMedida ? datos.presupuesto : undefined }, lineas, total));
    vibrar("exito");
    abrirApp(url);
    setEnviada(url);
    scrollTo({ top: 0, behavior: "instant" });
  }

  if (enviada)
    return (
      <Enviada
        url={enviada}
        alRepetir={() => {
          vaciar();
          setDatos(VACIOS);
          setAbierto(null);
          setIntentos(0);
          setEnviada(null);
          scrollTo({ top: 0, behavior: "instant" });
        }}
      />
    );

  return (
    <>
      <Cabeza mundo="amarillo" titulo="Cuéntanos tu proyecto" desde={11}>
        <p>Elige lo que necesitas, déjanos tus datos y te respondemos por WhatsApp.</p>
      </Cabeza>
      <form ref={formulario} className="contenido cotizar" noValidate onSubmit={enviar}>
        <section className="cotizar-servicios" aria-labelledby="que-necesitas">
          <h2 id="que-necesitas">¿Qué necesitas?</h2>
          {errores.servicios && (
            <p className="campo-nota" role="alert" data-error="true">
              {errores.servicios}
            </p>
          )}
          <ul className="grupos">
            {servicios.map((s) => (
              <Grupo
                key={s.id}
                servicio={s}
                elegidas={lineas.filter((l) => l.servicio.id === s.id)}
                abierto={abierto === s.id}
                alAbrir={() => setAbierto(abierto === s.id ? null : s.id)}
              />
            ))}
          </ul>
          <div className="total">
            <span>Total estimado</span>
            <span className="total-cifra">
              <Rodillo texto={pesos(total)} /> <small>CLP</small>
            </span>
            <p>{aMedida ? "El proyecto a medida se cotiza aparte, según alcance." : "Con los precios publicados. Lo confirmamos contigo antes de empezar."}</p>
          </div>
        </section>

        <section className="cotizar-datos" aria-labelledby="tus-datos">
          <h2 id="tus-datos">Tus datos</h2>
          <Campo id="nombre" etiqueta="Nombre" error={errores.nombre}>
            <input
              id="nombre"
              name="nombre"
              autoComplete="name"
              autoCapitalize="words"
              enterKeyHint="next"
              maxLength={80}
              placeholder="Camila Rojas…"
              value={datos.nombre}
              aria-invalid={!!errores.nombre}
              aria-describedby="nombre-nota"
              onChange={(e) => poner({ nombre: e.target.value })}
            />
          </Campo>
          <Campo id="correo" etiqueta="Correo" error={errores.correo}>
            <input
              id="correo"
              name="correo"
              type="email"
              inputMode="email"
              autoComplete="email"
              enterKeyHint="next"
              maxLength={120}
              placeholder="nombre@correo.cl"
              value={datos.correo}
              aria-invalid={!!errores.correo}
              aria-describedby="correo-nota"
              onChange={(e) => poner({ correo: e.target.value })}
            />
          </Campo>
          <Campo
            id="descripcion"
            etiqueta="Tu idea"
            error={errores.descripcion}
            pie={largo > LARGO.maximo - 200 ? `Te quedan ${LARGO.maximo - datos.descripcion.length} caracteres.` : undefined}
          >
            <textarea
              id="descripcion"
              name="descripcion"
              rows={5}
              maxLength={LARGO.maximo}
              placeholder="¿Qué necesitas? Objetivo, funciones, plazos, referencias…"
              value={datos.descripcion}
              aria-invalid={!!errores.descripcion}
              aria-describedby="descripcion-nota"
              onChange={(e) => poner({ descripcion: e.target.value })}
            />
          </Campo>
          {aMedida && (
            <fieldset className="campo entra" data-error={!!errores.presupuesto}>
              <legend>Presupuesto aproximado</legend>
              <Fichas nombre="presupuesto" opciones={PRESUPUESTOS} valor={datos.presupuesto} alElegir={(presupuesto) => poner({ presupuesto })} aria-describedby="presupuesto-nota" />
              <p id="presupuesto-nota" className="campo-nota" role={errores.presupuesto ? "alert" : undefined}>
                {errores.presupuesto}
              </p>
            </fieldset>
          )}
          <div className="campo" data-error={!!errores.acepta}>
            <label className="acepta pulsa">
              <input
                type="checkbox"
                name="acepta"
                className="sr-only"
                checked={datos.acepta}
                aria-invalid={!!errores.acepta}
                aria-describedby="acepta-nota"
                onChange={(e) => poner({ acepta: e.target.checked })}
              />
              <Casilla />
              <span>Acepto que Aurora Studios use estos datos solo para responder mi solicitud.</span>
            </label>
            <p id="acepta-nota" className="campo-nota" role={errores.acepta ? "alert" : undefined}>
              {errores.acepta ?? <Enlace a={{ pantalla: "legal", id: "privacidad" }}>Política de privacidad</Enlace>}
            </p>
          </div>
          <Boton key={`enviar-${Object.keys(errores).length ? intentos : 0}`} type="submit" className="ancho reluce" antes={<WhatsApp />} data-falla={Object.keys(errores).length > 0}>
            Solicitar cotización
          </Boton>
          <p className="campo-nota">Se abre WhatsApp con tu solicitud escrita. La app no guarda tus datos: nos llegan solo si envías el mensaje.</p>
        </section>
      </form>
    </>
  );
}

/** Cierre: el anillo se arma gajo a gajo alrededor de la A y salta el confeti. */
function Enviada({ url, alRepetir }: { url: string; alRepetir: () => void }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const dibujo = useRef<SVGSVGElement>(null);
  useEffect(() => {
    titulo.current?.focus({ preventScroll: true });
    const t = setTimeout(() => dibujo.current && confeti(dibujo.current, 26), 1000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="contenido enviada">
      <Marca ref={dibujo} />
      <h1 ref={titulo} tabIndex={-1}>
        Tu solicitud está lista en WhatsApp
      </h1>
      <p>Abrimos WhatsApp con tu mensaje. Envíalo desde allí para que nos llegue; te responderemos lo antes posible.</p>
      <BotonEnlace aspecto="whatsapp" antes={<WhatsApp />} {...haciaApp(url)}>
        Abrir WhatsApp
      </BotonEnlace>
      <Boton aspecto="suave" onClick={alRepetir}>
        Hacer otra cotización
      </Boton>
    </div>
  );
}
