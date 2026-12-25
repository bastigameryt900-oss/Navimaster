/**
 * Un servidor mínimo para dibujar con el navegador: entrega el proyecto tal cual y
 * traduce el TypeScript de lib/, así los videos e imágenes usan la misma escena que la app.
 */
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

export const RAIZ = resolve(fileURLToPath(import.meta.url), "../../..");
const TIPOS = { ".html": "text/html; charset=utf-8", ".ts": "text/javascript", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };

/** `desviar` recibe la ruta pedida y puede devolver otro archivo. Entrega la dirección y cómo cerrarlo. */
export async function servir(desviar = () => undefined) {
  const servidor = createServer(async (pide, da) => {
    try {
      const ruta = decodeURIComponent(new URL(pide.url, "http://x").pathname);
      let archivo = desviar(ruta);
      if (!archivo) {
        archivo = resolve(join(RAIZ, ruta));
        if (!archivo.startsWith(RAIZ + "/")) throw new Error("fuera del proyecto");
        if (!extname(archivo)) archivo += ".ts";
      }
      let cuerpo = await readFile(archivo);
      if (archivo.endsWith(".ts"))
        cuerpo = ts
          .transpileModule(cuerpo.toString(), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } })
          .outputText.replaceAll('from "@/', 'from "/')
          .replace(/(from "[^"]+\.json")/g, '$1 with { type: "json" }');
      da.writeHead(200, { "content-type": TIPOS[extname(archivo)] ?? "application/octet-stream", "cache-control": "max-age=600" });
      da.end(cuerpo);
    } catch {
      da.writeHead(404).end();
    }
  });
  await new Promise((f) => servidor.listen(0, "127.0.0.1", f));
  return { url: `http://127.0.0.1:${servidor.address().port}`, cerrar: () => servidor.close() };
}
