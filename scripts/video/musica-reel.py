"""La música y los sonidos del reel.

    python musica-reel.py taller/ salida.wav     lee voz.wav, tiempos.json y golpes.json

Va a 120 pulsos por minuto, que son 15 cuadros justos. Cada página suena a su negocio: cumbia para los churrascos,
tambores para el karate y la canción de la casa para Aurora. Lo que se ve moverse suena en su cuadro (golpes.json sale
de reel.html), y el final deja todo listo para el principio, porque los reels se repiten solos.
"""

import json
import sys
from pathlib import Path

import numpy as np

from instrumentos import SR, TAU, acorde, azar, banda, barrido, bombo, burbuja, campana, clic, golpe_sordo, hz, nota_baja, palma, plato, ruido, t_, tecla, toque
from mezcla import CUADRO, abrir, bombeo, mezclar, pistas, poner

guion, voz = abrir(sys.argv[1])
suenan = json.loads((Path(sys.argv[1]) / "golpes.json").read_text())
PULSO = 15 * CUADRO
N = guion["cuadros"] * CUADRO
DE = {e["escena"]: e["desde"] for e in guion["escenas"]}
colchon, piano, marimba, bajo, golpes, tambores, efectos = pistas(N, 7)
SEMI = 3.75  # Una semicorchea, en cuadros.


# ---------- Los instrumentos de esta música ----------
def guiro(dura, dientes):
    """Un palito contra las muescas del güiro."""
    t = t_(dura)
    return banda(azar.standard_normal(len(t)), 2400, 7600) * np.clip(np.sin(TAU * dientes * t), 0, 1) ** 1.5 * np.clip(t / 0.008, 0, 1) * np.exp(-((t / dura) ** 3) * 3)


def cuero(f, dura=0.9, cae=5.0, palo=0.5):
    """Un parche: el tono baja al soltarse y el palo suena al principio."""
    t = t_(dura)
    y = np.sin(TAU * np.cumsum(f * (1 + 0.55 * np.exp(-t * 26))) / SR) * np.exp(-t * cae)
    y += 0.42 * np.sin(TAU * np.cumsum(1.58 * f * (1 + 0.3 * np.exp(-t * 30))) / SR) * np.exp(-t * cae * 1.9)
    return np.tanh(1.5 * (y + palo * banda(azar.standard_normal(len(t)), 180, 2600) * np.exp(-t * 75))) * np.clip(t / 0.0015, 0, 1)


def acordeon(f, dura):
    """Dos lengüetas casi afinadas: de ahí el temblor."""
    t = t_(dura)
    y = sum(np.sin(TAU * f * h * d * t + h) / h ** (1.15 if h % 2 else 1.5) for d in (0.9965, 1.0035) for h in range(1, 12) if f * h < 8000)
    return y * 0.5 * np.clip(t / 0.018, 0, 1) * np.clip((dura - t) / 0.05, 0, 1) * (0.72 + 0.28 * np.exp(-t * 7))


def cuerda(f, dura=1.5, brillo=0.5):
    """Una cuerda pulsada, como de koto (Karplus-Strong)."""
    n, largo = int(SR / f), int(dura * SR)
    vuelta = banda(azar.standard_normal(n), 60, 9000)
    vuelta /= np.abs(vuelta).max()
    sal = np.zeros(largo)
    for i in range(0, largo, n):
        m = min(n, largo - i)
        sal[i : i + m] = vuelta[:m]
        vuelta = 0.996 * (brillo * vuelta + (1 - brillo) * 0.5 * (vuelta + np.roll(vuelta, 1)))
    t = np.arange(largo) / SR
    return sal * np.exp(-t * 1.6) * np.clip((dura - t) / 0.1, 0, 1)


abierto = ruido(0.3, 6500, 15000, 15)
crash = ruido(2, 4200, 12000, 2.8)
t = t_(0.24)
cencerro = banda(np.sign(np.sin(TAU * 560 * t)) + np.sign(np.sin(TAU * 845 * t)), 480, 4200) * np.exp(-t * 19)
rasca, raspa = guiro(0.2, 92), guiro(0.065, 120)
grande, mediano = cuero(62, 1.3, 3.6, 0.65), cuero(104, 0.7, 6.5)
conga, slap = cuero(208, 0.34, 12, 0.3), banda(cuero(300, 0.16, 30, 1.0), 500, 5200)
t = t_(0.07)
aro = (np.sin(TAU * 1720 * t) + 0.7 * np.sin(TAU * 2390 * t)) * np.exp(-t * 85)
t = t_(0.16)
chasquido = banda(azar.standard_normal(len(t)), 1300, 5200) * (np.exp(-t * 90) + 0.25 * np.exp(-t * 24)) * np.clip(t / 0.001, 0, 1)
t = t_(0.2)
madera = np.sin(TAU * (150 * t + 60 * (1 - np.exp(-t * 40)) / 40)) * np.exp(-t * 26) + 0.4 * banda(azar.standard_normal(len(t)), 300, 1800) * np.exp(-t * 90)
t = t_(3)
gong = sum(a * np.sin(TAU * f * t + 0.7 * np.sin(TAU * f * 0.503 * t) * np.exp(-t * 1.5)) * np.exp(-t * c) for f, a, c in ((98, 1, 1.0), (147, 0.7, 1.3), (233, 0.5, 1.7), (371, 0.32, 2.4), (612, 0.2, 3.4))) * np.clip(t / 0.02, 0, 1)

ACORDES = {
    "D": ("D2", ["D4", "F#4", "A4", "D5"]),
    "Bm": ("B1", ["D4", "F#4", "B4", "D5"]),
    "G": ("G1", ["D4", "G4", "B4", "D5"]),
    "A": ("A1", ["C#4", "E4", "A4", "E5"]),
    "Em": ("E2", ["E4", "G4", "B4", "E5"]),
}
raiz = lambda grave: hz(grave) * (2 if hz(grave) < 45 else 1)


def sosten(voces, n, pulsos, nivel, brillo=2300):
    """Un acorde largo de fondo."""
    largo = int(pulsos * PULSO + SR // 5)
    t = np.arange(largo) / SR
    forma = np.clip(t / 0.05, 0, 1) * np.clip((largo / SR - t) / 0.25, 0, 1)
    for v in voces:
        for desafine, lado in ((-0.05, -0.8), (0.05, 0.8)):
            f = hz(v) * 2 ** (desafine / 12)
            poner(colchon, sum(np.sin(TAU * f * h * t + azar.uniform(0, TAU)) / h / (1 + (f * h / brillo) ** 2.2) for h in range(1, 9)) * forma, n * CUADRO, nivel, lado)


def redoble(desde, hasta, nivel, que=palma):
    """Cada vez más seguido y más fuerte, hasta el cuadro `hasta`."""
    n = float(desde)
    while n < hasta - 0.5:
        u = (n - desde) / (hasta - desde)
        poner(golpes, que, n * CUADRO, nivel * (0.25 + 0.75 * u), 0.1)
        n += 7.5 if u < 0.34 else SEMI if u < 0.75 else SEMI / 2


# ---------- Al Paso: cumbia ----------
# El güiro raspa largo y dos cortas, el bajo camina por la quinta y el acordeón contesta a contratiempo.
TONADA = [None, "F#5", "A5", None, "B5", "A5", "F#5", None, None, "E5", "G5", None, "A5", "G5", "E5", None]
for p in range(8):
    n0 = DE["alpaso"] + p * 15
    nombre = ["D", "D", "G", "D", "A", "A", "G", "A"][p]
    grave, voces = ACORDES[nombre]
    for s, (onda, nivel) in enumerate(((rasca, 0.42), (None, 0), (raspa, 0.26), (raspa, 0.34))):
        if onda is not None:
            poner(golpes, onda, (n0 + s * SEMI) * CUADRO, nivel, 0.45)
    poner(golpes, bombo, n0 * CUADRO, 0.85 if p % 2 == 0 else 0.55)
    poner(golpes, cencerro, n0 * CUADRO, 0.13 if p % 2 else 0.17, -0.5)
    if p % 2:
        poner(tambores, conga, (n0 + 2 * SEMI) * CUADRO, 0.34, -0.3)
        poner(tambores, conga, (n0 + 3 * SEMI) * CUADRO, 0.4, -0.3)
        poner(golpes, palma, n0 * CUADRO, 0.34, 0.1)
    else:
        poner(tambores, slap, (n0 + 2 * SEMI) * CUADRO, 0.3, -0.35)
    for cuando, sube, dura in ((0, 1, 0.34),) if p % 2 == 0 else ((0, 1.5, 0.2), (2, 2 if p % 4 == 1 else 1.5, 0.2)):
        poner(bajo, nota_baja(raiz(grave) * sube, dura), (n0 + cuando * SEMI) * CUADRO, 0.42)
    for i, v in enumerate(voces[:3]):  # El acordeón, a contratiempo.
        poner(piano, acordeon(hz(v), 0.13), (n0 + 2 * SEMI) * CUADRO, 0.085, -0.3 + 0.3 * i)
    for c in range(2):
        nota = TONADA[(p * 2 + c) % 16]
        if nota and p >= 3:  # La melodía entra cuando termina la frase.
            poner(piano, acordeon(hz(nota), 0.21), (n0 + c * 7.5) * CUADRO, 0.15, 0.2)
            poner(marimba, tecla(hz(nota) / 2, 0.8), (n0 + c * 7.5) * CUADRO, 0.16, 0.2)
poner(golpes, crash, 0, 0.3, -0.2)

# ---------- Kenpo: tambores ----------
k0 = DE["kenpo"]
poner(tambores, grande, k0 * CUADRO, 1.1)
poner(efectos, gong, k0 * CUADRO, 0.1)
for n, onda, nivel, lado in ((15, mediano, 0.4, -0.3), (22.5, mediano, 0.3, 0.3), (30, grande, 0.85, 0), (45, mediano, 0.5, -0.3), (48.75, mediano, 0.36, 0.3), (52.5, mediano, 0.5, -0.3), (56.25, mediano, 0.6, 0.3)):
    poner(tambores, onda, (k0 + n) * CUADRO, nivel, lado)
for s in range(8, 30):
    poner(golpes, aro, (k0 + s * SEMI) * CUADRO, (0.16, 0.05, 0.1, 0.07)[s % 4], 0.5 - 0.3 * (s % 2))
for p in range(4, 7):
    poner(tambores, grande, (k0 + p * 15) * CUADRO, 0.9)
    poner(tambores, mediano, (k0 + p * 15 + 7.5) * CUADRO, 0.62, 0.25)
for n, v in ((0, "B3"), (0, "F#4"), (30, "D5"), (37.5, "E5"), (41.25, "D5"), (45, "B4"), (52.5, "A4"), (60, "B4")):
    poner(marimba, cuerda(hz(v)), (k0 + n) * CUADRO, 0.3, 0.3 if n else 0)
for f in ("B1", "F#2"):  # Un fondo hondo, casi quieto.
    sosten([f], k0, 7, 0.05, 700)

# ---------- La canción de la casa: Aurora, los servicios y el cierre ----------
MELODIA = [0, 2, 3, None, 2, 3, None, 1]
# Cada tramo son dos pulsos: dónde parte, qué acorde lleva y cuánta banda toca (1 apenas, 3 todos).
TRAMOS = [(DE["aurora"] + i * 30, c, b) for i, (c, b) in enumerate((("D", 2), ("Bm", 2), ("G", 3), ("A", 3)))]
TRAMOS += [(DE["servicios"] + i * 30, c, 3) for i, c in enumerate(("D", "Bm", "G", "A"))]
TRAMOS += [(DE["cierre"] + i * 30, c, b) for i, (c, b) in enumerate((("Bm", 2), ("G", 2), ("Em", 2), ("A", 2), ("D", 3), ("Bm", 3), ("G", 3), ("A", 3)))]
for k, (n0, nombre, banda_) in enumerate(TRAMOS):
    grave, voces = ACORDES[nombre]
    sosten(voces[:3], n0, 2, 0.032 if banda_ > 1 else 0.026)
    en_servicios = DE["servicios"] <= n0 < DE["repisa"]
    for s in range(8):
        aqui = (n0 + s * SEMI) * CUADRO
        deja = 0.35 if en_servicios and 1 <= s <= 4 else 1  # Ahí se nombra cada servicio, con una sola palabra.
        grado = MELODIA[s]
        if grado is not None and (s % 2 == 0 or banda_ != 1):
            poner(marimba, tecla(hz(voces[grado]) * (2 if s in (3, 6) else 1), 1.0), aqui, (0.32 if s % 4 == 0 else 0.24) * deja, 0.5 * np.sin(s * 1.7 + k))
        if banda_ >= 2 and s in (0, 3, 6):  # El piano, a contratiempo.
            for i, v in enumerate(voces):
                poner(piano, toque(hz(v)), aqui, (0.15 if s else 0.2) * (1 if banda_ == 3 else 0.55) * deja, -0.35 + 0.23 * i)
        for cuando, dura, sube in ((0, 0.3, 1), (3, 0.2, 1), (4, 0.18, 2), (6, 0.3, 1.5 if k % 2 else 1)):
            if s == cuando and (banda_ > 1 or s in (0, 4)):
                poner(bajo, nota_baja(raiz(grave) * sube, dura), aqui, 0.38 if banda_ > 1 else 0.3)
        if banda_ >= 2:
            poner(golpes, plato, aqui, (0.34, 0.17, 0, 0.2)[s % 4], 0.35 if s % 4 == 3 else -0.3)
            if s % 4 == 2:
                poner(golpes, abierto, aqui, 0.3, 0.25)
        if s % 4 == 0:
            poner(golpes, bombo, aqui, 0.92 if banda_ > 1 else 0.7)
        if s == 4:
            poner(golpes, palma if banda_ > 1 else chasquido, aqui, (0.54 if banda_ > 2 else 0.34) * (0.7 if en_servicios else 1), 0.12)
for escena, nivel in (("aurora", 0.24), ("servicios", 0.34)):
    poner(golpes, crash, DE[escena] * CUADRO, nivel, -0.2)
poner(golpes, crash, (DE["cierre"] + 120) * CUADRO, 0.34, -0.2)
redoble(DE["aurora"] + 90, DE["servicios"], 0.34)
redoble(DE["cierre"] + 75, DE["cierre"] + 120, 0.34)
redoble(guion["cuadros"] - 30, guion["cuadros"] - 7, 0.3)

# ---------- La repisa: casi en silencio, para escuchar la pregunta ----------
e0 = DE["repisa"]
sosten(ACORDES["Em"][1], e0, 2, 0.034)
sosten(ACORDES["A"][1], e0 + 30, 2, 0.034)
for p, (grave, sube) in enumerate((("E2", 1), ("E2", 1.5), ("A1", 1), ("A1", 2))):
    poner(bajo, nota_baja(raiz(grave) * sube, 0.24), (e0 + p * 15) * CUADRO, 0.34)
    if p % 2:
        poner(golpes, chasquido, (e0 + p * 15) * CUADRO, 0.5, 0.15)
poner(efectos, barrido(0.9, 220, 5200, 0.94), (e0 + 33) * CUADRO, 0.16)

# ---------- Lo que se ve, se oye ----------
GRADOS = ["B4", "D5", "E5", "F#5", "A5", "B5", "D6"]
ESCALA = ["D5", "F#5", "A5", "B5", "D6", "F#6"]
t = t_(0.5)
aletea = banda(azar.standard_normal(len(t)), 700, 5200) * np.clip(np.sin(TAU * (30 - 22 * t) * t), 0, 1) ** 3 * np.exp(-t * 5)  # La cinta que corre en el proyector.
bip = lambda f, dura=0.07: np.sign(np.sin(TAU * f * t_(dura))) * np.clip((dura - t_(dura)) / 0.01, 0, 1) * 0.5  # noqa: E731
CAE = {
    "toldo": [(madera, 0, 0.5, 0), (ruido(0.16, 250, 1500, 22), 0.5, 0.3, 0)],
    "cinto": [(ruido(0.2, 120, 900, 20), 0, 0.5, 0), (mediano, 0, 0.3, 0)],
    "casco": [(banda(cuero(330, 0.2, 24, 0.9), 200, 4200), 0, 0.42, 0), (madera, 0, 0.35, 0)],
    "nada": [(madera, 0, 0.45, 0)],
}
LLEGA = [  # Qué suena con cada foto, apenas termina de nombrarse el servicio.
    [(campana(hz("A6")), 11, 0.09, 0.2), (campana(hz("D7")), 14, 0.09, 0.3)],
    [(bip(660), 16, 0.1, -0.2), (bip(990), 18, 0.1, 0.2), (bip(880, 0.1), 20, 0.09, 0)],
    [(aletea, 17, 0.26, 0.1)],
    [(madera, 18, 0.45, 0), (clic, 18, 0.5, 0), (madera, 21, 0.3, 0)],
    [(campana(hz("E6")), 0, 0.17, 0.2), (campana(hz("B5")), 6, 0.13, 0.1)],  # La campanilla de la puerta del negocio.
]


def sonido(g):
    """Cada sonido, en pedazos: (onda, cuadros de atraso, nivel, lado)."""
    que, i, lado, baja = g["tipo"], g.get("i", 0), g.get("lado", 0), 0.5 if g.get("suave") else 1
    if que == "giro":
        return [(barrido(0.5, 260, 2600, 0.42, 1.1), -3, 0.24 * baja, 0.4 * lado)]
    if que == "cae":
        return [(onda, d, v * baja, l) for onda, d, v, l in CAE[g["traje"]]]
    if que == "acerca":
        return [(barrido(0.5, 380, 1500, 0.8, 1.2), 0, 0.09, 0)]
    if que == "toque":
        return [(clic, 0, 0.55, 0), (burbuja(520, 980, 0.1), 0.5, 0.36, 0)]
    if que == "grado":
        negro = i == 6
        return [(chasquido, 0, 0.5 + 0.05 * i, 0.25 * (-1) ** i), (barrido(0.14, 1400, 5200, 0.7), -3, 0.14, 0), (cuerda(hz(GRADOS[i]), 1.3, 0.6), 0, 0.42, 0),
                *([(gong, 0, 0.13, 0), (grande, 0, 0.5, 0), (crash, 0, 0.2, 0), (cuerda(hz("B3"), 1.6, 0.6), 0, 0.5, 0)] if negro else [])]
    if que == "etiqueta":
        if g.get("suave"):
            return [(ruido(0.1, 500, 4200, 45), 1, 0.13, lado * 0.5), (madera, 1, 0.24, 0)]
        return [(barrido(0.16, 600, 2400, 0.8), -3, 0.12, 0), (ruido(0.1, 500, 4200, 45), 2, 0.34, 0), (madera, 2, 0.42, 0), (campana(hz("D6")), 3, 0.06, 0.2), (campana(hz("A6")), 5, 0.06, 0.3)]
    if que == "sale":
        return [(barrido(0.36, 500, 3000, 0.75, 1.1), -4, 0.2, 0)]
    if que == "desliza":
        return [(barrido(0.34, 500, 3400, 0.5, 1.0), 0, 0.24, 0)]
    if que == "foto":
        return [(golpe_sordo(96, 0.45, 8), 0, 0.5, 0), *LLEGA[i]]
    if que == "precio":
        return [(tecla(hz(ESCALA[i])), 0, 0.34, -0.5 + 0.2 * i), (campana(hz(ESCALA[i]) * 2), 0, 0.05, -0.5 + 0.2 * i), (clic, 0, 0.25, 0)]
    if que == "tecla":
        return [(clic, 0, 0.42, 0.2 * np.sin(i * 2.1)), (madera, 0, 0.12, 0)]
    if que == "pieza":
        return [(burbuja(240 + 60 * i, 620 + 110 * i, 0.14), 0, 0.4, 0), (madera, 0, 0.34, 0), (tecla(hz(ESCALA[i])), 0, 0.22, 0)]
    if que == "dato":
        return [(madera, 0, 0.3, 0), *acorde(["D6", "F#6"], 2, 0.07)]
    raise SystemExit(f"No hay sonido para «{que}»")


for g in suenan:
    for onda, tarda, nivel, lado in sonido(g):
        poner(efectos, onda, (g["n"] + tarda) * CUADRO, nivel, np.clip(lado, -1, 1))

vaiven = bombeo(N, PULSO, 0)
en_kenpo = (np.arange(vaiven.size) >= k0 * CUADRO) & (np.arange(vaiven.size) < DE["aurora"] * CUADRO)
vaiven[en_kenpo] = 1  # Ahí no hay bombo que aparte al resto.
musica = colchon * vaiven + piano * (0.5 + 0.5 * vaiven) + marimba * (0.4 + 0.6 * vaiven) + bajo * vaiven + golpes + tambores
# Cada servicio se dice con una sola palabra: la banda le abre un hueco.
cuadro = np.arange(vaiven.size) / CUADRO
for e in guion["escenas"]:
    if e["escena"] == "servicios":
        for m in e["marcas"]:
            musica *= 1 - 0.5 * np.clip((cuadro - m["en"] + 1.5) / 1.5, 0, 1) * np.clip((m["en"] + 13 - cuadro) / 3, 0, 1)
mezclar(sys.argv[2], voz, musica, efectos, N, N, aire=-18.8, cede=0.56, fuerza=-13.4, apaga=0.03, techo=0.74)
