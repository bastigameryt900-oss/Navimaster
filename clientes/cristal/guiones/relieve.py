"""El relieve real de la zona donde trabaja Cristal Group, para el mapa en 3D.

  python -I relieve.py carpeta-de-teselas relieve.webp

Las teselas son las «Terrain Tiles» abiertas de Mapzen en AWS (formato terrarium, zoom 11), guardadas como z-x-y.png.
Sale una tira gris con tres cuadros, uno al lado del otro: altura (raíz cuadrada, 0 a 1.900 m), cuánta luz llega y cercanía al río y al mar.
"""

import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage.graph import route_through_array

Z, TOPE = 11, 1900.0
OESTE, ESTE, NORTE, SUR = -71.645, -71.085, -32.805, -33.135
W, H = 336, 236


def punto(lon, lat):
    n = 2**Z
    r = math.radians(lat)
    return (lon + 180) / 360 * n * 256, (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n * 256


teselas = {tuple(map(int, f.stem.split("-"))): np.asarray(Image.open(f).convert("RGB"), np.float32) for f in Path(sys.argv[1]).glob("*.png")}
xs, ys = [k[1] for k in teselas], [k[2] for k in teselas]
x0, y0 = min(xs), min(ys)
todo = np.zeros(((max(ys) - y0 + 1) * 256, (max(xs) - x0 + 1) * 256), np.float32)
for (_, x, y), t in teselas.items():
    todo[(y - y0) * 256 : (y - y0 + 1) * 256, (x - x0) * 256 : (x - x0 + 1) * 256] = t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768
a, b = punto(OESTE, NORTE), punto(ESTE, SUR)
yy, xx = np.meshgrid(np.linspace(a[1], b[1], H) - y0 * 256, np.linspace(a[0], b[0], W) - x0 * 256, indexing="ij")
alto = nd.map_coordinates(nd.gaussian_filter(todo, 1.1), [yy, xx], order=1)
metros = (ESTE - OESTE) * 111320 * math.cos(math.radians(33)) / W
print("teselas", len(teselas), "cada punto mide %.0f m" % metros, "de %.0f a %.0f m" % (alto.min(), alto.max()))

# El mar: lo que está a nivel cero y toca el borde izquierdo.
bajo, _ = nd.label(alto < 1.5)
mar = bajo == np.bincount(bajo[:, 0][bajo[:, 0] > 0]).argmax()
mar = nd.binary_opening(mar, iterations=1)
# El río Aconcagua: el camino más bajo desde el borde norte hasta su desembocadura en Concón.
en = lambda lon, lat: (int((punto(lon, lat)[1] - a[1]) / (b[1] - a[1]) * (H - 1)), int((punto(lon, lat)[0] - a[0]) / (b[0] - a[0]) * (W - 1)))  # noqa: E731
fila = int(alto[0, int(W * 0.6) : int(W * 0.95)].argmin()) + int(W * 0.6)
camino, _ = route_through_array(np.maximum(alto, 0) ** 1.3 + 4, (0, fila), en(-71.512, -32.918), fully_connected=True, geometric=True)
# El camino sale a saltos de punto en punto: se suaviza y se le devuelven las curvas de un río de valle.
r = np.array(camino, float)
s = np.r_[0, np.cumsum(np.hypot(*np.diff(r, axis=0).T))]
m = np.arange(0, s[-1], 0.5)
r = np.stack([nd.gaussian_filter1d(np.interp(m, s, r[:, k]), 9, mode="nearest") for k in (0, 1)], 1)
d = np.gradient(r, axis=0)
d /= np.linalg.norm(d, axis=1, keepdims=True)
vaiven = 1.5 * np.sin(m / 5.1 + 1.3 * np.sin(m / 17)) + 0.8 * np.sin(m / 2.3 + 2)
r += np.stack([d[:, 1], -d[:, 0]], 1) * (vaiven * np.minimum(1, (s[-1] - m) / 20))[:, None]
Y, X = np.mgrid[0:H, 0:W]
lejos = np.full((H, W), 99.0)
for y, x in r:
    i, j = slice(max(0, int(y) - 5), int(y) + 7), slice(max(0, int(x) - 5), int(x) + 7)
    lejos[i, j] = np.minimum(lejos[i, j], np.hypot(Y[i, j] - y, X[i, j] - x))
ancho = 1.9
cerca = np.maximum(np.clip(1 - lejos / ancho, 0, 1), nd.gaussian_filter(mar.astype(np.float32), 0.8))

alto = np.where(mar, 0, np.maximum(alto, 2.0))
gy, gx = np.gradient(nd.gaussian_filter(alto, 0.7) * 2.6 / metros)
n = np.stack([-gx, gy, np.ones_like(gx)], -1)
n /= np.linalg.norm(n, axis=-1, keepdims=True)
sol = np.array([-0.60, 0.36, 0.72])
sol /= np.linalg.norm(sol)
hueco = sum(np.clip((nd.gaussian_filter(alto, s) - alto) / (s * 34), -0.4, 1) for s in (3, 7, 14)) / 3
luz = np.clip(0.30 + 0.62 * np.clip(n @ sol, 0, 1) - 0.42 * hueco, 0, 1)
luz[mar] = 0.8
im = np.concatenate([np.sqrt(np.clip(alto / TOPE, 0, 1)), luz, cerca], 1)
Image.fromarray((im * 255 + 0.5).astype(np.uint8), "L").save(sys.argv[2], quality=90, method=6)
print({k: [round(en(*v)[1] / (W - 1), 4), round(en(*v)[0] / (H - 1), 4), round(float(alto[en(*v)]), 0)] for k, v in {"concon": (-71.519, -32.923), "quillota": (-71.249, -32.880), "villa-alemana": (-71.373, -33.042)}.items()}, Path(sys.argv[2]).stat().st_size, "bytes")
