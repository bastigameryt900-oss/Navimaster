import { ViewTransition, type ReactNode } from "react";

const MOVER = { "va-adelante": "va-adelante", "va-atras": "va-atras", default: "none" };

/** Desliza la página entera al entrar a un producto y al volver. Va en cada page.tsx, no en el layout. */
export function Pagina({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={MOVER} exit={MOVER} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
