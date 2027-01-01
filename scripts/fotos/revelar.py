"""El revelado: de la luz lineal que entrega el render a una foto en sRGB, con grano, halo y viñeta muy leves."""

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter


def neutral(c, destine=0.05):
    """Khronos PBR Neutral: los colores de marca salen tal cual y solo se comprimen los brillos (aquí, casi sin desteñir)."""
    c = np.maximum(c, 0)
    x = c.min(-1, keepdims=True)
    c = c - np.where(x < 0.08, x - 6.25 * x * x, 0.04)
    pico = c.max(-1, keepdims=True)
    ini = 0.8 - 0.04
    d = 1 - ini
    nuevo = 1 - d * d / (np.maximum(pico, ini) + d - ini)
    g = 1 - 1 / (destine * (pico - nuevo) + 1)
    alto = c * nuevo / np.maximum(pico, 1e-6)
    return np.where(pico < ini, c, alto * (1 - g) + nuevo * g)


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def lineal(x):
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def revelar(luz, exposicion=1.0, contraste=0.10, halo=0.05, vineta=0.10, grano=0.011, semilla=7):
    """`luz` es (alto, ancho, 3) en lineal. Devuelve la foto como imagen de PIL."""
    h, w, _ = luz.shape
    k = w / 1440
    c = luz.astype(np.float32) * exposicion
    if halo:
        luma = np.maximum(c @ np.array([0.2126, 0.7152, 0.0722], np.float32), 1e-6)[..., None]
        brillo = (c * np.maximum(1 - 1.1 / luma, 0)).clip(0, 6)  # Por luminancia: un papel de color vivo no alcanza a encandilar.
        if brillo.max() > 0:
            c = c + halo * sum(np.stack([gaussian_filter(brillo[..., i], s * k) for i in range(3)], -1) for s in (5, 18, 55)) / 3 * 3
    if vineta:
        y, x = np.mgrid[0:h, 0:w]
        r2 = ((x / w - 0.5) ** 2 * 0.9 + (y / h - 0.5) ** 2) / 0.475
        c = c * (1 - vineta * np.clip(r2, 0, 1)[..., None] ** 1.6)
    f = srgb(neutral(c))
    if contraste:
        f = f * (1 - contraste) + contraste * (f * f * (3 - 2 * f))
    if grano:
        azar = np.random.default_rng(semilla)
        g = gaussian_filter(azar.standard_normal((h, w)).astype(np.float32), 0.55) * 1.9
        g = g[..., None] * 0.8 + gaussian_filter(azar.standard_normal((h, w, 3)).astype(np.float32), (0.6, 0.6, 0)) * 0.35
        medio = f.mean(-1, keepdims=True)
        f = f + g * grano * (0.45 + 1.1 * np.sqrt(np.clip(medio * (1 - medio), 0, 0.25)))
    return Image.fromarray((np.clip(f, 0, 1) * 255 + 0.5).astype(np.uint8))
