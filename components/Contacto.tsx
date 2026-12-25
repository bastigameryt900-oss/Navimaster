"use client";

import { estudio, servicios } from "@/lib/catalogo";
import { marca } from "@/lib/marca";
import { abrirApp } from "@/lib/nativo";
import { enlaceWhatsApp } from "@/lib/whatsapp";
import { Instalar } from "./Instalar";
import { useNavegacion } from "./Navegacion";
import { EnlaceWeb } from "./Proyecto";
import { Boton, BotonEnlace } from "./ui/Boton";
import { Instagram, WhatsApp } from "./ui/Iconos";

/** WhatsApp con un saludo ya escrito. Es un enlace de verdad: se puede copiar o abrir aparte. */
export function BotonWhatsApp({ mensaje, children, className }: { mensaje?: string; children: string; className?: string }) {
  const url = enlaceWhatsApp(mensaje);
  return (
    <BotonEnlace aspecto="whatsapp" className={className} href={url} target="_blank" rel="noopener" antes={<WhatsApp />} onClick={(e) => (e.preventDefault(), abrirApp(url))}>
      {children}
    </BotonEnlace>
  );
}

const LEGAL = { terminos: "Términos y condiciones", privacidad: "Política de privacidad", cookies: "Política de cookies" };

/** Cierre de la portada: la banda de sol de la web, con todas las formas de hablar con el estudio. */
export function Contacto() {
  const { ir } = useNavegacion();
  const usuario = new URL(estudio.instagram).pathname.slice(1);
  return (
    <footer className="contacto">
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
              <a href={enlaceWhatsApp()} onClick={(e) => (e.preventDefault(), abrirApp(enlaceWhatsApp()))}>
                {estudio.whatsappVisible}
              </a>
            </dd>
          </div>
          <div>
            <dt>Instagram</dt>
            <dd>
              <a href={estudio.instagram} onClick={(e) => (e.preventDefault(), abrirApp(estudio.instagram))}>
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
