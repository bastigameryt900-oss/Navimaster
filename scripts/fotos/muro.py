"""El muro de «En caso de…»: el relieve de una pared de ladrillo pintado, que calza consigo misma al repetirse.

  python scripts/fotos/muro.py muro.webp [--escala 1.25]

Solo trae luces y sombras (blanco y negro con transparencia): el color lo pone el video. El sol entra por arriba a la izquierda,
igual que en gabinete.py, y 324 píxeles son diez centímetros, como en la caja de emergencia.
"""

import argparse

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

DM = 324  # Píxeles por decímetro, a escala 1.
LARGO, ALTO, JUNTA = 2.5, 0.8, 0.10  # Un ladrillo con su junta, en decímetros.
COLUMNAS, HILADAS = 4, 10
SOL = np.array([-3.4, 5.4, 4.6]) / np.linalg.norm([-3.4, 5.4, 4.6])  # Derecha, arriba y hacia la cámara.

p = argparse.ArgumentParser()
p.add_argument("salida")
p.add_argument("--escala", type=float, default=1.25)
a = p.parse_args()
e = a.escala * DM
w, h = round(LARGO * COLUMNAS * e), round(ALTO * HILADAS * e)
azar = np.random.default_rng(7)


def ruido(tamanos, pesos):
    """Manchas de varios tamaños (en decímetros) que calzan de borde a borde."""
    f = np.fft.rfft2(azar.standard_normal((h, w)))
    fy, fx = np.fft.fftfreq(h)[:, None] * e, np.fft.rfftfreq(w)[None] * e  # Ciclos por decímetro.
    r = np.hypot(fx, fy)
    s = 0
    for t, k in zip(tamanos, pesos):
        n = np.fft.irfft2(f * np.exp(-((r * t - 0.5) ** 2) * 6), s=(h, w))
        s = s + k * n / n.std()
    return s


y, x = np.mgrid[0:h, 0:w].astype(np.float32) / e
# Los bordes de cada ladrillo no son perfectos: se mira un poco corrido.
ondas = ruido([0.5, 0.18], [0.6, 0.4])
xo, yo = x + 0.006 * ondas, y + 0.005 * np.roll(ondas, (h // 3, w // 5), (0, 1))
hilada = np.floor(yo / ALTO).astype(int) % HILADAS
corre = (hilada % 2) * LARGO / 2
columna = np.floor((xo + corre) / LARGO).astype(int) % COLUMNAS
u, v = (xo + corre) % LARGO - LARGO / 2, yo % ALTO - ALTO / 2
# Distancia al borde del ladrillo, con las esquinas redondas: 0 en el canto y crece hacia adentro.
r = 0.07
qx, qy = np.abs(u) - (LARGO - JUNTA) / 2 + r, np.abs(v) - (ALTO - JUNTA) / 2 + r
fuera = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
canto = np.clip(-fuera / 0.055, -0.45, 1)
perfil = np.where(canto > 0, 1 - (1 - np.clip(canto, 0, 1)) ** 2.4, canto * 0.35)
# Cada uno sobresale distinto y queda apenas chueco.
sale = azar.uniform(-0.010, 0.014, (HILADAS, COLUMNAS))[hilada, columna]
gx, gy = (azar.normal(0, 0.008, (HILADAS, COLUMNAS))[hilada, columna] for _ in range(2))
dentro = np.clip(perfil, 0, 1)
altura = 0.052 * perfil + dentro * (sale + gx * u + gy * v)
# La pintura: piel de naranja del rodillo, grano fino y algunos poros tapados.
altura += 0.0011 * ruido([0.11, 0.06], [0.8, 0.4]) + 0.0030 * ruido([0.95, 0.38], [0.8, 0.45]) + 0.0003 * ruido([0.024], [1])
poros = np.clip(ruido([0.16], [1]) - 2.35, 0, 1)
altura -= 0.012 * gaussian_filter(poros, 0.012 * e, mode="wrap") * dentro
altura = gaussian_filter(altura, 0.006 * e, mode="wrap")

nx, ny = -(np.roll(altura, -1, 1) - np.roll(altura, 1, 1)) * e / 2, (np.roll(altura, -1, 0) - np.roll(altura, 1, 0)) * e / 2
luz = (nx * SOL[0] + ny * SOL[1] + SOL[2]) / np.sqrt(nx * nx + ny * ny + 1)
# Sombra que hace cada borde: se camina hacia el sol y se mira si algo lo tapa.
tapa = np.zeros_like(altura)
filas, cols = np.mgrid[0:h, 0:w].astype(np.float32)
for d in np.linspace(0.008, 0.11, 12):
    alto = map_coordinates(altura, [filas - d * SOL[1] * e, cols + d * SOL[0] * e], order=1, mode="grid-wrap")
    tapa = np.maximum(tapa, alto - altura - d * SOL[2])
directa = np.clip(luz, 0, None) * (1 - np.clip(tapa / 0.006, 0, 1))
hundido = np.clip((gaussian_filter(altura, 0.05 * e, mode="wrap") - altura) / 0.03, 0, 1)
cuanta = 0.74 * directa / SOL[2] + 0.26 * (1 - 0.55 * hundido)
cuanta /= np.median(cuanta)
# Como luz y sombra con transparencia. En pantalla: lo que oscurece es negro, y lo que aclara, blanco.
t = np.clip(cuanta, 0.02, 3) ** (1 / 2.2)
negro, blanco = np.clip(1 - t, 0, 1), np.clip((t - 1) * 1.5, 0, 0.6)
alfa = np.where(t < 1, negro, blanco)
im = np.dstack([np.repeat((t >= 1)[..., None] * 1.0, 3, -1), alfa])
Image.fromarray((im * 255 + 0.5).astype(np.uint8)).save(a.salida, quality=86, alpha_quality=82, method=4, exact=True)
print(w, h, "oscuro máx", round(float(negro.max()), 2), "claro máx", round(float(blanco.max()), 2))
