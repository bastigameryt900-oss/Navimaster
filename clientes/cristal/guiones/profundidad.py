"""Calcula qué tan lejos está cada punto de una foto, para que la página pueda moverla en 3D.

  python -I profundidad.py modelo.onnx carpeta-de-fotos salida/

El modelo es Depth Anything V2 Small (Apache 2.0). Blanco es cerca, negro es lejos.
"""

import sys
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image


def guiado(guia, x, r, e):
    """Filtro guiado: la profundidad sigue los bordes de la foto."""
    m = lambda a: cv2.boxFilter(a, -1, (2 * r + 1, 2 * r + 1))  # noqa: E731
    mg, mx = m(guia), m(x)
    a = (m(guia * x) - mg * mx) / (m(guia * guia) - mg * mg + e)
    return m(a) * guia + m(mx - a * mg)


modelo, fotos, salida = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
salida.mkdir(parents=True, exist_ok=True)
op = ort.SessionOptions()
op.intra_op_num_threads = 2
red = ort.InferenceSession(modelo, op, providers=["CPUExecutionProvider"])
entra = red.get_inputs()[0]
print(entra.name, entra.shape)
for f in sorted(fotos.glob("*.webp")):
    im = Image.open(f).convert("RGB")
    fijo = [d for d in entra.shape[2:] if isinstance(d, int)]
    w, h = (fijo[1], fijo[0]) if len(fijo) == 2 else (round(im.width / max(im.size) * 46) * 14, round(im.height / max(im.size) * 46) * 14)
    x = (np.asarray(im.resize((w, h), 3), np.float32) / 255 - (0.485, 0.456, 0.406)) / (0.229, 0.224, 0.225)
    d = red.run(None, {entra.name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0].squeeze()
    a, b = np.percentile(d, [1, 99])
    d = np.clip((d - a) / (b - a), 0, 1).astype(np.float32)
    W = 360 if im.width < im.height else 480
    H = round(W * im.height / im.width)
    guia = np.asarray(im.convert("L").resize((W, H), 3), np.float32) / 255
    d = guiado(guia, cv2.resize(d, (W, H), interpolation=cv2.INTER_CUBIC), 6, 2e-3)
    d = cv2.dilate(d, np.ones((3, 3)))  # Lo de adelante gana en los bordes: así no se estira el fondo.
    d = cv2.GaussianBlur(d, (0, 0), 1.1)
    Image.fromarray((np.clip(d, 0, 1) * 255).astype(np.uint8)).save(salida / f.name.replace(".webp", ".jpg"), quality=82)
    print(f.name, (W, H), (salida / f.name.replace(".webp", ".jpg")).stat().st_size, flush=True)
