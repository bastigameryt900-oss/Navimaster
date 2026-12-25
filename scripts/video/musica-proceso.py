"""La música y los sonidos del video «Cómo trabajamos», hechos a la medida de la voz.

    python musica-proceso.py taller/ salida.wav     lee taller/voz.wav y taller/tiempos.json

El compás sale de la duración de cada escena, así que calza con cualquier texto. Cuando habla
la voz, la música se aparta; en cada cambio de escena, los gajos suben con una escala.
"""

import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

from instrumentos import SR, TAU, azar, banda, barrido, bombo, burbuja, campana, clic, hz, palma, plato, t_, tecla

taller = Path(sys.argv[1])
guion = json.loads((taller / "tiempos.json").read_text())
voz, _ = sf.read(taller / "voz.wav")
CUADRO = SR // 30
PULSO = 16 * CUADRO
N = guion["cuadros"] * CUADRO
escenas = guion["escenas"]


def pista():
    return np.zeros((2, N + 4 * SR))


def poner(p, sonido, en, nivel=1.0, lado=0.0):
    """Suma un sonido en la muestra `en`. `lado` va de -1 (izquierda) a 1 (derecha)."""
    i = int(en)
    if i < 0:
        sonido, i = sonido[-i:], 0
    if i >= p.shape[1]:
        return
    sonido = sonido[: p.shape[1] - i]
    p[0, i : i + len(sonido)] += sonido * nivel * np.cos((lado + 1) * np.pi / 4) * 1.414
    p[1, i : i + len(sonido)] += sonido * nivel * np.sin((lado + 1) * np.pi / 4) * 1.414


colchon, marimba, bajo, golpes, efectos = (pista() for _ in range(5))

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

# ---------- Mezcla ----------
total = N + 4 * SR


def sonoridad(x):
    """LUFS aproximados (curva K) de lo que suena, sin contar los silencios."""
    f = np.fft.rfftfreq(x.shape[-1], 1 / SR) + 1e-6
    peso = (1 + 0.585 * (f / 1500) ** 2 / (1 + (f / 1500) ** 2)) / np.sqrt(1 + (38 / f) ** 4)
    y = np.fft.irfft(np.fft.rfft(np.atleast_2d(x)) * peso, x.shape[-1])
    n = int(0.4 * SR)
    m = y.shape[1] // n * n
    trozos = (y[:, :m].reshape(y.shape[0], -1, n) ** 2).mean(2).sum(0)
    trozos = trozos[trozos > trozos.max() * 0.01]
    return -0.691 + 10 * np.log10(trozos.mean())


# El bombo aparta un poco al resto: de ahí el vaivén.
fase = (np.arange(total) % PULSO) / SR
vaiven = np.where(np.arange(total) >= escenas[1]["desde"] * CUADRO, 1 - 0.45 * np.exp(-fase * 9) * np.clip(fase / 0.004, 0, 1), 1.0)
musica = colchon * vaiven + marimba * (0.4 + 0.6 * vaiven) + bajo * vaiven + golpes
# La sala: una cola corta de ruido que se oscurece.
largo = int(1.6 * SR)
cola = np.arange(largo) / SR
sala = np.stack([banda(azar.standard_normal(largo), 250, 5200) * np.exp(-cola * 3.6) * np.clip((cola - 0.012) / 0.01, 0, 1) for _ in range(2)])
sala /= np.sqrt((sala**2).sum(1, keepdims=True))


def con_sala(x, cuanto):
    m = x.shape[1] + largo
    return x + cuanto * np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(sala, m), m)[:, : x.shape[1]]


musica = con_sala(musica, 0.22)
efectos = con_sala(efectos, 0.4)
musica *= 10 ** ((-20.5 - sonoridad(musica)) / 20)

# Al hablar la voz, la música baja; vuelve despacio en las pausas largas.
habla = np.zeros(total)
habla[: len(voz)] = np.abs(voz)
paso = SR // 200
e1, env = 0.0, []
for x in np.add.reduceat(habla, np.arange(0, total, paso)) / paso:
    meta = 1.0 if x > 0.012 else 0.0
    e1 += (meta - e1) * (0.16 if meta > e1 else 0.014)
    env.append(e1)
aparta = np.interp(np.arange(total), np.arange(len(env)) * paso, env)
aparta *= np.clip((fin - 0.05 * SR - np.arange(total)) / (0.2 * SR), 0, 1)  # El remate entra con todo.
musica *= 1 - 0.62 * aparta
efectos *= 0.9 * (1 - 0.38 * aparta)

voces = np.zeros((2, total))
voces[:, : len(voz)] = voz * 10 ** ((-15.4 - sonoridad(np.stack([voz, voz]))) / 20)
mezcla = voces + musica + efectos
mezcla = np.fft.irfft(np.fft.rfft(mezcla) / (1 + (32 / (np.fft.rfftfreq(total, 1 / SR) + 1e-6)) ** 4), total)[:, :N]
mezcla[:, -int(0.35 * SR) :] *= np.linspace(1, 0, int(0.35 * SR)) ** 0.7
print(f"voz {sonoridad(voces):.1f}  música {sonoridad(musica):.1f}  todo {sonoridad(mezcla):.1f} LUFS, {N / SR:.1f} s")
mezcla *= 10 ** ((-14.8 - sonoridad(mezcla)) / 20)
# Techo blando: los golpes no pasan de -1 dB.
techo = 0.89
fuera = np.abs(mezcla) > 0.6
mezcla[fuera] = np.sign(mezcla[fuera]) * (0.6 + (techo - 0.6) * np.tanh((np.abs(mezcla[fuera]) - 0.6) / (techo - 0.6)))
sf.write(sys.argv[2], mezcla.T.astype(np.float32), SR, subtype="PCM_16")
