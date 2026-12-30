"use client";

import { useEffect, useRef, useState } from "react";
import { buscarProductos } from "@/lib/buscar";
import { useCatalogo } from "@/lib/contexto";
import { digitoOk, leerImagen } from "@/lib/ean13";
import { EN_VIVO, useIr } from "@/lib/nav";
import { cerrar } from "@/lib/panel";
import { Icono } from "./Iconos";

type Detector = { detect: (v: HTMLVideoElement | ImageBitmap) => Promise<{ rawValue: string }[]> };
type ConDetector = { BarcodeDetector?: new (o: { formats: string[] }) => Detector };

function lectorDelTelefono(): Detector | null {
  const Nativo = (window as ConDetector).BarcodeDetector;
  try {
    return Nativo ? new Nativo({ formats: ["ean_13", "ean_8", "upc_a"] }) : null;
  } catch {
    return null;
  }
}

/** Busca el código en una foto, donde puede venir lejos, corrido o de lado. */
async function leerFoto(archivo: Blob): Promise<string | null> {
  const foto = await createImageBitmap(archivo);
  const directo = await lectorDelTelefono()?.detect(foto).catch(() => []);
  const listo = directo?.map((r) => r.rawValue).find(digitoOk);
  if (listo) return listo;
  const c = document.createElement("canvas");
  const x = c.getContext("2d", { willReadFrequently: true })!;
  const votos = new Map<string, number>();
  for (const largo of [1100, 1800, 700])
    for (const deLado of [false, true]) {
      const k = Math.min(1, largo / Math.max(foto.width, foto.height));
      const [w, h] = [Math.round(foto.width * k), Math.round(foto.height * k)];
      [c.width, c.height] = deLado ? [h, w] : [w, h];
      if (deLado) x.setTransform(0, 1, -1, 0, h, 0);
      x.drawImage(foto, 0, 0, w, h);
      const franja = Math.max(24, Math.round(c.height / 7));
      for (let y = 0; y + franja <= c.height; y += Math.round(franja / 2)) {
        const ean = leerImagen(x.getImageData(0, y, c.width, franja).data, c.width, franja);
        if (!ean) continue;
        // Dos franjas que dicen lo mismo bastan; una sola podría ser casualidad.
        votos.set(ean, (votos.get(ean) ?? 0) + 1);
        if (votos.get(ean)! > 1) return ean;
      }
    }
  return [...votos.keys()][0] ?? null;
}

/** Lee el código con el lector del teléfono si lo trae y, si no, con el propio (lib/ean13). */
function crearLector(): (v: HTMLVideoElement) => Promise<string | null> {
  let nativo = lectorDelTelefono();
  const c = document.createElement("canvas");
  [c.width, c.height] = [720, 180];
  const x = c.getContext("2d", { willReadFrequently: true })!;
  return async (v) => {
    if (nativo) {
      try {
        return (await nativo.detect(v)).map((r) => r.rawValue).find(digitoOk) ?? null;
      } catch {
        nativo = null;
      }
    }
    // Solo la franja del centro, donde está dibujado el marco.
    const [w, h] = [v.videoWidth * 0.86, v.videoWidth * 0.86 * 0.25];
    x.drawImage(v, (v.videoWidth - w) / 2, (v.videoHeight - h) / 2, w, h, 0, 0, c.width, c.height);
    return leerImagen(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
  };
}

export function Escaner() {
  const { catalogo, pais } = useCatalogo();
  const { ir } = useIr();
  const video = useRef<HTMLVideoElement>(null);
  const [camara, setCamara] = useState<"abriendo" | "mirando" | "no">(EN_VIVO ? "abriendo" : "no");
  const [aviso, setAviso] = useState("");
  const [leyendo, setLeyendo] = useState(false);

  const encontrado = (ean: string) => {
    const [p] = buscarProductos(catalogo.productos, ean);
    navigator.vibrate?.(40);
    cerrar();
    ir(p ? `/${pais.id}/producto/${p.id}` : `/${pais.id}/buscar?q=${ean}`, "va-adelante");
  };
  const conFoto = async (archivo: File | undefined) => {
    if (!archivo) return;
    setAviso("");
    setLeyendo(true);
    const ean = await leerFoto(archivo).catch(() => null);
    setLeyendo(false);
    if (ean) encontrado(ean);
    else setAviso("No alcancé a leer el código en esa foto. Acércate más, con el código derecho y con luz.");
  };
  const alEncontrar = useRef(encontrado);
  useEffect(() => {
    alEncontrar.current = encontrado;
  });

  useEffect(() => {
    if (!EN_VIVO) return;
    let vivo = true;
    let flujo: MediaStream | null = null;
    let reloj: ReturnType<typeof setTimeout>;
    const empezar = async () => {
      try {
        flujo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "environment", width: { ideal: 1280 } } });
        const v = video.current;
        if (!vivo || !v) return flujo.getTracks().forEach((t) => t.stop());
        v.srcObject = flujo;
        await v.play();
        setCamara("mirando");
        const leer = crearLector();
        let anterior: string | null = null;
        const paso = async () => {
          if (!vivo) return;
          const ean = v.readyState >= 2 ? await leer(v) : null;
          if (!vivo) return;
          // Dos lecturas iguales seguidas: así un reflejo no abre otro producto.
          if (ean && ean === anterior) return alEncontrar.current(ean);
          anterior = ean ?? anterior;
          reloj = setTimeout(paso, 110);
        };
        void paso();
      } catch {
        if (vivo) setCamara("no");
      }
    };
    void empezar();
    return () => {
      vivo = false;
      clearTimeout(reloj);
      flujo?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div>
      {camara !== "no" && (
        <div className="relative mb-5 aspect-[4/3] overflow-hidden rounded-lg bg-tinta">
          <video ref={video} muted playsInline className="h-full w-full object-cover" />
          <div className="pointer-events-none absolute inset-x-[7%] top-1/2 h-[38%] -translate-y-1/2 rounded-md shadow-[0_0_0_100vmax_rgb(8_10_8/.5)] ring-4 ring-amarillo">
            <span className="absolute inset-x-3 h-[3px] rounded-full bg-rojo [animation:lectura_2.2s_ease-in-out_infinite]" />
          </div>
          <p className="absolute inset-x-0 bottom-3 text-center text-sm font-semibold text-white">{camara === "abriendo" ? "Abriendo la cámara…" : "Pon el código de barras dentro del marco"}</p>
        </div>
      )}
      {camara === "no" && (
        <label className="boton mb-5 w-full cursor-pointer focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-current">
          <Icono nombre="codigo" /> {leyendo ? "Leyendo la foto…" : "Tomar foto del código"}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            disabled={leyendo}
            className="sr-only"
            onChange={(e) => {
              void conFoto(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const ean = String(new FormData(e.currentTarget).get("ean") ?? "").replace(/\D/g, "");
          if (digitoOk(ean)) encontrado(ean);
          else setAviso("Ese número no calza. Son los 8 o 13 dígitos que están debajo de las barras.");
        }}
      >
        <label className="block font-semibold">
          {camara === "no" ? "O escribe el número que está debajo de las barras" : "¿No lo lee? Escribe el número"}
          <span className="mt-2 flex h-14 items-center rounded-lg pl-4 pr-1.5" style={{ boxShadow: "inset 0 0 0 2px var(--texto)" }}>
            <input name="ean" inputMode="numeric" autoComplete="off" maxLength={20} placeholder="7801234567890" onChange={() => setAviso("")} className="h-full min-w-0 flex-1 bg-transparent text-lg font-bold tabular-nums tracking-wide outline-none placeholder:font-medium placeholder:text-texto-2/70" />
            <button type="submit" className="grid h-11 w-11 place-items-center rounded-md" style={{ background: "var(--marca-fondo)", color: "var(--marca-texto)" }} aria-label="Buscar"><Icono nombre="derecha" /></button>
          </span>
        </label>
        <p className="mt-2 min-h-6 text-sm font-semibold text-acento" role="alert">{aviso}</p>
      </form>
      <p className="text-sm text-texto-2">La imagen se revisa en tu teléfono y no se guarda ni se envía.</p>
    </div>
  );
}
