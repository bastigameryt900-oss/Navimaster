"""Fotos y cuadros de la web: recortes, tintas por zona y afiches de los videos.
  python imagenes.py carpeta-de-trabajo/ medios/"""
import os, subprocess, sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, gaussian_filter
K, M = sys.argv[1], sys.argv[2]
TINTAS = {"azul": ((4, 9, 38), (21, 87, 230), (226, 236, 255)), "naranjo": ((22, 9, 4), (255, 107, 20), (255, 231, 204)),
          "purpura": ((18, 5, 36), (123, 44, 191), (240, 224, 255)), "verde": ((2, 20, 12), (0, 160, 82), (222, 255, 232))}


def guarda(im, ruta, q=80):
    os.makedirs(os.path.dirname(ruta), exist_ok=True); im.save(ruta, quality=q, method=6); print(os.path.relpath(ruta, M), im.size, os.path.getsize(ruta) // 1024, "KB")


def tinta(im, zona, medio=0.56):
    g = np.asarray(im.convert("L")).astype(np.float32)
    a, b = np.percentile(g, (2, 98)); v = np.clip((g - a) / max(b - a, 1), 0, 1)[..., None]
    o, c, l = (np.array(x, np.float32) for x in TINTAS[zona])
    return Image.fromarray(np.where(v < medio, o + (c - o) * (v / medio), c + (l - c) * ((v - medio) / (1 - medio))).astype(np.uint8))


def cuadro(cod, t):
    r = f"{K}/rec/{cod}-{t}.png"
    if not os.path.exists(r): subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", f"{K}/ig/orig/{cod}.mp4", "-frames:v", "1", r], check=True)
    return Image.open(r).convert("RGB")


def rec(im, x0, y0, x1, y1):
    return im.crop((round(im.width * x0), round(im.height * y0), round(im.width * x1), round(im.height * y1)))


# --- el equipo, recortado ---
im = Image.open(f"{K}/rec/equipo.png").convert("RGB"); m = np.asarray(Image.open(f"{K}/rec/equipo-m.png").convert("L")).astype(np.float32) / 255
j = np.asarray(Image.open(f"{K}/rec/junta.png").convert("L")).astype(np.float32) / 255
al = np.maximum(m, j * gaussian_filter(binary_dilation(m > 0.5, iterations=7).astype(np.float32), 1.5)); al = np.clip((al - 0.12) / 0.80, 0, 1)
rgb = np.asarray(im).astype(np.float32)
pared = np.clip((al < 0.98) & (al > 0.02), 0, 1)[..., None] * np.clip(1 - al, 0, 1)[..., None]
rgb = np.clip(rgb - pared * 90, 0, 255)                                   # quita el halo de la pared blanca
eq = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), "RGBA"); guarda(eq.crop(eq.getchannel("A").point(lambda v: 255 * (v > 20)).getbbox()), f"{M}/equipo.webp", 82)
# --- portada ---
r = Image.open(f"{K}/heroe/todo/recorte.png"); r = r.resize((864, 1296), Image.LANCZOS); guarda(r.crop((0, 540, 864, 1296)), f"{M}/portada/recorte.webp", 78)
# --- fotos ---
O = f"{K}/original/images/class-0"
f1 = rec(Image.open(O + "1.jpeg").convert("RGB"), 0.085, 0.235, 0.815, 0.965); f2 = Image.open(O + "2.jpeg").convert("RGB"); f3 = Image.open(O + "3.jpeg").convert("RGB"); f4 = Image.open(O + "4.jpeg").convert("RGB")
print("originales", [f.size for f in (f1, f2, f3, f4)])
for n, f, an in (("equipo", f1, 1168), ("fila", f2, 1000), ("guardia", f3, 1280), ("saludo", f4, 960)):
    guarda(f.resize((an, round(f.height * an / f.width)), Image.LANCZOS) if f.width > an else f, f"{M}/fotos/{n}.webp", 78)
D = "Dghsd3KxLxL"
for n, t in (("dunas-saludo", 10.6), ("dunas-abiertos", 33.0), ("dunas-espalda", 43.2), ("dunas-guia", 57.0), ("dunas-paso", 60.9)):
    guarda(cuadro(D, t), f"{M}/fotos/{n}.webp", 80)
# --- piezas de la grilla en la tinta de su zona ---
for n, f in (("1", rec(f3, 0.0, 0.10, 1.0, 0.92)), ("2", rec(cuadro(D, 43.2), 0, 0.02, 1, 0.72)), ("3", rec(f4, 0.0, 0.16, 1.0, 0.78))):
    a = 720; guarda(tinta(f, "azul").resize((a, round(f.height * a / f.width)), Image.LANCZOS), f"{M}/fotos/azul-{n}.webp", 72)
# --- afiches de los videos ---
P = {"DeS9wk5xkuC": (28, None), "Dghsd3KxLxL": (10.6, None), "DQSwm5gkeOb": (8.5, None), "Deep4JxRede": (8.2, (0.108, 0.083, 0.892, 0.884)), "DTMiU7MDXN3": (5, None),
     "DhG6BiQvBHa": (1.6, (0.215, 0.17, 0.785, 0.74)), "DeX925oRSLZ": (26, None), "DeDTeWQuL6C": (13.0, (0.0, 0.205, 1, 0.668))}
for c, (t, r) in P.items():
    f = cuadro(c, t); f = rec(f, *r) if r else f
    if c == "DhG6BiQvBHa": f = f.point(lambda v: round(255 * (max(0, v - 9) / 246) ** 0.74))   # de noche: más luz y el negro, negro
    guarda(f.resize((480, round(f.height * 480 / f.width)), Image.LANCZOS), f"{M}/posters/{c}.webp", 76)
