"""La música y los sonidos del anuncio.

    python musica-anuncio.py taller/ salida.wav     lee voz.wav, tiempos.json y golpes.json

Va a 120 pulsos por minuto, que son 15 cuadros justos: las escenas cambian en el pulso.
Lo que se ve golpear, saltar o abrirse suena en su cuadro; la lista la entrega anuncio.html.
"""

import json
import sys
from pathlib import Path

import numpy as np

from instrumentos import SR, TAU, azar, banda, barrido, bombo, burbuja, campana, clic, hz, palma, plato, t_, tecla
from mezcla import CUADRO, abrir, bombeo, mezclar, pistas, poner

guion, voz = abrir(sys.argv[1])
suenan = json.loads((Path(sys.argv[1]) / "golpes.json").read_text())
PULSO = 15 * CUADRO
N = guion["cuadros"] * CUADRO
fin = guion["remate"] * CUADRO
DE = {e["escena"]: e["desde"] for e in guion["escenas"]}
colchon, piano, marimba, bajo, golpes, efectos = pistas(N, 6)

# ---------- Los instrumentos de esta música ----------
abierto = banda(azar.standard_normal(int(0.3 * SR)), 6500, 15000) * np.exp(-t_(0.3) * 15)
crash = banda(azar.standard_normal(2 * SR), 4200, 12000) * np.exp(-t_(2) * 2.8)


def toque(f, dura=0.42):
    """Piano de baile: un golpe corto con muchos armónicos que se cierran."""
    t = t_(dura)
    y = sum(np.sin(TAU * f * h * (1 + 0.0004 * h * h) * t) / h**1.05 * np.exp(-t * (3.4 + 2.3 * h)) for h in range(1, 10) if f * h < 9000)
    return y * np.clip(t / 0.0025, 0, 1) * np.clip((dura - t) / 0.05, 0, 1)


def nota_baja(f, dura):
    t = t_(dura)
    filtro = np.exp(-t * 11)
    y = np.sin(TAU * f * t) + 0.55 * np.sin(TAU * 2 * f * t) * (0.4 + filtro) + 0.34 * np.sin(TAU * 3 * f * t) * filtro + 0.22 * np.sin(TAU * 4 * f * t) * filtro
    return np.tanh(1.7 * y) * np.clip(t / 0.004, 0, 1) * np.clip((dura - t) / 0.04, 0, 1) * np.exp(-t * 1.4)


def redoble(desde, hasta, nivel):
    """Palmas cada vez más seguidas y más fuertes, hasta el cuadro `hasta`."""
    n, paso = float(desde), 7.5
    while n < hasta - 0.5:
        u = (n - desde) / (hasta - desde)
        poner(golpes, palma, n * CUADRO, nivel * (0.25 + 0.75 * u), 0.1)
        paso = 7.5 if u < 0.34 else 3.75 if u < 0.75 else 1.875
        n += paso


# ---------- Armonía: un acorde cada dos pulsos ----------
ACORDES = {
    "D": ("D2", ["D4", "F#4", "A4", "D5"]),
    "Bm": ("B1", ["D4", "F#4", "B4", "D5"]),
    "G": ("G1", ["D4", "G4", "B4", "D5"]),
    "A": ("A1", ["C#4", "E4", "A4", "E5"]),
    "Em": ("E2", ["E4", "G4", "B4", "E5"]),
}
# Por escena: los acordes y cuánta banda toca (0 la melodía sola, 3 todos).
PARTES = {
    "idea": (["D", "D"], 0), "andar": (["Bm", "A"], 1), "marca": (["D", "G"], 3),
    "bots": (["D", "Bm", "G"], 3), "web": (["A", "D"], 3), "apps": (["G", "Em", "A"], 3), "reels": (["Bm", "G"], 3), "video": (["Em", "G", "A"], 3),
    "app": (["D", "D", "Bm"], 2), "eliges": (["G", "D", "A"], 2), "armas": (["Bm", "G", "D", "A"], 2), "mandas": (["Em", "G", "A"], 3),
    "precio": (["G", "A", "Bm"], 2), "sorpresa": (["Em", "A"], 3), "partimos": (["A"], 1), "cierre": (["G", "A", "D"], 3),
}
# La caja sorpresa se queda con el silencio, hasta el portazo.
portazo = next(g["n"] for g in suenan if g["que"] == "portazo")
CALLA = (DE["sorpresa"] + 7, portazo)
callado = lambda n: CALLA[0] <= n < CALLA[1]
# La melodía de la casa, en corcheas; los números son grados del acorde.
MELODIA = [0, 2, 3, None, 2, 3, None, 1]

for e in guion["escenas"]:
    acordes, banda_ = PARTES[e["escena"]]
    trozos = (min(e["desde"] + e["dura"], guion["remate"]) - e["desde"]) // 30
    for k in range(trozos):
        n0 = e["desde"] + k * 30
        en = n0 * CUADRO
        grave, voces = ACORDES[acordes[min(k, len(acordes) - 1)]]
        # Colchón.
        largo = 2 * PULSO + SR // 4
        t = np.arange(largo) / SR
        forma = np.clip(t / 0.05, 0, 1) * np.clip((largo / SR - t) / 0.3, 0, 1)
        if not callado(n0 + 1):
            for v in voces[:3]:
                for desafine, lado in ((-0.05, -0.8), (0.05, 0.8)):
                    f = hz(v) * 2 ** (desafine / 12)
                    y = sum(np.sin(TAU * f * h * t + azar.uniform(0, TAU)) / h / (1 + (f * h / 2300) ** 2.2) for h in range(1, 9))
                    poner(colchon, y * forma, en, 0.032 if banda_ else 0.026, lado)
        for s in range(16):  # semicorcheas de los dos pulsos: van de a 3,75 cuadros
            n = n0 + s * 3.75
            if s >= 8 or callado(n):
                continue
            aqui = n * CUADRO
            grado = MELODIA[(s + 8 * (k % 2)) % 8]
            if grado is not None and (s % 2 == 0 or banda_ != 1):
                f = hz(voces[grado]) * (2 if s in (3, 6) else 1)
                poner(marimba, tecla(f, 1.0), aqui, 0.3 if s % 4 == 0 else 0.22, 0.5 * np.sin(s * 1.7 + k))
            if banda_ >= 2 and s in (0, 3, 6):  # Los golpes de piano, a contratiempo.
                for i, v in enumerate(voces):
                    poner(piano, toque(hz(v)), aqui, (0.15 if s else 0.19) * (1 if banda_ == 3 else 0.6), -0.35 + 0.23 * i)
            if banda_ >= 1:
                raiz = hz(grave) * (2 if hz(grave) < 45 else 1)
                for cuando, dura, sube in ((0, 0.3, 1), (3, 0.2, 1), (4, 0.18, 2), (6, 0.3, 1.5 if k % 2 else 1)):
                    if s == cuando:
                        poner(bajo, nota_baja(raiz * sube, dura), aqui, 0.38 if banda_ > 1 else 0.27)
                poner(golpes, plato, aqui, (0.34, 0.17, 0, 0.2)[s % 4], 0.35 if s % 4 == 3 else -0.3)
                if s % 4 == 2:
                    poner(golpes, abierto, aqui, 0.3 if banda_ > 1 else 0.18, 0.25)
            if s % 4 == 0:
                if banda_ >= 1:
                    poner(golpes, bombo, aqui, 0.9)
                if s == 4:
                    poner(golpes, palma, aqui, 0.54 if banda_ >= 2 else 0.3, 0.12)

for escena in ("marca", "bots", "app", "mandas", "sorpresa", "cierre"):
    n = portazo if escena == "sorpresa" else DE[escena]
    poner(golpes, crash, n * CUADRO, 0.26, -0.2)
redoble(DE["andar"] + 30, DE["marca"], 0.4)
redoble(DE["precio"] - 22, DE["precio"], 0.26)
redoble(DE["partimos"], DE["cierre"], 0.44)
redoble(guion["remate"] - 30, guion["remate"], 0.4)

# El remate: un golpe de todos en el acorde de casa, que queda sonando.
largo = N - fin + SR
t = np.arange(largo) / SR
for i, v in enumerate(["D2", "D3", "A3", "D4", "F#4", "A4", "D5"]):
    y = sum(np.sin(TAU * hz(v) * h * t + azar.uniform(0, TAU)) / h / (1 + (hz(v) * h / 2600) ** 2) for h in range(1, 9))
    poner(colchon, y * np.clip(t / 0.008, 0, 1) * np.exp(-t * 0.9), fin, 0.12, 0.6 * (-1) ** i)
    poner(piano, toque(hz(v) * 2, 1.4), fin, 0.24, 0.4 * (-1) ** i)
for i, v in enumerate(["D4", "F#4", "A4", "D5", "F#5", "A5", "D6"]):
    poner(marimba, tecla(hz(v), 1.2), fin + i * PULSO // 4, 0.42, -0.5 + i / 6)
for n in (30, 37.5, 45):  # Y tres toques de despedida.
    for i, v in enumerate(["D3", "D4", "F#4", "A4", "D5"]):
        poner(piano, toque(hz(v)), fin + n * CUADRO, 0.2 if n < 45 else 0.3, -0.4 + 0.2 * i)
    poner(golpes, bombo, fin + n * CUADRO, 0.7)
poner(golpes, bombo, fin, 1.1)
poner(golpes, palma, fin, 0.9)
poner(golpes, palma, fin + 45 * CUADRO, 0.7)
poner(golpes, crash, fin, 0.38)


# ---------- Lo que se ve, se oye ----------
def ruido(dura, bajo_, alto_, cae):
    return banda(azar.standard_normal(int(dura * SR)), bajo_, alto_) * np.exp(-t_(dura) * cae)


def golpe_sordo(f=92, dura=0.5, cae=7):
    t = t_(dura)
    return np.sin(TAU * np.cumsum(f * np.exp(-t * 9) + 40) / SR) * np.exp(-t * cae)


t = t_(0.2)
madera = np.sin(TAU * (150 * t + 60 * (1 - np.exp(-t * 40)) / 40)) * np.exp(-t * 26) + 0.4 * banda(azar.standard_normal(len(t)), 300, 1800) * np.exp(-t * 90)
t = t_(1.1)
resorte = np.sin(TAU * np.cumsum(190 + 150 * t + (120 * np.exp(-t * 3)) * np.sin(TAU * 13 * t)) / SR) * np.exp(-t * 3.6) * np.clip(t / 0.004, 0, 1)
ESCALA = ["D4", "E4", "F#4", "A4", "B4", "D5", "E5", "F#5", "A5", "B5", "D6", "F#6"]
veces = {}


def acorde(notas, cada, nivel, voz_=campana):
    return [(voz_(hz(v)), i * cada, nivel, -0.4 + 0.8 * i / max(1, len(notas) - 1)) for i, v in enumerate(notas)]


def sonido(que, k, cuanto):
    """Cada sonido, en pedazos: (onda, cuadros de atraso, nivel, lado)."""
    if que == "salta":
        return [(burbuja(260 + 40 * (k % 4), 560 + 90 * (k % 4), 0.16), 0, 0.2, 0), (madera, 0, 0.2, 0)]
    if que == "cae":
        return [(burbuja(1500, 420, 0.3) * 0.7, 0, 0.12, 0), (barrido(0.3, 2600, 700, 0.9), 0, 0.09, 0)]
    if que == "idea":
        return [*acorde(["D6", "A6"], 2.5, 0.16), (golpe_sordo(110), 0, 0.4, 0), (madera, 0, 0.4, 0)]
    if que == "gajo":
        return [(tecla(hz(ESCALA[int(cuanto) % 12]), 1.2), 0, 0.26, 0), (clic, 0, 0.22, 0)]
    if que == "arranca":
        return [(barrido(0.75, 180, 2600, 0.85), 0, 0.26, 0), (golpe_sordo(70, 0.6, 5), 0, 0.4, 0)]
    if que == "abre":
        return [(barrido(0.42, 3600, 420, 0.25), 0, 0.13, 0), *acorde(["A5", "F#5", "D5", "A4"], 1.6, 0.09, tecla)]
    if que == "logo":
        return [*acorde(["D5", "F#5", "A5", "D6"], 2, 0.12), (golpe_sordo(), 0, 0.3, 0)]
    if que == "bota":
        return [(burbuja(330, 120, 0.2), 0, 0.4, 0), (madera, 0, 0.36, 0)]
    if que == "pliega":
        return [(barrido(0.2, 420, 2400, 0.7, 1.1), 0, 0.17, 0), (madera, 5, 0.42, 0), (ruido(0.09, 700, 3200, 60), 5, 0.12, 0)]
    if que == "cifras":
        return [(clic, 26 * (1 - (1 - i / 15) ** 0.6), 0.2 + 0.008 * i, 0.3 * np.sin(i)) for i in range(15)]
    if que == "precio":
        return acorde((["E6", "A6"], ["F#6", "B6"], ["D6", "A6"], ["E6", "B6"])[k % 4], 2, 0.13)
    if que == "vuela":
        return [(barrido(0.45, 500, 3200, 0.55, 1.2), -4, 0.2, 0)]
    if que == "tapa":
        subida = [(tecla(hz(v)), -11 + i * 1.15, 0.13, 0.6 - i * 0.13) for i, v in enumerate(ESCALA[:10])]
        return [(barrido(0.5, 260, 4200), -14, 0.22, 0), (golpe_sordo(), 0, 0.42, 0), *subida]
    if que == "traga":
        return [(burbuja(760 + 90 * k, 240 + 30 * k, 0.17), 0, 0.34, 0), (tecla(hz(ESCALA[4 + k])), 0, 0.2, 0)]
    if que == "toca":
        return [(clic, 0, 0.5, 0), (burbuja(520, 980, 0.1), 0.5, 0.3, 0)]
    if que == "desliza":
        return [(barrido(0.34, 900, 2600, 0.4, 1.0), 0, 0.09, 0)]
    if que == "burbuja":
        return [(burbuja(480, 1050), 0, 0.42, 0), (burbuja(720, 1500), 3, 0.34, 0.2)]
    if que == "visto":
        return [(campana(hz("A6")), 0, 0.08, 0.3), (campana(hz("D7")), 2.5, 0.08, 0.4)]
    if que == "timbre":
        return [(golpe_sordo(120, 0.6, 6), 0, 0.85, 0), (madera, 0, 0.7, 0), (ruido(0.12, 500, 5000, 40), 0, 0.42, 0), *[(c, d + 1, v, l) for c, d, v, l in acorde(["A5", "D6", "F#6"], 2, 0.12)]]
    if que == "aterriza":
        return [(golpe_sordo(130, 0.4, 9), 0, 0.6, 0), (madera, 0, 0.6, 0)]
    if que == "resorte":
        return [(resorte, 0, 0.34, 0), (burbuja(200, 760, 0.3), 0, 0.2, 0)]
    if que == "portazo":
        return [(golpe_sordo(140, 0.7, 5), 0, 1.0, 0), (madera, 0, 0.9, 0), (ruido(0.16, 300, 4200, 30), 0, 0.6, 0)]
    if que == "tecla":
        return [(clic, 0, 0.34, 0), (tecla(hz(ESCALA[(k * 5) % 7 + 3]) * 2), 0, 0.07, 0)]
    if que == "remate":
        return [(barrido(0.5, 400, 5200), -15, 0.3, 0), *acorde(["D5", "A5", "D6", "F#6"], 3, 0.12)]
    raise SystemExit(f"No hay sonido para «{que}»")


for g in suenan:
    k = veces.get(g["que"], 0)
    veces[g["que"]] = k + 1
    for onda, tarda, nivel, lado in sonido(g["que"], k, g["cuanto"]):
        fuerza = 1 if g["que"] == "gajo" else g["cuanto"]
        poner(efectos, onda, (g["n"] + tarda) * CUADRO, nivel * fuerza, np.clip(g["lado"] * 0.8 + lado, -1, 1))

# El público celebra al final: muchas voces y muchas palmas, cada una a su aire.
desde = fin - PULSO // 2
dura = (N - desde) / SR + 0.6
t = t_(dura)
griterio = np.stack([banda(azar.standard_normal(len(t)), a, b) * (1 + 0.5 * np.sin(TAU * c * t + a)) for a, b, c in ((520, 900, 1.7), (980, 1500, 2.3), (1900, 2700, 3.1))]).sum(0)
griterio *= np.clip(t / 0.35, 0, 1) * np.clip((dura - t) / 1.6, 0, 1) / np.abs(griterio).max()
poner(efectos, griterio, desde, 0.17)
for _ in range(170):
    poner(efectos, clic, desde + azar.uniform(0.1, dura - 1.1) * SR, azar.uniform(0.02, 0.08), azar.uniform(-0.9, 0.9))

vaiven = bombeo(N, PULSO, DE["andar"] * CUADRO)
musica = colchon * vaiven + piano * (0.5 + 0.5 * vaiven) + marimba * (0.4 + 0.6 * vaiven) + bajo * vaiven + golpes
mezclar(sys.argv[2], voz, musica, efectos, fin, N, aire=-19.5, cede=0.6, fuerza=-13.4)
