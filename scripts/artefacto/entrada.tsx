"use client";

/** La app completa en una sola página: las mismas vistas de src/, sin servidor. La arma `armar.ts`. */
import { Component, createElement, StrictMode, Suspense, use, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Aviso } from "@/componentes/Aviso";
import { BarraInferior, Cabecera } from "@/componentes/Cabecera";
import { Icono } from "@/componentes/Iconos";
import { Pagina } from "@/componentes/Pagina";
import { Paneles } from "@/componentes/Paneles";
import { Pie } from "@/componentes/Pie";
import { VolverAlPais } from "@/componentes/VolverAlPais";
import { copiarAlmacenes, reponerAlmacenes } from "@/lib/almacen";
import { ProveedorCatalogo } from "@/lib/contexto";
import { copiarCharlas, guardarBorrador, leerBorrador, reponerCharlas } from "@/lib/justo/charla";
import { esPais } from "@/lib/paises";
import type { Catalogo, PaisId } from "@/lib/tipos";
import { Buscar } from "@/vistas/Buscar";
import { Canasta } from "@/vistas/Canasta";
import { Inicio } from "@/vistas/Inicio";
import { Producto } from "@/vistas/Producto";
import { Supermercados } from "@/vistas/Supermercados";
import { anotarFotos } from "./fotos";
import { alturaDe, conectar, ContextoLugar, desdeNombre, dondeEstoy, empezarEn, partir, type Lugar } from "./nav";

const pedidos = new Map<PaisId, Promise<Catalogo>>();
const listos = new Map<PaisId, Catalogo>();
/** Los precios van en un archivo por país: el primer registro dice cuándo se leyeron y el resto son productos. */
function pedirCatalogo(pais: PaisId): Promise<Catalogo> {
  const antes = pedidos.get(pais);
  if (antes) return antes;
  const pedido = fetch(`datos/${pais}.json`).then(async (r) => {
    if (!r.ok) throw new Error(`Precios de ${pais}: ${r.status}`);
    const [{ aparte, ...cabeza }, ...productos] = (await r.json()) as [Omit<Catalogo, "productos"> & { aparte: string[][] }, ...Catalogo["productos"]];
    anotarFotos(pais, productos.map((p) => p.id), aparte);
    const catalogo = { ...cabeza, productos };
    listos.set(pais, catalogo);
    return catalogo;
  });
  pedido.catch(() => pedidos.delete(pais));
  pedidos.set(pais, pedido);
  return pedido;
}

const NoEsta = () => <Aviso titulo="No lo encontramos" acciones={<VolverAlPais />}>Ese producto ya no está en la lista o la dirección quedó mal escrita.</Aviso>;

function Vista({ catalogo, vista, id }: { catalogo: Catalogo; vista: string; id: string }) {
  switch (vista) {
    case "":
      return <Inicio />;
    case "buscar":
      return <Buscar />;
    case "canasta":
      return <Canasta />;
    case "supermercados":
      return <Supermercados />;
    case "producto":
      return catalogo.productos.some((p) => p.id === id) ? <Producto id={id} /> : <NoEsta />;
    default:
      return <NoEsta />;
  }
}

/** Solo aparece donde se puede compartir la página; el visor le quita el `hidden`. */
const Compartir = () =>
  createElement("claude-share", { hidden: true }, <button type="button" className="redondo hover:bg-black/8" aria-label="Compartir Precio Justo"><Icono nombre="compartir" /></button>);

function Pais({ lugar }: { lugar: Lugar }) {
  const { pais, vista, id } = partir(lugar.a);
  const elegido = esPais(pais) ? pais : "cl";
  const catalogo = listos.get(elegido) ?? use(pedirCatalogo(elegido));
  // Antes de que se pinte: así la página nueva no aparece a media altura.
  useLayoutEffect(() => {
    scrollTo({ top: alturaDe(lugar.n), behavior: "instant" });
  }, [lugar.n]);
  return (
    <ProveedorCatalogo catalogo={catalogo}>
      <Cabecera><Compartir /></Cabecera>
      <main id="contenido" className="flex-1"><Pagina key={`${elegido}/${vista}/${id}`}><Vista catalogo={catalogo} vista={vista} id={id} /></Pagina></main>
      <Pie />
      <BarraInferior />
      <Paneles />
    </ProveedorCatalogo>
  );
}

class SinRomper extends Component<{ children: ReactNode }, { roto: boolean }> {
  state = { roto: false };
  static getDerivedStateFromError() {
    return { roto: true };
  }
  render() {
    if (!this.state.roto) return this.props.children;
    return (
      <main className="flex-1">
        <Aviso titulo="No cargaron los precios" acciones={<button type="button" className="boton" onClick={() => this.setState({ roto: false })}>Intentar de nuevo</button>}>
          Revisa tu conexión y vuelve a intentarlo.
        </Aviso>
      </main>
    );
  }
}

function App({ inicial }: { inicial: Lugar }) {
  const [lugar, setLugar] = useState(inicial);
  useEffect(() => conectar(setLugar), []);
  return <ContextoLugar value={lugar}><SinRomper><Suspense fallback={<main className="flex-1 bg-campo" />}><Pais lugar={lugar} /></Suspense></SinRomper></ContextoLugar>;
}

/** Si se publica una versión nueva con la página abierta, se recarga sola y sigue donde estaba. */
type Guardado = { a?: string; y?: number; datos?: Record<string, unknown>; charlas?: ReturnType<typeof copiarCharlas>; borrador?: string };
const guardar = (): Guardado => ({ a: dondeEstoy(), y: Math.round(scrollY), datos: copiarAlmacenes(), charlas: copiarCharlas(), borrador: leerBorrador() });

async function empezar(guardado: Guardado) {
  const lugar = empezarEn(guardado.a ?? desdeNombre(location.hash) ?? "/cl");
  const { pais } = partir(lugar.a);
  reponerAlmacenes(guardado.datos ?? {});
  reponerCharlas(guardado.charlas ?? []);
  guardarBorrador(guardado.borrador ?? "");
  // El tema lo puede cambiar el visor desde afuera; las escenas 3D se enteran por este aviso.
  new MutationObserver(() => window.dispatchEvent(new Event("pj:tema"))).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  // Mientras llegan los precios queda la portada fija de pagina.html.
  await pedirCatalogo(esPais(pais) ? pais : "cl").catch(() => null);
  createRoot(document.getElementById("raiz")!).render(<StrictMode><App inicial={lugar} /></StrictMode>);
  if (guardado.y) setTimeout(() => scrollTo({ top: guardado.y, behavior: "instant" }), 60);
}

const vivo = window.claude?.hot;
vivo?.snapshot?.(guardar);
if (vivo?.ready) vivo.ready((x) => void empezar((x ?? {}) as Guardado));
else void empezar((vivo?.data ?? {}) as Guardado);
