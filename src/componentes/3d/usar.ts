"use client";

import { useState, useSyncExternalStore } from "react";
import { suscribirTema, temaOscuro } from "@/lib/tema";
import { hayWebGL } from "./webgl";

const nunca = () => () => {};

/** Con ahorro de datos activado, o sin tarjeta gráfica, se queda la versión plana. */
function conviene() {
  try {
    if (localStorage.getItem("pj:3d") === "si") return true;
  } catch {
    // Sin acceso a la memoria del navegador: se decide solo por el equipo.
  }
  const red = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !red?.saveData && hayWebGL();
}

/** Decide si se muestra la escena 3D y cuándo ya está lista para reemplazar a la versión plana. */
export function useEscena3D() {
  const puede = useSyncExternalStore(nunca, conviene, () => false);
  const oscuro = useSyncExternalStore(suscribirTema, temaOscuro, () => false);
  const [fallo, setFallo] = useState(false);
  const [lista, setLista] = useState(false);
  return { activa: puede && !fallo, lista: lista && !fallo, oscuro, alFallar: () => setFallo(true), alListo: () => setLista(true) };
}
