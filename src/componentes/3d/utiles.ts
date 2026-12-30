import { CanvasTexture, SRGBColorSpace } from "three";

/** Resorte amortiguado: da el rebote natural sin depender de una biblioteca de animación. */
export class Resorte {
  x: number;
  v = 0;
  constructor(
    inicio: number,
    private rigidez = 130,
    private freno = 13,
  ) {
    this.x = inicio;
  }
  paso(meta: number, dt: number) {
    // Dos medios pasos: estable aunque el teléfono baje a 20 cuadros por segundo.
    const h = Math.min(dt, 1 / 20) / 2;
    for (let i = 0; i < 2; i++) {
      this.v += (this.rigidez * (meta - this.x) - this.freno * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  /** Choca contra el piso y rebota. Avisa si el golpe fue fuerte. */
  rebotar(piso: number): boolean {
    if (this.x >= piso) return false;
    this.x = piso;
    this.v = Math.abs(this.v) > 0.6 ? -this.v * 0.32 : 0;
    return Math.abs(this.v) > 0.5;
  }
  empujar(v: number) {
    this.v += v;
  }
}

/** Acerca `x` a `meta` de forma suave e independiente de los cuadros por segundo. */
export const seguir = (x: number, meta: number, dt: number, rapidez = 6) => x + (meta - x) * (1 - Math.exp(-rapidez * dt));

export const familia = () => getComputedStyle(document.body).fontFamily;

export type Texto = { simbolo?: string; texto: string; fondo?: string; color: string; ancho?: number };

/** Un cartel dibujado en canvas para pegarlo dentro de la escena 3D. */
export class Cartel {
  textura: CanvasTexture;
  private x: CanvasRenderingContext2D;
  private ultimo = "";
  constructor(
    private w: number,
    private h: number,
  ) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    this.x = c.getContext("2d")!;
    this.textura = new CanvasTexture(c);
    this.textura.colorSpace = SRGBColorSpace;
    this.textura.anisotropy = 8;
  }
  async pintar(t: Texto) {
    const huella = JSON.stringify(t);
    if (huella === this.ultimo) return;
    this.ultimo = huella;
    const fam = familia();
    await document.fonts.load(`900 condensed 100px ${fam}`).catch(() => {});
    if (huella !== this.ultimo) return;
    const { x, w, h } = this;
    x.clearRect(0, 0, w, h);
    if (t.fondo) {
      x.fillStyle = t.fondo;
      x.beginPath();
      x.roundRect(0, 0, w, h, h * 0.06);
      x.fill();
    }
    x.fillStyle = t.color;
    x.textBaseline = "alphabetic";
    const margen = w * 0.07;
    let cuerpo = h * (t.simbolo === undefined ? 0.62 : 0.92);
    const poner = (s: number) => (x.font = `900 ${t.simbolo === undefined ? "semi-condensed" : "extra-condensed"} ${s}px ${fam}`);
    const medir = () => {
      poner(cuerpo);
      const n = x.measureText(t.texto).width;
      if (!t.simbolo) return { n, s: 0 };
      poner(cuerpo * 0.5);
      return { n, s: x.measureText(t.simbolo).width + cuerpo * 0.05 };
    };
    let m = medir();
    while (m.n + m.s > w - 2 * margen && cuerpo > 10) {
      cuerpo *= 0.95;
      m = medir();
    }
    const izq = (w - m.n - m.s) / 2;
    const base = h / 2 + cuerpo * 0.345;
    if (t.simbolo) {
      poner(cuerpo * 0.5);
      x.fillText(t.simbolo, izq, base - cuerpo * 0.335);
    }
    poner(cuerpo);
    x.fillText(t.texto, izq + m.s, base);
    this.textura.needsUpdate = true;
  }
  soltar() {
    this.textura.dispose();
  }
}
