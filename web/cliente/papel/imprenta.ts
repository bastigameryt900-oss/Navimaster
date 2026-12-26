import { COLORES, NOCHE } from "@/lib/paleta";
import type { Punto } from "./cuentas";

/** Lo que va impreso en las hojas: se dibuja una vez en un lienzo y cada hoja usa su trozo. */
export type Imprenta = { lienzo: HTMLCanvasElement; en(nombre: string, x: number, y: number, w: number, h: number): (p: Punto) => Punto };
const [ANCHO, ALTO] = [2048, 1024];

export function imprenta(cuadros = 10): Imprenta {
  const lienzo = Object.assign(document.createElement("canvas"), { width: ANCHO, height: ALTO });
  const c = lienzo.getContext("2d")!;
  c.fillStyle = "#f8f8ff";
  c.fillRect(0, 0, ANCHO, ALTO);
  const sitios: Record<string, [number, number, number, number]> = { direccion: [0, 0, 1040, 112] };

  c.fillStyle = NOCHE;
  c.font = "700 74px Asap, sans-serif";
  c.textBaseline = "middle";
  c.fillText("aurorastudios.shop", 92, 60);
  // El candado.
  c.fillRect(30, 50, 40, 32);
  c.lineWidth = 8;
  c.strokeStyle = NOCHE;
  c.beginPath();
  c.arc(50, 50, 13, Math.PI, 0);
  c.stroke();

  // La función del flipbook: un pájaro de papel cruza los cerros.
  const [w, h] = [252, 400];
  for (let n = 0; n < cuadros; n++) {
    const [x, y] = [(n % 8) * (w + 4), 120 + Math.floor(n / 8) * (h + 8)];
    sitios[`cuadro${n}`] = [x, y, w, h];
    const u = n / cuadros;
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.translate(x, y);
    c.fillStyle = COLORES.celeste;
    c.fillRect(0, 0, w, h);
    c.fillStyle = COLORES.amarillo;
    c.beginPath();
    c.arc(178, 108, 46, 0, 7);
    c.fill();
    const cerro = (alto: number, color: string, vel: number, fase: number) => {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, h);
      for (let i = 0; i <= w; i += 6) c.lineTo(i, h - alto - Math.sin(((i / w + u * vel) * 2 + fase) * Math.PI) * 26);
      c.lineTo(w, h);
      c.fill();
    };
    cerro(150, COLORES.azul, 1, 0.3);
    cerro(92, COLORES.verde, 1, 1.1);
    cerro(46, COLORES.verdeHondo, 2, 0.2);
    c.fillStyle = "#fff";
    for (const [nx, ny, r] of [[0.2, 70, 20], [0.75, 190, 15]]) {
      const cx = ((((nx - u) % 1) + 1) % 1) * (w + 90) - 45;
      for (const [dx, k] of [[-1, 0.75], [0, 1], [1, 0.7]]) {
        c.beginPath();
        c.arc(cx + dx * r, ny, r * k, 0, 7);
        c.fill();
      }
      c.fillRect(cx - r * 1.7, ny, r * 3.4, r * 0.75);
    }
    // El pájaro: cuerpo y dos alas que suben y bajan.
    const ala = Math.sin(u * Math.PI * 4);
    const by = 205 + Math.cos(u * Math.PI * 4) * 12;
    c.fillStyle = COLORES.rojo;
    c.beginPath();
    c.moveTo(196, by - 6);
    c.lineTo(60, by - 26);
    c.lineTo(92, by + 22);
    c.lineTo(170, by + 16);
    c.fill();
    c.fillStyle = COLORES.rojoHondo;
    c.beginPath();
    c.moveTo(150, by - 4);
    c.lineTo(92, by - 6);
    c.lineTo(76, by - ala * 84);
    c.fill();
    c.fillStyle = COLORES.naranja;
    c.beginPath();
    c.moveTo(158, by);
    c.lineTo(100, by + 4);
    c.lineTo(106, by - ala * 96);
    c.fill();
    c.fillStyle = COLORES.amarillo;
    c.beginPath();
    c.moveTo(194, by - 7);
    c.lineTo(226, by + 2);
    c.lineTo(188, by + 8);
    c.fill();
    c.fillStyle = NOCHE;
    c.beginPath();
    c.arc(178, by - 1, 5, 0, 7);
    c.fill();
    // Lo que lleva el video.
    c.fillStyle = "#ffffff80";
    c.fillRect(20, h - 26, w - 40, 8);
    c.fillStyle = "#fff";
    c.fillRect(20, h - 26, (w - 40) * u, 8);
    c.restore();
  }
  return {
    lienzo,
    en(nombre, x, y, w, h) {
      const [px, py, pw, ph] = sitios[nombre];
      return ([u, v]) => [(px + 1 + ((u - x) / w) * (pw - 2)) / ANCHO, 1 - (py + ph - 1 - ((v - y) / h) * (ph - 2)) / ALTO];
    },
  };
}
