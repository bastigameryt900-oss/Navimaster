"use client";

import { useEffect, useRef } from "react";
import { estudio, servicios } from "@/lib/catalogo";
import { ponerSolAbajo } from "@/lib/luz";
import { marca } from "@/lib/marca";
import { haciaApp } from "@/lib/nativo";
import { enlaceWhatsApp } from "@/lib/whatsapp";
import { Instalar } from "./Instalar";
import { useNavegacion } from "./Navegacion";
import { EnlaceWeb } from "./Proyecto";
import { Boton, BotonEnlace } from "./ui/Boton";
import { Instagram, WhatsApp } from "./ui/Iconos";

/** WhatsApp con un saludo ya escrito. Es un enlace de verdad: se puede copiar o abrir aparte. */
export function BotonWhatsApp({ mensaje, children, className }: { mensaje?: string; children: string; className?: string }) {
  return (
    <BotonEnlace aspecto="whatsapp" className={className} antes={<WhatsApp />} {...haciaApp(enlaceWhatsApp(mensaje))}>
      {children}
    </BotonEnlace>
  );
}

const LEGAL = { terminos: "Términos y condiciones", privacidad: "Política de privacidad", cookies: "Política de cookies" };

/** Cierre de la portada: la banda de sol de la web, con todas las formas de hablar con el estudio. */
export function Contacto() {
  const { ir } = useNavegacion();
  const usuario = new URL(estudio.instagram).pathname.slice(1);
  const pie = useRef<HTMLElement>(null);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => ponerSolAbajo(e.isIntersecting), { root: document, rootMargin: "0px 0px -3%" });
    o.observe(pie.current!);
    return () => {
      o.disconnect();
      ponerSolAbajo(false);
    };
  }, []);
  return (
    <footer className="contacto" ref={pie}>
      <div className="contenido">
        <h2>Hablemos de tu próximo proyecto.</h2>
        <div className="fila-botones">
          <Boton onClick={() => ir({ pantalla: "cotizar" })}>Cotizar ahora</Boton>
          <BotonWhatsApp>Escríbenos por WhatsApp</BotonWhatsApp>
        </div>
        <dl>
          <div>
            <dt>WhatsApp</dt>
            <dd>
              <a {...haciaApp(enlaceWhatsApp())}>
                {estudio.whatsappVisible}
              </a>
            </dd>
          </div>
          <div>
            <dt>Instagram</dt>
            <dd>
              <a {...haciaApp(estudio.instagram)}>
                <Instagram /> @{usuario}
              </a>
            </dd>
          </div>
          <div>
            <dt>Ubicación</dt>
            <dd>{estudio.ubicacion}</dd>
          </div>
        </dl>
        <Instalar />
        <p className="legal">
          {Object.entries(LEGAL).map(([k, nombre]) => (
            <EnlaceWeb key={k} url={estudio.legal[k as keyof typeof LEGAL]}>
              {nombre}
            </EnlaceWeb>
          ))}
        </p>
        <p className="derechos">
          © {marca.nombre} AI Development. {servicios.length} servicios, precios en pesos chilenos (CLP).
        </p>
      </div>
    </footer>
  );
}
