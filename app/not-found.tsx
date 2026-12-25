import { BotonEnlace } from "@/components/ui/Boton";
import { Marca } from "@/components/ui/Iconos";

export default function NoEncontrada() {
  return (
    <main className="contenido vacio">
      <Marca />
      <h1>Aquí no hay nada</h1>
      <p>La página que buscas no existe o cambió de lugar.</p>
      <BotonEnlace href="/">Ir al inicio</BotonEnlace>
    </main>
  );
}
