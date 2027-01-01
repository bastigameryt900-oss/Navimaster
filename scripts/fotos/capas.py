"""Las fotos en capas, para moverlas en un video.
  python scripts/fotos/capas.py <carpeta de fotos> <carpeta de carteles> <carpeta de salida> [foto,foto…]
Por cada foto deja -fondo.jpg (sin texto), -producto.webp (recortado, para tapar el título) y, si lleva título, -titulo.jpg (ya puesto en la pared).
"""

import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from scipy.ndimage import gaussian_filter  # noqa: E402

from componer import REALCE, titulo_atras  # noqa: E402
from revelar import revelar  # noqa: E402
from taller import leer_exr  # noqa: E402

if __name__ == "__main__":
    fotos, carteles, salida = sys.argv[1:4]
    os.makedirs(salida, exist_ok=True)
    tintas = json.load(open(os.path.join(carteles, "tintas.json")))
    for foto in sys.argv[4].split(",") if len(sys.argv) > 4 else [*tintas, "grupo"]:
        luz = np.array(leer_exr(os.path.join(fotos, foto + ".exr"))[..., :3], np.float32)
        h, w, _ = luz.shape
        silueta = np.asarray(Image.open(os.path.join(fotos, foto + "-mascara.png")).split()[-1], np.float32) / 255
        if foto in tintas:
            luz = luz * (1 + REALCE * silueta[..., None])
            letra = Image.open(os.path.join(carteles, f"{foto}-titulo.png")).split()[-1].resize((w, h), Image.LANCZOS)
            letra = gaussian_filter(np.asarray(letra, np.float32) / 255, 0.7 * w / 1440)
            revelar(titulo_atras(luz, silueta, letra, tintas[foto])).convert("RGB").save(os.path.join(salida, f"{foto}-titulo.jpg"), quality=93, subsampling=0)
        fondo = revelar(luz).convert("RGB")
        fondo.save(os.path.join(salida, f"{foto}-fondo.jpg"), quality=93, subsampling=0)
        producto = fondo.copy()
        producto.putalpha(Image.fromarray((silueta * 255 + 0.5).astype(np.uint8)))
        producto.save(os.path.join(salida, f"{foto}-producto.webp"), quality=92, method=3)
        print("en capas", foto, flush=True)
