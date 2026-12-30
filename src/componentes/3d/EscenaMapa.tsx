"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { ExtrudeGeometry, Shape, Vector2, type Group, type MeshStandardMaterial, type PerspectiveCamera } from "three";
import mapa from "@/data/mapa.json";
import { LISTA_PAISES } from "@/lib/paises";
import type { PaisId } from "@/lib/tipos";
import { Lienzo } from "./Lienzo";
import { Resorte, seguir } from "./utiles";

type Props = { actual: PaisId; sobre: PaisId | null; oscuro: boolean; quieto: boolean; alElegir: (id: PaisId) => void; alPasar: (id: PaisId | null) => void; alListo: () => void };

const ACTIVOS = new Map(LISTA_PAISES.map((p) => [p.iso, p.id]));

function geometria(formas: number[][], alto: number) {
  const shapes = formas.map((f) => new Shape(Array.from({ length: f.length / 2 }, (_, i) => new Vector2(f[i * 2], f[i * 2 + 1]))));
  return new ExtrudeGeometry(shapes, { depth: alto, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.03, bevelOffset: -0.012, bevelSegments: 2, curveSegments: 1 });
}

function PaisActivo({ formas, id, actual, sobre, oscuro, quieto, orden, alElegir, alPasar }: { formas: number[][]; id: PaisId; orden: number } & Omit<Props, "alListo">) {
  const grupo = useRef<Group>(null);
  const material = useRef<MeshStandardMaterial>(null);
  const [alto] = useState(() => new Resorte(quieto ? 1 : 0.02, 90, 9));
  const espera = useRef(quieto ? 0 : 0.25 + orden * 0.13);
  const cuerpo = useMemo(() => geometria(formas, 0.34), [formas]);
  useEffect(() => () => cuerpo.dispose(), [cuerpo]);
  const elegido = id === actual;
  useFrame((_, dt) => {
    if (espera.current > 0) espera.current -= dt;
    const meta = espera.current > 0 ? 0.02 : sobre === id ? 2 : elegido ? 1.6 : 1;
    if (grupo.current) grupo.current.scale.z = Math.max(0.02, alto.paso(meta, dt));
  });
  return (
    <group ref={grupo}>
      <mesh
        geometry={cuerpo}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          alElegir(id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          alPasar(id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          alPasar(null);
          document.body.style.cursor = "";
        }}
      >
        <meshStandardMaterial ref={material} color={elegido || sobre === id ? "#ffd60a" : oscuro ? "#c9a800" : "#ffe45c"} roughness={0.45} />
      </mesh>
    </group>
  );
}

function Escena(props: Props) {
  const { oscuro, quieto, alListo } = props;
  const grupo = useRef<Group>(null);
  const { width, height } = useThree((s) => s.size);
  const camara = useThree((s) => s.camera) as PerspectiveCamera;
  const fondo = useMemo(() => geometria(mapa.filter((p) => !ACTIVOS.has(p.id)).flatMap((p) => p.formas), 0.1), []);
  useEffect(() => {
    alListo();
    return () => fondo.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame(({ pointer, clock }, dt) => {
    const alto = 2 * Math.tan((camara.fov * Math.PI) / 360);
    camara.position.set(0, -6.2, Math.max(9.6 / alto, 9.4 / (alto * (width / height))));
    camara.up.set(0, 1, 0);
    camara.lookAt(0, -0.25, 0);
    if (!grupo.current) return;
    const vaiven = quieto ? 0 : Math.sin(clock.elapsedTime * 0.35) * 0.05;
    grupo.current.rotation.y = seguir(grupo.current.rotation.y, pointer.x * 0.16 + vaiven, dt, 3);
    grupo.current.rotation.x = seguir(grupo.current.rotation.x, -pointer.y * 0.08, dt, 3);
  });
  return (
    <>
      <hemisphereLight args={["#ffffff", "#8d948f", oscuro ? 0.55 : 1]} />
      <directionalLight position={[-5, 4, 9]} intensity={oscuro ? 2.2 : 2.6} castShadow shadow-mapSize={[1024, 1024]} shadow-radius={6} shadow-bias={-0.0005} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-7, 7, 7, -7, 0.5, 26]} />
      </directionalLight>
      <group ref={grupo}>
        <mesh position={[0, 0, -0.03]} receiveShadow><planeGeometry args={[26, 26]} /><shadowMaterial opacity={oscuro ? 0.5 : 0.2} /></mesh>
        <mesh geometry={fondo} castShadow receiveShadow><meshStandardMaterial color={oscuro ? "#3b423b" : "#ffffff"} roughness={0.7} /></mesh>
        {mapa.filter((p) => ACTIVOS.has(p.id)).map((p, i) => <PaisActivo key={p.id} {...props} formas={p.formas} id={ACTIVOS.get(p.id)!} orden={i} />)}
      </group>
    </>
  );
}

export default function EscenaMapa({ className, alFallar, ...resto }: Props & { className?: string; alFallar: () => void }) {
  return <Lienzo className={className} alFallar={alFallar} fov={30} distancia={18} luz={resto.oscuro ? 0.3 : 0.45}><Escena {...resto} /></Lienzo>;
}
