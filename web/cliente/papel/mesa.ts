import { azarDe, entre, giraX, giraY, giraZ, mezcla, mirar, mueve, perspectiva, por, porM4, suave, tramo, type Afin, type M4, type Punto, type V3 } from "./cuentas";
import { imprenta } from "./imprenta";
import { ampolleta, flipbook, OCULTA, pagina, robot, teatro, telefono, type Cual, type Gesto, type Modelo } from "./modelos";
import { matricesPara, type Caja } from "./pincel";
import { disco, rect, redondeado, Taller, type Tinta } from "./taller";

export const HACEN: Record<Cual, (t: Taller, i: ReturnType<typeof imprenta>) => Modelo> = { bots: robot, web: pagina, apps: telefono, reels: flipbook, video: teatro, medida: ampolleta };
/** Cuánto se acerca la cámara a cada modelo ya armado, y a qué altura lo mira. */
const VISTA: Record<Cual, { alto: number; medio: number; gira: number }> = {
  bots: { alto: 5.1, medio: 1.98, gira: -0.12 },
  web: { alto: 4.7, medio: 1.35, gira: -0.16 },
  apps: { alto: 5.2, medio: 2.05, gira: -0.1 },
  reels: { alto: 5.0, medio: 1.75, gira: -0.06 },
  video: { alto: 5.1, medio: 1.6, gira: -0.1 },
  medida: { alto: 5.3, medio: 1.95, gira: 0 },
};
export const FOV = (24 * Math.PI) / 180;
/** Un modelo entra por la derecha como hoja, se arma, se desarma y sale por la izquierda. */
const PASO = 11;

export type EstadoMesa = {
  /** Qué modelo toca: 2 es el tercero armado, y 2,5 es el cambio al cuarto. */
  p: number;
  s: number;
  dia: number;
  gesto: Gesto;
};

/** Una mesa de corte con sus herramientas. Sobre ella se arma cada servicio desde una hoja plana. */
export function mesa(cuales: Cual[], ancho = 22, fondo = 12) {
  const t = new Taller();
  const tinta = imprenta();
  const a = azarDe(23);

  // ---------- La plancha verde, con su cuadrícula ----------
  const plancha = t.nueva(por(mueve(0, 0, fondo * 0.06), giraX(-Math.PI / 2)));
  t.hoja(redondeado(-ancho / 2, -fondo / 2, ancho, fondo, 0.5, 6), { color: "verdeHondo", canto: "verde", grosor: 0.14, m: mueve(0, 0, -0.07) });
  const raya = (x0: number, y0: number, x1: number, y1: number, g: number, c: Tinta = "verde", tono = 0.8) => {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const l = Math.hypot(dx, dy);
    const [nx, ny] = [(-dy / l) * g * 0.5, (dx / l) * g * 0.5];
    t.cara([[x0 + nx, y0 + ny, 0.012], [x0 - nx, y0 - ny, 0.012], [x1 - nx, y1 - ny, 0.012], [x1 + nx, y1 + ny, 0.012]], c, { tono });
  };
  const [bx, by] = [ancho / 2 - 0.7, fondo / 2 - 0.7];
  const [nx, ny] = [Math.floor(bx), Math.floor(by)];
  for (let x = -nx; x <= nx; x++) raya(x, -by, x, by, x % 5 ? 0.018 : 0.045);
  for (let y = -ny; y <= ny; y++) raya(-bx, y, bx, y, y % 5 ? 0.018 : 0.045);
  for (const [x0, y0, x1, y1] of [[-bx, -by, bx, -by], [bx, -by, bx, by], [bx, by, -bx, by], [-bx, by, -bx, -by]]) raya(x0, y0, x1, y1, 0.06, "amarillo", 1);
  // La reglita del borde.
  for (let i = 0; i <= nx * 10; i++) {
    const x = -nx + i * 0.2;
    if (x <= nx) raya(x, -by, x, -by + (i % 5 ? 0.12 : 0.26), 0.022, "amarillo", 1);
  }

  // ---------- Lo que siempre anda por la mesa ----------
  const sobre = (x: number, z: number, giro: number, alto = 0.03) => por(mueve(x, alto, z), giraY(giro), giraX(-Math.PI / 2));
  const grande = ancho > 15;
  // La regla, con sus marcas.
  t.nueva(grande ? sobre(-7.6, 1.2, 1.42) : sobre(-ancho / 2 + 0.95, 0.4, 1.5));
  t.hoja(rect(-2.6, -0.36, 5.2, 0.72), { color: "amarillo", grosor: 0.07 });
  for (let i = 0; i <= 25; i++) t.cara([[-2.5 + i * 0.2, 0.36, 0.04], [-2.5 + i * 0.2, 0.36 - (i % 5 ? 0.16 : 0.3), 0.04], [-2.47 + i * 0.2, 0.36 - (i % 5 ? 0.16 : 0.3), 0.04], [-2.47 + i * 0.2, 0.36, 0.04]], "noche");
  t.hoja(disco(2.36, -0.12, 0.1, 14), { color: "verdeHondo", grosor: 0.01, m: mueve(0, 0, 0.04) });
  // Las tijeras: dos hojas que se cruzan en un remache.
  const tijera = grande ? sobre(-3.0, 3.1, -0.75, 0.13) : sobre(ancho / 2 - 1.2, fondo / 2 - 0.5, 0.62, 0.06);
  const hojas = [-1, 1].map((l) => {
    const p = t.nueva();
    t.hoja([[-0.1 * l, -0.2], [0.13 * l, -0.2], [0.16 * l, 0.2], [0, 1.75], [-0.05 * l, 1.7]].sort(() => 0) as Punto[], { color: "blanco", canto: "celesteClaro", grosor: 0.05, tono: l > 0 ? 1 : 0.92 });
    const ojo: Punto[] = disco(-0.36 * l, -1.05, 0.44, 22);
    t.hoja(ojo, { color: "rojo", grosor: 0.1, huecos: [[...disco(-0.36 * l, -1.05, 0.25, 18)].reverse()] });
    t.hoja([[-0.12 * l, -0.12], [0.1 * l, -0.12], [-0.06 * l, -0.84], [-0.34 * l, -0.7]] as Punto[], { color: "rojo", grosor: 0.1 });
    return p;
  });
  const remache = t.nueva();
  t.hoja(disco(0, 0, 0.09, 14), { color: "amarillo", grosor: 0.05, m: mueve(0, 0, 0.08) });
  // Recortes sueltos.
  const RETAZOS: Tinta[] = ["rojo", "amarillo", "celeste", "naranja", "azul", "blanco"];
  for (let i = 0; i < (grande ? 20 : 9); i++) {
    const x = a.de(-ancho / 2 + 1, ancho / 2 - 1);
    const z = a.de(-fondo / 2 + 1.2, fondo / 2 - 0.4);
    if (Math.abs(x) < 3.4 && z > -2.6 && z < 3.1) continue;
    t.nueva(sobre(x, z, a() * 6.3, 0.022 + a() * 0.02));
    const g = a.de(0.12, 0.3);
    t.hoja(i % 3 ? [[-g, -g * 0.6], [g, -g * 0.8], [g * a.de(-0.4, 0.8), g]] : rect(-g * 1.3, -g * 0.3, g * 2.6, g * 0.6), { color: RETAZOS[i % 6], grosor: 0.02 });
  }
  void plancha;

  const fijas = t.van;
  const modelos = cuales.map((c) => {
    const desde = t.van;
    const mueveEl = HACEN[c](t, tinta);
    return { c, desde, hasta: t.van, mueveEl };
  });
  const figura = t.lista();
  const matrices = matricesPara(figura.piezas);
  const pon = (i: number, m: Afin) => matrices.set(m, i * 12);
  for (let i = 0; i < fijas; i++) pon(i, mueve(0));
  const caja: Caja = { centro: [0, 1.9, fondo * 0.06], mide: [ancho + 1, 6.2, fondo + 1] };

  /** Cómo está el modelo `i` cuando la cuenta va en `p`: cuánto se ha armado y dónde anda. */
  const como = (p: number, i: number) => {
    const d = p - i;
    const lejos = Math.abs(d);
    return { k: 1 - tramo(lejos, 0.2, 0.46), corre: -Math.sign(d) * suave(tramo(lejos, 0.4, 0.6)) * PASO, fuera: lejos >= 0.6 };
  };
  return {
    figura,
    caja,
    estampa: tinta.lienzo,
    /** Los modelos que se ven y dónde están, para saber cuál se tocó. */
    mover({ p, s, gesto }: EstadoMesa) {
      let cambio = 0;
      for (const [i, m] of modelos.entries()) {
        const { k, corre, fuera } = como(p, i);
        if (fuera) for (let j = m.desde; j < m.hasta; j++) pon(j, OCULTA);
        else m.mueveEl(pon, mueve(corre, 0.02, 0), k, s, gesto);
        cambio = Math.max(cambio, Math.min(1, Math.abs(corre) / 2));
      }
      // Las tijeras abren y cierran mientras cambia la hoja.
      const abre = 0.2 + 0.34 * Math.abs(Math.sin(s * 5)) * cambio;
      hojas.forEach((h, i) => pon(h, por(tijera, mueve(0, 0, i * 0.055), giraZ((i ? 1 : -1) * abre))));
      pon(remache, tijera);
      return matrices;
    },
    /** La cámara: mira la hoja desde arriba y baja a medida que el modelo se para. `corre` lo aparta hacia un lado. */
    camara({ p, gesto }: EstadoMesa, w: number, h: number, corre: Punto = [0, 0], cerca = 1): { vista: M4; ojo: V3 } {
      const i = entre(Math.round(p), 0, cuales.length - 1);
      const [j, f] = [entre(Math.floor(p), 0, cuales.length - 1), entre(p - Math.floor(p))];
      const [v0, v1] = [VISTA[cuales[j]], VISTA[cuales[Math.min(j + 1, cuales.length - 1)]]];
      const v = { alto: mezcla(v0.alto, v1.alto, suave(f)), medio: mezcla(v0.medio, v1.medio, suave(f)), gira: mezcla(v0.gira, v1.gira, suave(f)) };
      const { k } = como(p, i);
      const para = suave(tramo(k, 0.12, 0.86));
      const baja = mezcla(1.02, 0.36, para);
      const giro = v.gira * para + gesto.mira[0] * 0.06;
      // Plana, la hoja es más ancha: la cámara se aleja lo justo para que quepa.
      const alto = Math.max(mezcla(7.4, v.alto, para), (mezcla(8.4, 5.6, para) * h) / (w * (1 - Math.abs(corre[0]))));
      const lejos = alto / cerca / 2 / Math.tan(FOV / 2);
      const a: V3 = [0, mezcla(0.1, v.medio, para), 0];
      const ojo: V3 = [Math.sin(giro) * Math.cos(baja) * lejos, a[1] + Math.sin(baja) * lejos, Math.cos(giro) * Math.cos(baja) * lejos];
      return { vista: porM4(perspectiva(FOV, w / h, 3, lejos + 30, [-corre[0], -corre[1]]), mirar(ojo, a)), ojo };
    },
  };
}
