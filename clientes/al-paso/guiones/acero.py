"""Textura de acero cepillado que se repite sin costura.   python acero.py salida.webp"""
import sys
import numpy as np
from PIL import Image

N, M = 640, 400
az = np.random.default_rng(8)
fx, fy = np.fft.fftfreq(N)[None, :], np.fft.fftfreq(M)[:, None]


def capa(sx, sy):
    r = np.fft.ifft2(np.fft.fft2(az.normal(size=(M, N))) * np.exp(-2 * (np.pi ** 2) * ((fx * sx) ** 2 + (fy * sy) ** 2))).real
    return r / r.std()


t = capa(48, .28) * .9 + capa(18, .28) * .7 + capa(120, .8) * .45
a = np.clip(np.array([228, 228, 229])[None, None] + t[..., None] * np.array([2.2, 2.2, 2.2]), 0, 255).astype(np.uint8)
Image.fromarray(a).save(sys.argv[1], quality=90, method=6)
