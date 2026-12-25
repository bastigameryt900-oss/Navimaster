"""La música del video promocional, sintetizada: no usa grabaciones ni librerías de nadie.

    python musica.py salida.wav

112,5 pulsos por minuto y 9 compases, los mismos que promo.html. Todo se escribe en un
anillo: lo que suena al final sigue sonando al principio, así el bucle no se nota.
"""

import sys
import wave

import numpy as np

SR = 48000
PULSO = 25600  # muestras: 16 cuadros a 30 por segundo
COMPAS = 4 * PULSO
N = 9 * COMPAS
CUADRO = SR // 30
azar = np.random.default_rng(7)
TAU = 2 * np.pi


def hz(nota):
    """'F#4' a hercios."""
    semis = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}[nota[0]] + nota.count("#")
    return 440 * 2 ** ((semis + 12 * (int(nota[-1]) + 1) - 69) / 12)


def poner(pista, sonido, en, nivel=1.0, lado=0.0):
    """Suma un sonido en la muestra `en`, dando la vuelta al anillo. `lado` va de -1 a 1."""
    i = (int(en) + np.arange(len(sonido))) % N
    izq, der = np.cos((lado + 1) * np.pi / 4), np.sin((lado + 1) * np.pi / 4)
    np.add.at(pista[0], i, sonido * nivel * izq * 1.414)
    np.add.at(pista[1], i, sonido * nivel * der * 1.414)


def t_(segundos):
    return np.arange(int(segundos * SR)) / SR


def banda(x, bajo, alto):
    """Filtro suave por frecuencia, de una pasada."""
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    g = 1 / (1 + (bajo / f) ** 4) / (1 + (f / alto) ** 4)
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))


def barrido(segundos, f0, f1, pico=0.8, q=1.6):
    """Ruido que sube o baja de tono, como algo que pasa volando."""
    n = int(segundos * SR)
    ruido = azar.standard_normal(n)
    trozo, salto = 2048, 512
    ven = np.hanning(trozo)
    sal, fr = np.zeros(n + trozo), np.fft.rfftfreq(trozo, 1 / SR) + 1e-6
    for i in range(0, n - trozo, salto):
        c = f0 * (f1 / f0) ** (i / n)
        g = np.exp(-((np.log2(fr / c) * q) ** 2))
        sal[i : i + trozo] += np.fft.irfft(np.fft.rfft(ruido[i : i + trozo] * ven) * g) * ven
    x = np.arange(n) / n
    forma = np.where(x < pico, (x / pico) ** 2.4, np.exp(-(x - pico) * 16))
    sal = sal[:n] * forma
    return sal / np.abs(sal).max()


# ---------- Armonía: un compás por escena ----------
ACORDES = [
    ("D", ["D3", "A3", "E4", "F#4", "A4"]),
    ("D", ["D3", "A3", "C#4", "F#4", "E5"]),
    ("B", ["B2", "F#3", "A3", "D4", "C#5"]),
    ("G", ["G2", "D3", "B3", "F#4", "A4"]),
    ("A", ["A2", "E3", "B3", "C#4", "E4"]),
    ("B", ["B2", "F#3", "A3", "D4", "F#4"]),
    ("G", ["G2", "D3", "A3", "B3", "F#4"]),
    ("G", ["G2", "D3", "F#3", "B3", "A4"]),
    ("A", ["A2", "E3", "A3", "B3", "E4"]),
]
# Cuánto se abre el sonido en cada compás: de noche cerrado, de día abierto.
BRILLO = [560, 3600, 3000, 3600, 3000, 3800, 4600, 1500, 760, 560]

colchon, marimba, bajo, golpes, aire = (np.zeros((2, N)) for _ in range(5))

largo = COMPAS + SR // 2
t = np.arange(largo) / SR
sube = np.clip(np.arange(largo) / (0.18 * SR), 0, 1) ** 1.2
sobre = sube * np.clip((largo - np.arange(largo)) / (0.5 * SR), 0, 1) ** 1.2
for c, (_, notas) in enumerate(ACORDES):
    x = np.clip(np.arange(largo) / COMPAS, 0, 1)
    corte = BRILLO[c] * (BRILLO[c + 1] / BRILLO[c]) ** (x if c in (0, 6, 7) else x**4)
    for nota in notas:
        for desafine, lado in ((-0.045, -0.7), (0.0, 0.0), (0.05, 0.7)):
            f = hz(nota) * 2 ** (desafine / 12)
            y = np.zeros(largo)
            for h in range(1, 13):
                if f * h > 9000:
                    break
                y += np.sin(TAU * f * h * t + azar.uniform(0, TAU)) / h / (1 + (f * h / corte) ** 2.4)
            poner(colchon, y * sobre, c * COMPAS, 0.05, lado)


def tecla(f, fuerza=1.0):
    """Marimba: golpe de madera y dos parciales que se apagan rápido."""
    t = t_(1.3)
    y = np.sin(TAU * f * t) * np.exp(-t * 5.2) + 0.32 * fuerza * np.sin(TAU * f * 3.93 * t) * np.exp(-t * 22) + 0.1 * fuerza * np.sin(TAU * f * 9.2 * t) * np.exp(-t * 60)
    return y * np.clip(t / 0.002, 0, 1)


def campana(f):
    t = t_(2.2)
    return (np.sin(TAU * f * t + 1.1 * np.sin(TAU * f * 2.76 * t) * np.exp(-t * 7)) * np.exp(-t * 2.6)) * np.clip(t / 0.003, 0, 1)


# Arpegio en semicorcheas con huecos, siempre sobre notas del acorde.
DIBUJO = [0, None, 2, 3, None, 1, None, 4, 2, None, 3, None, 1, 4, None, 2]
for c in range(1, 7):
    voces = sorted(hz(n) * (2 if hz(n) < 300 else 1) for n in ACORDES[c][1])
    for k, v in enumerate(DIBUJO):
        if v is None or (c == 6 and k % 4 == 3):
            continue
        poner(marimba, tecla(voces[v] * (2 if k in (7, 13) else 1), 0.8), c * COMPAS + k * PULSO // 4 + (k % 2) * 420, 0.2 if k % 4 else 0.27, 0.5 * np.sin(k * 1.9))

# El amanecer: cinco campanas que suben con el sol, y la misma frase al revés cuando se pone.
for i, n in enumerate(["D5", "F#5", "A5", "C#6", "E6"]):
    poner(marimba, campana(hz(n)), 9 * CUADRO + i * PULSO * 0.34, 0.13, -0.6 + 0.3 * i)
for i, n in enumerate(["E6", "B5", "A5", "F#5", "D5"]):
    poner(marimba, campana(hz(n)), 7 * COMPAS + 15 * CUADRO + i * PULSO * 0.42, 0.11, 0.6 - 0.3 * i)
for i, n in enumerate(["A4", "D5", "E5"]):  # La firma del cierre.
    poner(marimba, tecla(hz(n)), 7 * COMPAS + 34 * CUADRO + i * PULSO // 2, 0.24, 0.0)

# ---------- Ritmo: entra cuando el sol llena la pantalla ----------
t = t_(0.42)
bombo = np.sin(TAU * (46 * t + 82 * (1 - np.exp(-t * 34)) / 34)) * np.exp(-t * 8.5) * np.clip(t / 0.001, 0, 1) + 0.12 * azar.standard_normal(len(t)) * np.exp(-t * 700)
t = t_(0.22)
palma = banda(azar.standard_normal(len(t)), 900, 4200) * sum(np.exp(-np.maximum(t - d, 0) * k) * (t >= d) for d, k in ((0, 260), (0.011, 260), (0.022, 26))) * 0.6
t = t_(0.07)
plato = banda(azar.standard_normal(len(t)), 7500, 16000) * np.exp(-t * 75)
for c in range(1, 6):
    for p in range(4):
        en = c * COMPAS + p * PULSO
        poner(golpes, bombo, en, 0.56)
        if p % 2:
            poner(golpes, palma, en, 0.42, 0.1)
        poner(golpes, plato, en + PULSO // 2, 0.3, 0.35)
        for k in (1, 3):
            poner(golpes, plato, en + k * PULSO // 4 + 420, 0.11, -0.4)
poner(golpes, bombo, 6 * COMPAS, 0.62)
for p in range(4):  # En los proyectos solo respira el plato.
    poner(golpes, plato, 6 * COMPAS + p * PULSO + PULSO // 2, 0.2, 0.35)

FRASE = [(0, 1.4, 1), (1.5, 0.9, 1), (2.75, 0.6, 1), (3.25, 0.7, 1.5)]
for c in range(1, 7):
    raiz = hz(ACORDES[c][0] + ("2" if ACORDES[c][0] in "D" else "1"))
    for en, dura, quinta in FRASE if c < 6 else [(0, 3.6, 1)]:
        t = t_(dura * PULSO / SR)
        y = np.tanh(1.6 * (np.sin(TAU * raiz * quinta * t) + 0.35 * np.sin(TAU * 2 * raiz * quinta * t))) * np.clip(t / 0.006, 0, 1) * np.clip((t[-1] - t) / 0.05, 0, 1) * np.exp(-t * 0.9)
        poner(bajo, y, c * COMPAS + en * PULSO, 0.23)

# ---------- Lo que se ve, se oye ----------
def pasa(cuadro, antes, f0, f1, nivel, lado=0.0):
    """Un barrido cuyo pico cae justo en `cuadro`."""
    poner(aire, barrido(antes / 0.8, f0, f1), cuadro * CUADRO - antes * SR, nivel, lado)


pasa(20, 0.55, 260, 1500, 0.12)
pasa(64, 0.7, 300, 5200, 0.3)
pasa(128, 0.42, 500, 3600, 0.2, -0.4)
pasa(189, 0.28, 700, 5200, 0.26)
pasa(222, 0.2, 900, 4200, 0.12)
pasa(256, 0.42, 600, 3200, 0.2, 0.3)
pasa(320, 0.45, 400, 4600, 0.22)
pasa(384, 0.5, 300, 5600, 0.26)
pasa(450, 0.55, 3800, 380, 0.2)

t = t_(0.05)
clic = banda(azar.standard_normal(len(t)), 1800, 7000) * np.exp(-t * 260)
poner(aire, clic, (64 + 32) * CUADRO, 0.8)
poner(aire, clic, (64 + 35) * CUADRO, 0.45)
for i in range(14):
    poner(aire, clic * azar.uniform(0.7, 1), (128 - 3 + 22 * (i + 1) / 14) * CUADRO, 0.26, azar.uniform(-0.4, 0.4))


def burbuja(f0, f1, dura=0.13):
    t = t_(dura)
    f = f0 * (f1 / f0) ** (t / dura)
    return np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t * 17) * np.clip(t / 0.003, 0, 1)


for i, p in enumerate((1, 2, 3)):
    poner(aire, burbuja(420 + 90 * i, 900 + 180 * i), 2 * COMPAS + p * PULSO, 0.3, (-0.5, 0.5, 0.3)[i])
t = t_(0.16)
for i, f in enumerate((310, 392, 262, 466, 349)):  # Las piezas a medida se posan.
    poner(aire, np.sin(TAU * f * t) * np.exp(-t * 34) + 0.3 * np.sin(TAU * f * 2.7 * t) * np.exp(-t * 70), (320 + 30 + i * 5.2) * CUADRO, 0.32, -0.6 + 0.3 * i)
for i, n in enumerate(["A5", "B5", "D6", "E6", "F#6"]):  # Las cinco estrellas.
    poner(aire, campana(hz(n)), (384 + 20 + i * 2.4) * CUADRO, 0.09, -0.3 + 0.15 * i)
poner(aire, burbuja(520, 980), (448 + 75) * CUADRO, 0.34)
t = t_(1.8)
grave = np.sin(TAU * np.cumsum(70 * np.exp(-t * 0.5)) / SR) * np.exp(-t * 2.2) * np.clip(t / 0.01, 0, 1)
poner(golpes, grave, 7 * COMPAS + 15 * CUADRO, 0.3)

# ---------- Mezcla ----------
# El bombo aparta un poco al resto: de ahí el vaivén.
i = np.arange(N)
fase = (i % PULSO) / SR
hueco = np.where((i >= COMPAS) & (i < 6 * COMPAS), 1 - 0.5 * np.exp(-fase * 9) * np.clip(fase / 0.004, 0, 1), 1.0)
colchon, marimba, bajo = colchon * hueco, marimba * (0.35 + 0.65 * hueco), bajo * hueco

# La sala: una cola de ruido que se oscurece, aplicada en círculo.
cola = np.arange(N) / SR
sala = np.stack([banda(azar.standard_normal(N), 250, 5200) * np.exp(-cola * 3.1) * np.clip((cola - 0.012) / 0.01, 0, 1) for _ in range(2)])
sala /= np.sqrt((sala**2).sum(1, keepdims=True))
humedo = colchon * 0.35 + marimba * 0.5 + aire * 0.4 + golpes * 0.05
reverb = np.fft.irfft(np.fft.rfft(humedo) * np.fft.rfft(sala), N)
mezcla = colchon * 0.85 + marimba + bajo + golpes + aire * 0.85 + reverb * 0.62

f = np.fft.rfftfreq(N, 1 / SR) + 1e-6
# Fuera lo que no se oye por abajo, y más aire arriba: esto suena sobre todo en celulares.
aire_eq = 1 + 1.05 * (f / 2300) ** 2 / (1 + (f / 2300) ** 2) / (1 + (f / 11000) ** 4)
mezcla = np.fft.irfft(np.fft.rfft(mezcla) * aire_eq / (1 + (30 / f) ** 4), N)
# Sonoridad aproximada (curva K) para dejarlo en -15 LUFS, con techo blando a -1 dB.
k = np.abs(np.fft.rfft(mezcla)) ** 2 * (1 + 0.585 * (f / 1500) ** 2 / (1 + (f / 1500) ** 2)) ** 2 / (1 + (38 / f) ** 4)
lufs = -0.691 + 10 * np.log10(k.sum() * 2 / N**2)
mezcla *= 10 ** ((-14.6 - lufs) / 20)
mezcla = np.tanh(mezcla * 0.9) / 0.9
mezcla *= min(1, 0.89 / np.abs(mezcla).max())

with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(mezcla.T, -1, 1) * 32767).astype("<i2").tobytes())
print(f"música: {N / SR:.1f} s")
