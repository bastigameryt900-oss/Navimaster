# Mezclilla del delantal: tejido de sarga que se repite sin que se note la unión.
#   python guiones/mezclilla.py publico/img/mezclilla.webp
import sys
import numpy as np
from PIL import Image
N = 256
r = np.random.default_rng(7)
def ruido(ex, ey):  # ruido periódico, alargado en x o en y
    f = np.fft.fft2(r.standard_normal((N, N)))
    x, y = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N)
    n = np.real(np.fft.ifft2(f * np.exp(-((x * ex) ** 2 + (y * ey) ** 2))))
    return n / n.std()
x, y = np.meshgrid(np.arange(N), np.arange(N))
sarga = ((x + 2 * y) % 8 < 4).astype(float)              # la diagonal del tejido
hilo = 0.5 + 0.5 * np.cos(2 * np.pi * x / 4)              # hilos verticales
v = 0.55 * sarga * (0.75 + 0.25 * hilo) + 0.10 * ruido(0.030, 0.006) + 0.07 * ruido(0.004, 0.004) + 0.05 * ruido(0.05, 0.05)
v -= v.mean()
base, claro = np.array([32, 37, 43.0]), np.array([96, 112, 130.0])
im = np.clip(base + v[..., None] * (claro - base) * 0.34, 0, 255).astype(np.uint8)
Image.fromarray(im).save(sys.argv[1], quality=62, method=6)
print(im.reshape(-1, 3).mean(0), im.reshape(-1, 3).std(0))
