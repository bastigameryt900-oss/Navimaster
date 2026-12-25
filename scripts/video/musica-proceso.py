"""La música y los sonidos del video «Cómo trabajamos», hechos a la medida de la voz.

    python musica-proceso.py taller/ salida.wav     lee taller/voz.wav y taller/tiempos.json

El compás sale de la duración de cada escena, así que calza con cualquier texto. Cuando habla
la voz, la música se aparta; en cada cambio de escena, los gajos suben con una escala.
"""

import sys

import numpy as np

from instrumentos import SR, TAU, azar, banda, barrido, bombo, burbuja, campana, clic, hz, palma, plato, t_, tecla
from mezcla import CUADRO, abrir, bombeo, mezclar, pistas, poner

guion, voz = abrir(sys.argv[1])
PULSO = 16 * CUADRO
N = guion["cuadros"] * CUADRO
escenas = guion["escenas"]
colchon, marimba, bajo, golpes, efectos = pistas(N, 5)

# ---------- Armonía ----------
ACORDES = {
    "D": ("D2", ["D3", "A3", "D4", "F#4", "A4"]),
    "Bm": ("B1", ["B2", "F#3", "A3", "D4", "F#4"]),
    "G": ("G1", ["G2", "D3", "B3", "D4", "A4"]),
    "A": ("A1", ["A2", "E3", "A3", "C#4", "E4"]),
    "Em": ("E2", ["E3", "B3", "D4", "G4", "B4"]),
}
VUELTAS = [["D", "Bm", "G"], ["G", "D", "Bm"], ["Bm", "G", "D"], ["G", "Em", "D"], ["Bm", "Em", "G"], ["G", "Bm", "Em"]]
compases = []  # (muestra, pulsos, acorde, escena)
for k, e in enumerate(escenas):
    pulsos, p = (min(e["desde"] + e["dura"], guion["remate"]) - e["desde"]) // 16, 0
    while p < pulsos:
        dura = min(4, pulsos - p)
        ultimo = p + dura >= pulsos
        # Cada escena termina en el acorde que pide el siguiente; la última, en casa.
        nombre = "D" if k == len(escenas) - 1 else "A" if ultimo else VUELTAS[k % len(VUELTAS)][(p // 4) % 3]
        compases.append(((e["desde"] + p * 16) * CUADRO, dura, nombre, k))
        p += dura

DIBUJO = [0, None, 2, None, 3, None, 1, 4, None, 2, None, 3, 1, None, 4, None]
for en, pulsos, nombre, k in compases:
    grave, voces = ACORDES[nombre]
    largo = pulsos * PULSO + SR // 3
    t = np.arange(largo) / SR
    forma = np.clip(t / 0.12, 0, 1) * np.clip((largo / SR - t) / 0.4, 0, 1)
    for v in voces[:4]:
        for desafine, lado in ((-0.04, -0.7), (0.045, 0.7)):
            f = hz(v) * 2 ** (desafine / 12)
            y = sum(np.sin(TAU * f * h * t + azar.uniform(0, TAU)) / h / (1 + (f * h / 1900) ** 2.4) for h in range(1, 9))
            poner(colchon, y * forma, en, 0.036, lado)
    altas = sorted(hz(v) * (2 if hz(v) < 300 else 1) for v in voces)
    for s in range(pulsos * 4):
        v = DIBUJO[s % 16]
        if v is not None:
            poner(marimba, tecla(altas[v] * (2 if s % 16 in (7, 14) else 1), 0.8), en + s * PULSO // 4 + (s % 2) * 400, 0.2 if s % 4 else 0.27, 0.55 * np.sin(s * 1.9))
    fuerte = 0 if k == 0 else 1
    for p in range(pulsos):
        aqui = en + p * PULSO
        if fuerte:
            poner(golpes, bombo, aqui, 0.5)
            if p % 2:
                poner(golpes, palma, aqui, 0.36, 0.12)
        for s, nivel in ((1, 0.1), (2, 0.26), (3, 0.1)):
            poner(golpes, plato, aqui + s * PULSO // 4 + (s % 2) * 400, nivel, 0.35 if s == 2 else -0.4)
    raiz = hz(grave) * (2 if hz(grave) < 45 else 1)
    for p, dura, sube in [(0, 1.3, 1), (1.5, 0.8, 1), (2.75, 0.55, 1), (3.25, 0.6, 1.5)]:
        if p < pulsos:
            t = t_(dura * PULSO / SR)
            y = np.tanh(1.6 * (np.sin(TAU * raiz * sube * t) + 0.4 * np.sin(TAU * 2 * raiz * sube * t))) * np.clip(t / 0.006, 0, 1) * np.clip((t[-1] - t) / 0.05, 0, 1) * np.exp(-t * 0.9)
            poner(bajo, y, en + p * PULSO, 0.2 if fuerte else 0.13)

# El remate: un golpe de todos en el acorde de casa, que queda sonando.
fin = guion["remate"] * CUADRO
largo = N - fin + SR
t = np.arange(largo) / SR
for i, v in enumerate(["D2", "D3", "A3", "D4", "F#4", "A4"]):
    y = sum(np.sin(TAU * hz(v) * h * t + azar.uniform(0, TAU)) / h / (1 + (hz(v) * h / 2400) ** 2) for h in range(1, 9))
    poner(colchon, y * np.clip(t / 0.01, 0, 1) * np.exp(-t * 0.8), fin, 0.12, 0.6 * (-1) ** i)
for i, v in enumerate(["D4", "F#4", "A4", "D5", "F#5", "A5", "D6"]):
    poner(marimba, tecla(hz(v), 1.2), fin + i * PULSO // 4, 0.42, -0.5 + i / 6)
poner(efectos, barrido(0.5, 400, 5200), fin - 0.5 * SR, 0.3)
poner(golpes, bombo, fin, 1.1)
poner(golpes, palma, fin, 0.9)
poner(golpes, banda(azar.standard_normal(2 * SR), 4200, 12000) * np.exp(-t_(2) * 2.6), fin, 0.34)

# ---------- Lo que se ve, se oye ----------
ESCALA = ["D4", "E4", "F#4", "A4", "B4", "D5", "E5", "F#5", "A5", "B5"]
for k, e in enumerate(escenas[1:], 1):
    en = e["desde"] * CUADRO
    lado = -1 if k % 2 else 1
    poner(efectos, barrido(0.62, 260, 4200), en - 0.5 * SR, 0.24)
    poner(efectos, barrido(0.42, 3600, 420, 0.25), en, 0.12)
    for i, n in enumerate(ESCALA):
        poner(efectos, tecla(hz(n)), en - (15 - i * 1.6) * CUADRO, 0.17, lado * (0.8 - i * 0.17))
    t = t_(0.5)
    poner(efectos, np.sin(TAU * np.cumsum(92 * np.exp(-t * 9) + 40) / SR) * np.exp(-t * 7), en, 0.34)

for i, n in enumerate(["D5", "F#5", "A5", "D6"]):  # El anillo se arma.
    poner(efectos, campana(hz(n)), (6 + i * 5) * CUADRO, 0.1, -0.5 + 0.33 * i)


def listo(en, i=0):
    """Dos notas que suben: algo quedó marcado."""
    for j, n in enumerate((("A5", "D6"), ("B5", "E6"), ("D6", "F#6"), ("E6", "A6"))[i % 4]):
        poner(efectos, campana(hz(n)), en + j * 0.07 * SR, 0.085, 0.3)


t = t_(0.2)
madera = np.sin(TAU * (150 * t + 60 * (1 - np.exp(-t * 40)) / 40)) * np.exp(-t * 26) + 0.4 * banda(azar.standard_normal(len(t)), 300, 1800) * np.exp(-t * 90)
for e in escenas:
    for i, m in enumerate(e["marcas"]):
        en = m["en"] * CUADRO
        lado = -0.4 if i % 2 == 0 else 0.4
        if e["escena"] == "charla":
            poner(efectos, burbuja(430 + 70 * i, 940 + 150 * i), en - 2 * CUADRO, 0.3, lado)
        elif e["escena"] == "productos":
            poner(efectos, barrido(0.34, 700, 3600, 0.6), en - 8 * CUADRO, 0.13, lado)
            poner(efectos, burbuja(520 + 90 * i, 1040 + 180 * i), en, 0.22, lado)
        elif e["escena"] == "entrega":
            poner(efectos, barrido(0.3, 900, 3000, 0.6), en - 8 * CUADRO, 0.1, 0.5)
            listo(en + 6 * CUADRO, i)
        elif e["escena"] == "compromisos":
            poner(efectos, barrido(0.3, 900, 3000, 0.6), en - 7 * CUADRO, 0.1, lado)
            listo(e["palabras"][m["palabra"] + m["cuantas"] - 1]["en"] * CUADRO + CUADRO, i)
        elif e["escena"] not in ("hola", "cierre"):
            poner(efectos, madera, en + CUADRO, 0.62, lado * 0.4)
            poner(efectos, tecla(hz(("D4", "F#4", "A4", "D5")[i % 4])), en + CUADRO, 0.16)

# El público celebra al final: muchas voces y muchas palmas, cada una a su aire.
final = escenas[-1]["desde"] * CUADRO
dura = (N - final) / SR + 0.6
t = t_(dura)
griterio = np.stack([banda(azar.standard_normal(len(t)), a, b) * (1 + 0.5 * np.sin(TAU * c * t + a)) for a, b, c in ((520, 900, 1.7), (980, 1500, 2.3), (1900, 2700, 3.1))]).sum(0)
griterio *= np.clip(t / 0.5, 0, 1) * np.clip((dura - t) / 1.1, 0, 1) / np.abs(griterio).max()
# Con el golpe final, el griterío crece.
griterio *= 0.72 + 0.9 * np.exp(-(((t - (fin - final) / SR - 0.75) / 0.55) ** 2))
poner(efectos, griterio, final - 0.3 * SR, 0.13)
for _ in range(150):
    poner(efectos, clic, final + azar.uniform(0, dura - 1.1) * SR, azar.uniform(0.02, 0.07), azar.uniform(-0.9, 0.9))
for i, n in enumerate(["D5", "A5", "D6", "F#6"]):
    poner(efectos, campana(hz(n)), final + (8 + i * 4) * CUADRO, 0.09, -0.3 + 0.2 * i)

vaiven = bombeo(N, PULSO, escenas[1]["desde"] * CUADRO)
musica = colchon * vaiven + marimba * (0.4 + 0.6 * vaiven) + bajo * vaiven + golpes
mezclar(sys.argv[2], voz, musica, efectos, fin, N)
