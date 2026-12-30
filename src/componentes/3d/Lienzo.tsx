"use client";

import { Canvas, useFrame, type RootState } from "@react-three/fiber";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { NeutralToneMapping, PMREMGenerator } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { usePanel } from "@/lib/panel";

/** Reflejos suaves de estudio, sin bajar ninguna imagen. */
function ponerReflejos({ gl, scene }: RootState) {
  const generador = new PMREMGenerator(gl);
  const cuarto = new RoomEnvironment();
  scene.environment = generador.fromScene(cuarto, 0.04).texture;
  generador.dispose();
  cuarto.dispose();
}
function Luz({ fuerza }: { fuerza: number }) {
  useFrame(({ scene }) => {
    scene.environmentIntensity = fuerza;
  });
  return null;
}

/** Si el 3D falla en un teléfono, la página sigue con su versión plana. */
class SinRomper extends Component<{ alFallar?: () => void; children: ReactNode }, { roto: boolean }> {
  state = { roto: false };
  static getDerivedStateFromError() {
    return { roto: true };
  }
  componentDidCatch(e: unknown) {
    console.warn("Se apagó la escena 3D:", e);
    this.props.alFallar?.();
  }
  render() {
    return this.state.roto ? null : this.props.children;
  }
}

export function Lienzo({ children, className = "", fov = 28, distancia = 11, luz = 0.55, alFallar, tocar = "pan-y" }: { children: ReactNode; className?: string; fov?: number; distancia?: number; luz?: number; alFallar?: () => void; tocar?: "pan-y" | "auto" }) {
  const caja = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  // Con un panel encima no se dibuja: el teléfono queda libre para la cámara o el chat.
  const tapado = usePanel().cual !== null;
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "80px" });
    if (caja.current) o.observe(caja.current);
    return () => o.disconnect();
  }, []);
  return (
    <div ref={caja} className={className} aria-hidden="true">
      <SinRomper alFallar={alFallar}>
        <Canvas
          shadows="percentage"
          dpr={[1, 1.75]}
          frameloop={visible && !tapado ? "always" : "never"}
          camera={{ fov, position: [0, 0, distancia], near: 0.5, far: 60 }}
          gl={{ alpha: true, antialias: true, powerPreference: "high-performance", toneMapping: NeutralToneMapping }}
          style={{ touchAction: tocar }}
          onCreated={(estado) => {
            ponerReflejos(estado);
            estado.gl.domElement.addEventListener("webglcontextlost", () => alFallar?.(), { once: true });
          }}
        >
          <Luz fuerza={luz} />
          {children}
        </Canvas>
      </SinRomper>
    </div>
  );
}
