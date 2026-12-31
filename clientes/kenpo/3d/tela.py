"""La tela del cinturón: mapa de altura que se repite a lo largo.
9 costuras paralelas con sus puntadas, sarga de algodón y arrugas suaves.
Uso: python tela.py salida.npy   (2048 x 1024 px = 8 x 4 cm)"""
import sys
import numpy as np
from scipy.ndimage import gaussian_filter

AN, AL = 2048, 1024
MM = 25.6                       # píxeles por milímetro
FILAS, PUNTADAS = 9, 25         # costuras y puntadas por vuelta
rng = np.random.default_rng(7)
v, u = np.mgrid[0:AL, 0:AN].astype(np.float32)
u /= MM; v /= MM                # en milímetros

paso = 40 / FILAS
f = v / paso - 0.5              # las costuras caen en los enteros
cerca = np.abs(f - np.round(f)) * paso
fila = np.clip(np.round(f), 0, FILAS - 1)
cerca = np.abs(v - (fila + 0.5) * paso)

# Entre costura y costura la tela se infla; en la costura se hunde.
infla = 0.42 * (1 - np.exp(-(cerca / 0.95) ** 1.7))

largo = 80 / PUNTADAS
corre = (fila % 2) * largo * 0.5 + fila * 0.37   # cada costura parte en otro punto
p = ((u + corre) / largo) % 1.0
al_medio = np.abs(p - 0.5) * largo                # distancia al centro de la puntada
hilo_largo, r = largo * 0.40, 0.34
fuera = np.maximum(0, al_medio - (hilo_largo - r))
d = np.sqrt(fuera ** 2 + cerca ** 2) / r
hilo = 0.36 * np.sqrt(np.clip(1 - d ** 2, 0, 1))
torcido = 0.035 * np.sin(2 * np.pi * (al_medio * 1.6 + cerca * 2.2)) * (d < 1)
punta = np.abs(al_medio - largo / 2)
pinchazo = -0.30 * np.exp(-((punta / 0.42) ** 2 + (cerca / 0.5) ** 2))

# Sarga: diagonales finas, con hebras irregulares.
sarga = 0.040 * np.sin(2 * np.pi * (u / (80 / 176) + v / 0.62)) + 0.022 * np.sin(2 * np.pi * (u / (80 / 232) - v / 0.40))
def ruido(sx, sy):
    n = gaussian_filter(rng.standard_normal((AL, AN)).astype(np.float32), (sy * MM, sx * MM), mode=("nearest", "wrap"))
    return n / n.std()
arrugas = 0.10 * ruido(3.4, 9.0) + 0.055 * ruido(1.1, 3.6)
pelusa = 0.012 * ruido(0.06, 0.06)

h = infla + pinchazo + np.where(d < 1, hilo + torcido, sarga) + arrugas + pelusa
np.save(sys.argv[1], h.astype(np.float32))
print("altura", h.shape, float(h.min()), float(h.max()))
