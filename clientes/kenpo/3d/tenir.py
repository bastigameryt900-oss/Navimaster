"""Tiñe la tela blanca con el color de cada grado.
  python tenir.py luces/ salida/ --piezas nudo,franja,... --colores naranjo,negro [--reduce 1.0] [--formato webp]
Color final = luz * tinte + brillo. La luz rebotada en los pliegues toma más color."""
import argparse, os
import numpy as np
from PIL import Image

# Tinte de la tela (sRGB) y cuánto brilla cada grado.
COLORES = {
    "blanco":   ((255, 251, 240), 0.30),
    "amarillo": ((255, 208, 0),   0.35),
    "naranjo":  ((255, 118, 14),  0.35),
    "purpura":  ((132, 44, 196),  0.50),
    "azul":     ((20, 88, 232),   0.50),
    "verde":    ((0, 150, 72),    0.50),
    "cafe":     ((126, 66, 28),   0.45),
    "negro":    ((25, 25, 30),    0.42),
    "rojo":     ((220, 28, 32),   0.45),
}


def lineal(c):
    c = np.asarray(c, np.float32) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def lee(ruta):
    im = np.load(ruta).astype(np.float32)
    return im[..., :3], im[..., 3]


def tenir(luz, brillo, alfa, color, ganancia=1.0):
    (rgb, br), a = COLORES[color], np.maximum(alfa, 1e-4)[..., None]
    L = (luz / a).mean(axis=2) / 0.62 * (ganancia or 1)   # luz que llega a la tela
    if ganancia == 0: L = L * 0.97 / np.percentile(L[alfa > 0.99], 88)
    G = (brillo / a).mean(axis=2)
    t = lineal(rgb)
    satura = 1 + 0.35 * np.clip(0.85 - L, 0, 1)            # en la sombra el color se vuelve más profundo
    c = L[..., None] * np.power(t[None, None], satura[..., None]) + (G * br)[..., None]
    c = c / (1 + np.maximum(0, c - 0.82) * 0.9)            # hombro suave para no quemar
    return srgb(c)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("exr"); ap.add_argument("salida"); ap.add_argument("--piezas", required=True)
    ap.add_argument("--colores", default=",".join(COLORES)); ap.add_argument("--reduce", type=float, default=1.0)
    ap.add_argument("--formato", default="webp"); ap.add_argument("--ganancia", type=float, default=0.0); ap.add_argument("--calidad", type=int, default=82)
    a = ap.parse_args(); os.makedirs(a.salida, exist_ok=True)
    for pieza in a.piezas.split(","):
        luz, alfa = lee(os.path.join(a.exr, pieza + "-luz.npy")); br, _ = lee(os.path.join(a.exr, pieza + "-brillo.npy"))
        for col in a.colores.split(","):
            c = tenir(luz, br, alfa, col, a.ganancia)
            im = np.dstack([c, np.clip(alfa, 0, 1)])
            im = Image.fromarray((im * 255 + 0.5).astype(np.uint8), "RGBA")
            if a.reduce != 1: im = im.resize((round(im.width * a.reduce), round(im.height * a.reduce)), Image.LANCZOS)
            r = os.path.join(a.salida, f"{pieza}-{col}.{a.formato}")
            im.save(r, **({"quality": a.calidad, "method": 6, "alpha_quality": 90} if a.formato == "webp" else {}))
            print(r, im.size, os.path.getsize(r) // 1024, "KB")


if __name__ == "__main__":
    main()
