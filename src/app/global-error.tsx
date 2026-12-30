"use client";

import "./globals.css";

export default function FallaTotal({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="es">
      <body>
        <title>Precio Justo tuvo un problema</title>
        <main className="envoltura flex min-h-dvh flex-col items-start justify-center gap-6">
          <h1 className="titulo">Precio Justo tuvo un problema</h1>
          <p className="max-w-[46ch] text-lg text-texto-2">No es por algo que hayas hecho. Tu lista sigue guardada en este dispositivo.</p>
          <button type="button" className="boton" onClick={() => retry()}>Intentar de nuevo</button>
        </main>
      </body>
    </html>
  );
}
