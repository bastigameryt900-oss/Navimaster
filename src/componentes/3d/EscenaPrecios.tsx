"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { ExtrudeGeometry, Shape, type Group, type Mesh, type PerspectiveCamera } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Lienzo } from "./Lienzo";
import { pedirFigura, type Figura } from "./figura";
import { Cartel, Resorte, seguir } from "./utiles";

export type ColumnaPrecio = { t: string; nombre: string; valor: number | null; simbolo: string; texto: string; gana: boolean };
export type Cuadro = { id: string; foto: string; columnas: ColumnaPrecio[] };

const PASO = 1.2;
const LADO = 0.98;
const ALTO_MAX = 2.25;
const PISO = 0.1;

const COLORES = {
  claro: { columna: "#ffffff", gana: "#161816", repisa: "#f7f8f8", tapa: "#161816", texto: "#111311", nombre: "#ffffff", sombra: 0.24 },
  oscuro: { columna: "#4a504a", gana: "#ffd60a", repisa: "#2a2f2a", tapa: "#0c0e0c", texto: "#f3f5ef", nombre: "#f3f5ef", sombra: 0.5 },
};

/** Cuerpo de la columna: un rectángulo redondeado que se estira hacia arriba sin deformar las esquinas. */
function geometriaColumna() {
  const [m, r] = [LADO / 2, 0.075];
  const s = new Shape();
  s.moveTo(-m + r, -m);
  s.lineTo(m - r, -m).quadraticCurveTo(m, -m, m, -m + r);
  s.lineTo(m, m - r).quadraticCurveTo(m, m, m - r, m);
  s.lineTo(-m + r, m).quadraticCurveTo(-m, m, -m, m - r);
  s.lineTo(-m, -m + r).quadraticCurveTo(-m, -m, -m + r, -m);
  const g = new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 5 });
  g.rotateX(-Math.PI / 2);
  return g;
}

function Columna({ x, dato, maximo, oscuro, alCrecer, indice, quieto }: { x: number; dato: ColumnaPrecio; maximo: number; oscuro: boolean; alCrecer: (alto: number) => void; indice: number; quieto: boolean }) {
  const cuerpo = useRef<Mesh>(null);
  const tapa = useRef<Mesh>(null);
  const cartel = useRef<Mesh>(null);
  const [formas] = useState(() => ({ cuerpo: geometriaColumna(), tapa: new RoundedBoxGeometry(LADO, 0.3, LADO, 4, 0.075) }));
  const [precio] = useState(() => new Cartel(512, 232));
  const [nombre] = useState(() => new Cartel(512, 104));
  const [resorte] = useState(() => new Resorte(PISO, 95 - indice * 5, 11));
  const giro = useRef(1);
  const c = COLORES[oscuro ? "oscuro" : "claro"];

  useEffect(() => {
    giro.current = 0;
    const fondo = dato.gana ? (oscuro ? "#111311" : "#ffd60a") : undefined;
    const color = dato.gana ? (oscuro ? "#ffd60a" : "#111311") : c.texto;
    const reloj = setTimeout(() => void precio.pintar(dato.valor === null ? { simbolo: "", texto: "no está", color: c.texto } : { simbolo: dato.simbolo, texto: dato.texto, fondo, color }), quieto ? 0 : 130 + indice * 60);
    void nombre.pintar({ texto: dato.nombre, color: c.nombre });
    return () => clearTimeout(reloj);
  }, [dato, oscuro, precio, nombre, c, indice, quieto]);
  useEffect(() => () => {
    precio.soltar();
    nombre.soltar();
    formas.cuerpo.dispose();
    formas.tapa.dispose();
  }, [precio, nombre, formas]);

  useFrame((_, dt) => {
    const meta = dato.valor === null ? PISO : Math.max(PISO, (dato.valor / maximo) * ALTO_MAX);
    const h = Math.max(0.06, quieto ? meta : resorte.paso(meta, dt));
    alCrecer(h);
    if (cuerpo.current) cuerpo.current.scale.y = Math.max(0.01, h - 0.15);
    if (tapa.current) tapa.current.position.y = h - 0.15;
    giro.current = quieto ? 1 : Math.min(1, giro.current + dt * 2.6);
    if (cartel.current) {
      cartel.current.position.y = Math.max(0.27, h - 0.33);
      cartel.current.scale.y = Math.max(0.02, Math.abs(Math.cos(giro.current * Math.PI)));
    }
  });
  const color = dato.gana ? c.gana : c.columna;
  return (
    <group position={[x, 0, 0]}>
      <mesh ref={cuerpo} geometry={formas.cuerpo} castShadow receiveShadow><meshStandardMaterial color={color} roughness={dato.gana ? 0.32 : 0.62} /></mesh>
      <mesh ref={tapa} geometry={formas.tapa} castShadow receiveShadow><meshStandardMaterial color={color} roughness={dato.gana ? 0.32 : 0.62} /></mesh>
      <mesh ref={cartel} position={[0, 1, LADO / 2 + 0.006]}><planeGeometry args={[0.88, 0.4]} /><meshBasicMaterial map={precio.textura} transparent toneMapped={false} /></mesh>
      <mesh position={[0, -0.19, 0.913]}><planeGeometry args={[1.12, 0.2275]} /><meshBasicMaterial map={nombre.textura} transparent toneMapped={false} /></mesh>
    </group>
  );
}

/** La figura del producto: cae sobre la columna más barata y se va volando cuando le toca al siguiente. */
function Producto({ foto, activa, x, altura, quieto, alListo, alTocar }: { foto: string; activa: boolean; x: number; altura: () => number; quieto: boolean; alListo: () => void; alTocar?: () => void }) {
  const [figura, setFigura] = useState<Figura | null>(null);
  const grupo = useRef<Group>(null);
  const [y] = useState(() => new Resorte(quieto ? 0 : 4.2, 120, 11.5));
  const [vaiven] = useState(() => new Resorte(quieto ? 0 : 0.5, 60, 5));
  const espera = useRef(quieto ? 0 : 0.34);
  useEffect(() => {
    let sigue = true;
    pedirFigura(foto).then((f) => {
      if (!sigue) return;
      setFigura(f);
      alListo();
    }, alListo);
    return () => {
      sigue = false;
    };
    // `alListo` solo avisa la primera vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foto]);
  useFrame(({ clock }, dt) => {
    const g = grupo.current;
    if (!g || !figura) return;
    if (espera.current > 0) {
      espera.current -= dt;
      g.visible = false;
      return;
    }
    y.paso(activa ? 0 : 5.4, dt);
    // El piso es la columna: al caer no la atraviesa, rebota.
    if (activa && y.rebotar(0)) vaiven.empujar(1.1);
    g.visible = y.x < 5;
    g.position.set(x, altura() + Math.max(0, y.x), 0.02);
    g.rotation.z = vaiven.paso(0, dt) * 0.35;
    g.rotation.y = quieto ? 0 : Math.sin(clock.elapsedTime * 0.8) * 0.16 + (activa ? 0 : y.x * 0.7);
  });
  const escala = figura ? Math.min(1.55 / figura.alto, 1.24 / figura.ancho) : 1;
  return (
    <group ref={grupo} visible={false}>
      {figura && (
        <mesh
          geometry={figura.cuerpo}
          scale={[escala, escala, 1.5]}
          castShadow
          onClick={(e) => {
            e.stopPropagation();
            alTocar?.();
          }}
          onPointerOver={() => alTocar && (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "")}
        >
          <meshStandardMaterial attach="material-0" map={figura.cara} roughness={0.42} envMapIntensity={0.7} />
          <meshStandardMaterial attach="material-1" color="#ffffff" roughness={0.3} />
        </mesh>
      )}
    </group>
  );
}

function Repisa({ ancho, oscuro }: { ancho: number; oscuro: boolean }) {
  const c = COLORES[oscuro ? "oscuro" : "claro"];
  const formas = useMemo(() => ({ tabla: new RoundedBoxGeometry(ancho, 0.16, 1.72, 3, 0.03), riel: new RoundedBoxGeometry(ancho, 0.32, 0.07, 3, 0.02) }), [ancho]);
  useEffect(() => () => Object.values(formas).forEach((f) => f.dispose()), [formas]);
  return (
    <>
      <mesh geometry={formas.tabla} position={[0, -0.08, 0]} castShadow receiveShadow><meshStandardMaterial color={c.repisa} roughness={0.5} metalness={0.1} /></mesh>
      <mesh geometry={formas.riel} position={[0, -0.19, 0.875]} castShadow><meshStandardMaterial color={c.tapa} roughness={0.38} /></mesh>
    </>
  );
}

function Escena({ cuadro, previo, oscuro, quieto, alListo, alTocar }: Props) {
  const grupo = useRef<Group>(null);
  const alturas = useRef<number[]>([]);
  const mira = useRef({ x: 0, y: 0, viva: false });
  const { width, height } = useThree((s) => s.size);
  const camara = useThree((s) => s.camera) as PerspectiveCamera;
  const n = cuadro.columnas.length;
  const ancho = n * PASO + 0.34;
  const maximo = Math.max(...cuadro.columnas.map((c) => c.valor ?? 0));
  const donde = (c: Cuadro) => Math.max(0, c.columnas.findIndex((x) => x.gana));

  useEffect(() => {
    const seguirDedo = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mira.current = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1, viva: true };
    };
    window.addEventListener("pointermove", seguirDedo, { passive: true });
    return () => window.removeEventListener("pointermove", seguirDedo);
  }, []);

  useFrame(({ clock }, dt) => {
    // Siempre entra completa, sea un teléfono angosto o una pantalla ancha.
    const alto = 2 * Math.tan((camara.fov * Math.PI) / 360);
    const lejos = Math.max(4.75 / alto, (ancho + 0.5) / (alto * (width / height)));
    camara.position.set(0, 2.05, lejos + 0.9);
    camara.lookAt(0, 1.52, 0);
    const g = grupo.current;
    if (!g) return;
    const m = mira.current;
    const [ry, rx] = quieto ? [-0.2, 0] : m.viva ? [m.x * 0.34, m.y * 0.07] : [Math.sin(clock.elapsedTime * 0.42) * 0.24, 0];
    g.rotation.y = seguir(g.rotation.y, ry, dt, 3.2);
    g.rotation.x = seguir(g.rotation.x, rx, dt, 3.2);
  });
  const c = COLORES[oscuro ? "oscuro" : "claro"];
  const x = (i: number) => (i - (n - 1) / 2) * PASO;
  return (
    <group ref={grupo}>
      <hemisphereLight args={["#ffffff", oscuro ? "#20241f" : "#ffe680", oscuro ? 0.5 : 0.85]} />
      <directionalLight position={[-3.4, 7, 6.5]} intensity={oscuro ? 2.3 : 2.5} castShadow shadow-mapSize={[1024, 1024]} shadow-radius={7} shadow-bias={-0.0004} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-5.5, 5.5, 6, -3.5, 0.5, 22]} />
      </directionalLight>
      {/* La pared: no se ve, solo recibe las sombras. */}
      <mesh position={[0, 1.2, -1.15]} receiveShadow><planeGeometry args={[18, 12]} /><shadowMaterial opacity={c.sombra} /></mesh>
      <Repisa ancho={ancho} oscuro={oscuro} />
      {cuadro.columnas.map((d, i) => <Columna key={d.t} x={x(i)} dato={d} maximo={maximo} indice={i} oscuro={oscuro} alCrecer={(h) => { alturas.current[i] = h; }} quieto={quieto} />)}
      {[previo, cuadro].map((k) => k && (k === cuadro || k.id !== cuadro.id) && (
        <Producto key={k.id} foto={k.foto} activa={k === cuadro} x={x(donde(k))} altura={() => alturas.current[donde(k)] ?? 0} quieto={quieto} alListo={alListo} alTocar={k === cuadro ? alTocar : undefined} />
      ))}
    </group>
  );
}

type Props = { cuadro: Cuadro; previo: Cuadro | null; oscuro: boolean; quieto: boolean; alListo: () => void; alTocar?: () => void };

export default function EscenaPrecios({ className, alFallar, ...resto }: Props & { className?: string; alFallar: () => void }) {
  return <Lienzo className={`orilla-suave ${className ?? ""}`} alFallar={alFallar} luz={resto.oscuro ? 0.35 : 0.5}><Escena {...resto} /></Lienzo>;
}
