"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { Group, PerspectiveCamera } from "three";
import { Lienzo } from "./Lienzo";
import { pedirFigura, type Figura } from "./figura";
import { Resorte, seguir } from "./utiles";

type Props = { foto: string; oscuro: boolean; quieto: boolean; alListo: () => void };

/** El producto sobre un pedestal: se gira arrastrando y vuelve solo a mirar de frente. */
function Escena({ foto, oscuro, quieto, alListo }: Props) {
  const [figura, setFigura] = useState<Figura | null>(null);
  const giro = useRef<Group>(null);
  const agarre = useRef({ activo: false, x: 0, vuelta: 0, impulso: 0 });
  const [caida] = useState(() => new Resorte(quieto ? 0 : 0.28, 110, 10));
  const { width, height } = useThree((s) => s.size);
  const camara = useThree((s) => s.camera) as PerspectiveCamera;

  useEffect(() => {
    let sigue = true;
    pedirFigura(foto).then((f) => {
      if (!sigue) return;
      setFigura(f);
      requestAnimationFrame(() => requestAnimationFrame(alListo));
    }, () => {});
    return () => {
      sigue = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foto]);

  useEffect(() => {
    const a = agarre.current;
    const mover = (e: PointerEvent) => {
      if (!a.activo) return;
      const dx = e.clientX - a.x;
      a.x = e.clientX;
      a.vuelta += dx * 0.011;
      a.impulso = dx * 0.6;
    };
    const soltar = () => {
      a.activo = false;
    };
    window.addEventListener("pointermove", mover, { passive: true });
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    return () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
    };
  }, []);

  const agarrar = (e: ThreeEvent<PointerEvent>) => {
    Object.assign(agarre.current, { activo: true, x: e.nativeEvent.clientX, impulso: 0 });
  };

  useFrame(({ clock }, dt) => {
    const alto = 2 * Math.tan((camara.fov * Math.PI) / 360);
    camara.position.set(0, 1.62, Math.max(3.5 / alto, 3 / (alto * (width / height))) + 1.2);
    camara.lookAt(0, 1.18, 0);
    const g = giro.current;
    const a = agarre.current;
    if (!g) return;
    if (!a.activo) {
      a.vuelta += a.impulso * dt;
      a.impulso *= Math.exp(-2.6 * dt);
      if (Math.abs(a.impulso) < 0.2) {
        // Vuelve a la vuelta completa más cercana, con un balanceo leve.
        const frente = Math.round(a.vuelta / (Math.PI * 2)) * Math.PI * 2 + (quieto ? -0.25 : Math.sin(clock.elapsedTime * 0.7) * 0.42);
        a.vuelta = seguir(a.vuelta, frente, dt, 2.4);
      }
    }
    g.rotation.y = a.vuelta;
    g.position.y = 0.36 + Math.max(0, caida.paso(0, dt));
  });

  const escala = figura ? Math.min(2.2 / figura.alto, 1.9 / figura.ancho) : 1;
  return (
    <>
      <hemisphereLight args={["#ffffff", oscuro ? "#20241f" : "#ffe680", oscuro ? 0.6 : 0.95]} />
      <directionalLight position={[-3, 6, 5]} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} shadow-radius={8} shadow-bias={-0.0004} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-3, 3, 4, -2, 0.5, 18]} />
      </directionalLight>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, 0]} receiveShadow><planeGeometry args={[14, 14]} /><shadowMaterial opacity={oscuro ? 0.5 : 0.22} /></mesh>
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow><cylinderGeometry args={[1.18, 1.22, 0.34, 72]} /><meshStandardMaterial color={oscuro ? "#3a403a" : "#ffffff"} roughness={0.5} /></mesh>
      <group ref={giro} onPointerDown={agarrar}>
        {figura && (
          <mesh geometry={figura.cuerpo} scale={[escala, escala, 2.2]} castShadow>
            <meshStandardMaterial attach="material-0" map={figura.cara} roughness={0.35} envMapIntensity={0.8} />
            <meshStandardMaterial attach="material-1" color="#ffffff" roughness={0.25} />
          </mesh>
        )}
        {/* Zona invisible más grande que el producto, para agarrarlo cómodo con el dedo. */}
        <mesh position={[0, 1.1, 0]} visible={false}><boxGeometry args={[3, 2.8, 1.2]} /></mesh>
      </group>
    </>
  );
}

export default function EscenaProducto({ className = "", alFallar, ...resto }: Props & { className?: string; alFallar: () => void }) {
  return <Lienzo className={`cursor-grab active:cursor-grabbing ${className}`} alFallar={alFallar} fov={30} luz={resto.oscuro ? 0.4 : 0.55}><Escena {...resto} /></Lienzo>;
}
