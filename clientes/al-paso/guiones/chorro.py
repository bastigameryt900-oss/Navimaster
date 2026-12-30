"""Máscara del chorro de kétchup de completo-italiano.webp, para que en la página se vea caer.
Uso: python chorro.py foto.webp salida.webp   (imprime la caja, en % de la foto)"""
import sys
import cv2
import numpy as np
from PIL import Image

im = np.array(Image.open(sys.argv[1]).convert("RGB")); H, W = im.shape[:2]
x0, y0, x1, y1 = 462, 586, 640, 914
z = np.zeros((H, W), np.uint8)
cv2.fillPoly(z, [np.array([[474, 588], [530, 594], [548, 640], [572, 740], [600, 830], [634, 868], [632, 912], [584, 912], [574, 880], [548, 800], [520, 690], [500, 640]])], 255)
f = im.astype(np.float32); r, g, b = f[..., 0], f[..., 1], f[..., 2]
m = ((r - np.maximum(g, b) > 70) & (g < 125) & (z > 0)).astype(np.uint8) * 255
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9)))
n, lab, st, _ = cv2.connectedComponentsWithStats(m); m = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8) * 255
m = cv2.GaussianBlur(cv2.erode(m, np.ones((3, 3))), (0, 0), 1.6)
# se desvanece en la punta de la botella y donde toca el pan
yy = np.arange(H)[:, None]; m = (m * np.clip((yy - 594) / 26, 0, 1) * np.clip((902 - yy) / 40, 0, 1)).astype(np.uint8)
c = m[y0:y1, x0:x1]; s = np.dstack([np.full(c.shape + (3,), 255, np.uint8), c])
Image.fromarray(s, "RGBA").save(sys.argv[2], lossless=True, method=6)
print("caja %.3f %.3f %.3f %.3f" % (x0 / W * 100, y0 / H * 100, (x1 - x0) / W * 100, (y1 - y0) / H * 100), "alfa medio", c.mean())
