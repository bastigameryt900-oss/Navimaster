"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useState, type CSSProperties } from "react";
import { cerrarAviso, useAviso } from "@/lib/avisos";
import { despertarLuz } from "@/lib/luz";
import { instalarPulsacion } from "@/lib/movimiento";
import { esNativa, ocultarPantallaDeCarga } from "@/lib/nativo";
import { MUNDOS } from "@/lib/paleta";
import { ponerPreciosAlDia, usePreciosAlDia } from "@/lib/precios";
import { RUTAS_EN_ANCLA, type Pantalla, type Ruta } from "@/lib/rutas";
import { BarraPestanas, Cabecera } from "./Barras";
import { ProveedorNavegacion, useNavegacion } from "./Navegacion";
import { Cotizar } from "./pantallas/Cotizar";
import { Inicio } from "./pantallas/Inicio";
import { Proyectos } from "./pantallas/Proyectos";
import { Servicio } from "./pantallas/Servicio";
import { Servicios } from "./pantallas/Servicios";
import { VideoProceso } from "./VideoProceso";

export function App({ inicial }: { inicial: Ruta }) {
  usePreciosAlDia();
  useEffect(() => {
    void ocultarPantallaDeCarga();
    void ponerPreciosAlDia();
    if (!esNativa() && !RUTAS_EN_ANCLA && process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {}); // Sin él la web funciona igual, solo que con red.
    const apagar = despertarLuz();
    // Con la app despierta entra el titular (ver PRIMERA_LUZ en app/layout.tsx).
    requestAnimationFrame(() => delete document.documentElement.dataset.abre);
    const soltar = instalarPulsacion(document);
    return () => {
      apagar();
      soltar();
    };
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <ProveedorNavegacion inicial={inicial}>
        <Cabecera />
        <Pantallas />
        <BarraPestanas />
        <Franja />
        <Avisos />
        <VideoProceso />
      </ProveedorNavegacion>
    </MotionConfig>
  );
}

/** Los gajos que cruzan la pantalla al cambiar de pestaña: solo existen durante el viaje (animaciones.css). */
const Franja = () => (
  <div className="franja" aria-hidden="true">
    {Object.keys(MUNDOS)
      .slice(0, 4)
      .map((m, i) => (
        <i key={m} style={{ "--c": `var(--${m})`, "--i": i } as CSSProperties} />
      ))}
  </div>
);

/** Las pestañas visitadas siguen montadas al salir: conservan el giro del anillo y lo escrito en el formulario. */
function Pantallas() {
  const { ruta } = useNavegacion();
  const { pantalla } = ruta;
  const [vistas, setVistas] = useState<Pantalla[]>([pantalla]);
  if (!vistas.includes(pantalla)) setVistas([...vistas, pantalla]);
  const pestanas = [
    ["inicio", <Inicio key="i" activa={pantalla === "inicio"} />],
    ["servicios", <Servicios key="s" />],
    ["proyectos", <Proyectos key="p" />],
    ["cotizar", <Cotizar key="c" />],
  ] as const;
  return (
    <main>
      {pestanas.map(
        ([p, vista]) =>
          vistas.includes(p) && (
            <div key={p} hidden={pantalla !== p}>
              {vista}
            </div>
          ),
      )}
      {pantalla === "servicio" && <Servicio id={ruta.id} />}
    </main>
  );
}

function Avisos() {
  const aviso = useAviso();
  return (
    <div className="avisos" role="status">
      <AnimatePresence>
        {aviso && (
          <motion.div
            key={aviso.id}
            className="aviso gajo"
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
          >
            <span>{aviso.texto}</span>
            {aviso.accion && (
              <button
                type="button"
                className="gajo ola"
                onClick={() => {
                  aviso.accion?.hacer();
                  cerrarAviso();
                }}
              >
                <span>{aviso.accion.nombre}</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
