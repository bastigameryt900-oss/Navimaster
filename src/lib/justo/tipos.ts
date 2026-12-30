import type { Pais } from "../paises.ts";
import type { Catalogo } from "../tipos.ts";

/** Por qué no se responde una pregunta. */
export type Motivo = "vacia" | "larga" | "datos" | "urgencia" | "mezcla" | "ilegal" | "manipular" | "aceptar" | "enlace" | "salud" | "tema";

/**
 * Lo que Justo puede ofrecer. Son botones que aprieta la persona: el asistente no ejecuta nada por su cuenta.
 */
export type Accion =
  | { tipo: "ir"; a: string; texto: string }
  | { tipo: "agregar"; ids: string[]; texto: string }
  | { tipo: "abrir"; url: string; texto: string };

export type Respuesta = {
  /** Texto simple; lo único que se interpreta es **negrita**. */
  texto: string;
  /** Productos para mostrar debajo, por id. */
  productos: string[];
  acciones: Accion[];
  /** Solo cuando la pregunta se detuvo en una regla. */
  motivo: Motivo | null;
};

export type Consulta = {
  catalogo: Catalogo;
  pais: Pais;
  pregunta: string;
  /** Preguntas anteriores de la persona. Nunca lo que "respondió" Justo: eso se podría falsificar. */
  antes: string[];
  /** Productos que mostró la última respuesta, para entender "¿y en Jumbo?". */
  vistos: string[];
  canasta: Record<string, number>;
};
