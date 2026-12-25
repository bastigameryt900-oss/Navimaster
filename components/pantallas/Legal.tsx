"use client";

import { useState, type ReactNode } from "react";
import { estudio } from "@/lib/catalogo";
import { EN_LA_APP, FICHA, documentoPorId, documentos, type Bloque, type Documento } from "@/lib/legal";
import { haciaApp } from "@/lib/nativo";
import { FILA, MUNDOS, type Mundo } from "@/lib/paleta";
import { enlaceWhatsApp } from "@/lib/whatsapp";
import { BotonWhatsApp } from "../Contacto";
import { Enlace } from "../Navegacion";
import { Cabeza } from "../ui/Bloque";
import { Boton, BotonEnlace } from "../ui/Boton";
import { Cajon, turno } from "../ui/Cajon";
import { Instagram, Listo } from "../ui/Iconos";

const TONOS = FILA.filter((c): c is Mundo => c in MUNDOS);
const USUARIO = `@${new URL(estudio.instagram).pathname.slice(1)}`;
const NOMBRADOS = new RegExp(`(${[estudio.whatsappVisible, USUARIO, ...documentos.map((d) => d.titulo)].map((t) => t.replace(/[+.]/g, "\\$&")).join("|")})`);

/** Lo que el texto nombra se puede tocar: el WhatsApp, el Instagram y los otros documentos. */
function conEnlaces(texto: string, actual: string): ReactNode {
  return texto.split(NOMBRADOS).map((t, i) => {
    if (i % 2 === 0) return t;
    if (t === estudio.whatsappVisible) return <a key={i} {...haciaApp(enlaceWhatsApp())}>{t}</a>;
    if (t === USUARIO) return <a key={i} {...haciaApp(estudio.instagram)}>{t}</a>;
    const otro = documentos.find((d) => d.titulo === t)!;
    if (otro.id === actual) return t;
    return <Enlace key={i} a={{ pantalla: "legal", id: otro.id }} reemplaza>{t}</Enlace>;
  });
}

/** Los párrafos, listas y tablas de un punto. Cada renglón se despliega en su turno. */
function Texto({ bloques, actual }: { bloques: Bloque[]; actual: string }) {
  const antes = (n: number) => bloques.slice(0, n).reduce((t, b) => t + (b.lista ?? b.filas ?? [0]).length, 0);
  return bloques.map((b, n) => {
    const i = antes(n);
    if (b.lista)
      return (
        <ul key={n}>
          {b.lista.map((t, j) => (
            <li key={t} className="dobla" style={turno(i + j)}>
              {conEnlaces(t, actual)}
            </li>
          ))}
        </ul>
      );
    // En un teléfono una tabla no cabe: cada fila es una ficha con el nombre arriba.
    if (b.filas)
      return (
        <dl key={n}>
          {b.filas.map(([nombre, ...resto], j) => (
            <div key={nombre} className="dobla" style={turno(i + j)}>
              <dt>{nombre}</dt>
              {resto.map((t, k) => (
                <dd key={k}>
                  <span className="sr-only">{b.columnas?.[k + 1]}: </span>
                  {t}
                </dd>
              ))}
            </div>
          ))}
        </dl>
      );
    return (
      <p key={n} className="dobla" style={turno(i)}>
        {conEnlaces(b.parrafo ?? "", actual)}
      </p>
    );
  });
}

export function Legal({ id }: { id: string }) {
  const documento = documentoPorId(id);
  return documento && <Pagina key={id} documento={documento} />;
}

function Pagina({ documento: { id, titulo, fecha, entrada, secciones } }: { documento: Documento }) {
  const [abiertos, setAbiertos] = useState<ReadonlySet<number>>(new Set());
  const [deGolpe, setDeGolpe] = useState(false);
  const todos = abiertos.size === secciones.length;
  const { mundo } = FICHA[id];

  function alternar(i: number) {
    const ahora = new Set(abiertos);
    if (!ahora.delete(i)) ahora.add(i);
    setDeGolpe(false);
    setAbiertos(ahora);
  }

  return (
    <article className="documento">
      <Cabeza mundo={mundo} titulo={titulo} desde={documentos.findIndex((d) => d.id === id) * 5 + 1}>
        <p>Última actualización: {fecha}.</p>
        <nav className="documento-cuales" aria-label="Documentos">
          {documentos.map((d) => (
            <Enlace key={d.id} a={{ pantalla: "legal", id: d.id }} reemplaza className="gajo ola" aria-current={d.id === id ? "page" : undefined}>
              <span>{FICHA[d.id].corto}</span>
            </Enlace>
          ))}
        </nav>
      </Cabeza>
      <div className="contenido documento-cuerpo">
        <div className="documento-entrada">
          {entrada.map((t) => (
            <p key={t}>{conEnlaces(t, id)}</p>
          ))}
          {EN_LA_APP[id] && (
            <section className="documento-app gajo" aria-labelledby="en-la-app">
              <h2 id="en-la-app">En esta app</h2>
              <ul className="incluye" data-mundo={mundo}>
                {EN_LA_APP[id].map((t, i) => (
                  <li key={t} style={turno(i)}>
                    <span className="gajo">
                      <Listo />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <div>
          <div className="cajones" data-de-golpe={deGolpe}>
            {secciones.map((s, i) => (
              <Cajon key={s.titulo} id={`punto-${i + 1}`} nivel="h2" mundo={TONOS[i % TONOS.length]} numero={i + 1} titulo={s.titulo} abierto={abiertos.has(i)} alTocar={() => alternar(i)}>
                <Texto bloques={s.bloques} actual={id} />
              </Cajon>
            ))}
          </div>
          <Boton
            aspecto="suave"
            className="ancho"
            onClick={() => {
              setDeGolpe(true);
              setAbiertos(new Set(todos ? [] : secciones.keys()));
            }}
          >
            {todos ? "Cerrar todo" : "Abrir todo"}
          </Boton>
        </div>
        <section className="documento-dudas" aria-labelledby="dudas">
          <h2 id="dudas">¿Tienes dudas?</h2>
          <div className="fila-botones">
            <BotonWhatsApp>Escríbenos por WhatsApp</BotonWhatsApp>
            <BotonEnlace aspecto="suave" antes={<Instagram />} {...haciaApp(estudio.instagram)}>
              {USUARIO}
            </BotonEnlace>
          </div>
        </section>
      </div>
    </article>
  );
}
