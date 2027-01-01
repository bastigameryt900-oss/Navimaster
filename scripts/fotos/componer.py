"""Junta foto, título y etiquetas.
  python scripts/fotos/componer.py <carpeta de fotos> <carpeta de carteles> <carpeta de salida> [foto,foto…]
Por cada foto deja tres JPG: -post (1080 × 1350), -historia (1080 × 1920) y -limpia (sin textos, a tamaño completo).
"""

import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np  # noqa: E402
from PIL import Image, ImageCms  # noqa: E402
from scipy.ndimage import gaussian_filter  # noqa: E402

from revelar import lineal, revelar  # noqa: E402
from taller import leer_exr  # noqa: E402

LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)
REALCE = 0.15  # Luz de más para el producto, que recibe el sol más de lado que el papel.
PERFIL = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes()


def titulo_atras(luz, silueta, letra, tinta):
    """Pone el título en la pared: recibe la misma luz y las mismas sombras que el papel, y el producto lo tapa."""
    h, w, _ = luz.shape
    libre = (silueta < 0.004).astype(np.float32)
    s = 8 * w / 1440
    peso = gaussian_filter(libre, s) + 1e-4
    pared = np.where(libre[..., None] > 0, luz, np.stack([gaussian_filter(luz[..., i] * libre, s) for i in range(3)], -1) / peso[..., None])
    brillo = pared @ LUMA
    normal = np.median(brillo[(letra > 0.5) & (libre > 0)])
    color = np.minimum(np.array([lineal(int(tinta[i : i + 2], 16) / 255) for i in (1, 3, 5)]), 0.90)
    papel = np.median(pared[(letra > 0.5) & (libre > 0)], 0)
    color = color * 0.996 + 0.004 * papel  # La tinta también recibe un poco del color del papel.
    cuanto = (letra * (1 - silueta))[..., None]
    return luz + cuanto * (color * (brillo / normal)[..., None] - pared)


def guardar(im, ruta):
    im.convert("RGB").save(ruta, quality=95, subsampling=0, optimize=True, icc_profile=PERFIL)


if __name__ == "__main__":
    fotos, carteles, salida = sys.argv[1:4]
    os.makedirs(salida, exist_ok=True)
    tintas = json.load(open(os.path.join(carteles, "tintas.json")))
    for foto in sys.argv[4].split(",") if len(sys.argv) > 4 else [*tintas, "grupo"]:
        luz = np.array(leer_exr(os.path.join(fotos, foto + ".exr"))[..., :3], np.float32)
        h, w, _ = luz.shape
        k = w / 1080
        im = None
        if foto in tintas:
            silueta = np.asarray(Image.open(os.path.join(fotos, foto + "-mascara.png")).split()[-1], np.float32) / 255
            luz = luz * (1 + REALCE * silueta[..., None])
            letra = Image.open(os.path.join(carteles, f"{foto}-titulo.png")).split()[-1].resize((w, h), Image.LANCZOS)
            letra = gaussian_filter(np.asarray(letra, np.float32) / 255, 0.7 * w / 1440)
            im = revelar(titulo_atras(luz, silueta, letra, tintas[foto]))
        limpia = revelar(luz)
        guardar(limpia, os.path.join(salida, f"{foto}-limpia.jpg"))
        im = im or limpia
        for nombre, caja, medida in (("post", (0, round(250 * k), w, round(1600 * k)), (1080, 1350)), ("historia", (0, 0, w, h), (1080, 1920))):
            final = im.crop(caja).resize(medida, Image.LANCZOS).convert("RGBA")
            encima = os.path.join(carteles, f"{foto}-{nombre}.png")
            if os.path.exists(encima):
                final.alpha_composite(Image.open(encima).convert("RGBA"))
            guardar(final, os.path.join(salida, f"{foto}-{nombre}.jpg"))
        print("lista", foto, flush=True)
