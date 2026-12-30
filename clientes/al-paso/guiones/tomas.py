"""Pasa las tomas de Blender a los archivos de medios/coca/.   python tomas.py carpeta_3d carpeta_medios"""
import glob, os, sys
import numpy as np
from PIL import Image

E, S = sys.argv[1], sys.argv[2]


def orilla(im, izq=.10, der=.10, arr=.45, aba=.10):
    """La sombra se apaga antes de llegar al borde del recorte."""
    a = np.array(im).astype(np.float32); h, w = a.shape[:2]
    x, y = np.arange(w) / w, np.arange(h) / h
    s = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    m = (s(x / izq) * s((1 - x) / der))[None, :] * (s((1 - y) / aba) * s((y - arr) / .18))[:, None]
    solo = (a[..., :3].max(2) < 40) & (a[..., 3] < 235)            # sólo la sombra; la lata y el hielo no se tocan
    a[..., 3] = np.where(solo, a[..., 3] * m, a[..., 3])
    return Image.fromarray(a.round().astype(np.uint8), "RGBA")


if os.path.exists(f"{E}/final/portada.png"):
    im = orilla(Image.open(f"{E}/final/portada.png"))
    al = im.split()[3].point(lambda v: 255 if v > 8 else 0); print("portada", im.size, al.getbbox())
    im.crop(al.getbbox()).save(f"{S}/portada.webp", quality=93, method=6, alpha_quality=100)
for k in range(1, 5):
    if os.path.exists(f"{E}/final/hielo-{k}.png"):
        Image.open(f"{E}/final/hielo-{k}.png").save(f"{S}/hielo-{k}.webp", quality=92, method=6, alpha_quality=100)
if os.path.exists(f"{E}/final/meson.png"):
    Image.open(f"{E}/final/meson.png").convert("RGB").save(f"{S}/coca-meson.webp", quality=92, method=6)
g = sorted(glob.glob(f"{E}/giro/g*.png"))
if g:
    caja = [9999, 9999, 0, 0]
    for f in g:
        b = Image.open(f).split()[3].point(lambda v: 255 if v > 8 else 0).getbbox()
        caja = [min(caja[0], b[0]), min(caja[1], b[1]), max(caja[2], b[2]), max(caja[3], b[3])]
    caja = (max(caja[0] - 4, 0), max(caja[1] - 4, 0), caja[2] + 4, caja[3] + 4); print("giro", len(g), caja)
    for i, f in enumerate(g):
        Image.open(f).crop(caja).save(f"{S}/giro-{i:02d}.webp", quality=92, method=5, alpha_quality=100)
