"""Los instrumentos de los videos, sintetizados: ni grabaciones ni librerías de nadie."""

import numpy as np

SR = 48000
azar = np.random.default_rng(7)
TAU = 2 * np.pi


def hz(nota):
    """'F#4' a hercios."""
    semis = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}[nota[0]] + nota.count("#")
    return 440 * 2 ** ((semis + 12 * (int(nota[-1]) + 1) - 69) / 12)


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


def tecla(f, fuerza=1.0):
    """Marimba: golpe de madera y dos parciales que se apagan rápido."""
    t = t_(1.3)
    y = np.sin(TAU * f * t) * np.exp(-t * 5.2) + 0.32 * fuerza * np.sin(TAU * f * 3.93 * t) * np.exp(-t * 22) + 0.1 * fuerza * np.sin(TAU * f * 9.2 * t) * np.exp(-t * 60)
    return y * np.clip(t / 0.002, 0, 1)


def campana(f):
    t = t_(2.2)
    return (np.sin(TAU * f * t + 1.1 * np.sin(TAU * f * 2.76 * t) * np.exp(-t * 7)) * np.exp(-t * 2.6)) * np.clip(t / 0.003, 0, 1)


def burbuja(f0, f1, dura=0.13):
    t = t_(dura)
    f = f0 * (f1 / f0) ** (t / dura)
    return np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t * 17) * np.clip(t / 0.003, 0, 1)


t = t_(0.42)
bombo = np.sin(TAU * (46 * t + 82 * (1 - np.exp(-t * 34)) / 34)) * np.exp(-t * 8.5) * np.clip(t / 0.001, 0, 1) + 0.12 * azar.standard_normal(len(t)) * np.exp(-t * 700)
t = t_(0.22)
palma = banda(azar.standard_normal(len(t)), 900, 4200) * sum(np.exp(-np.maximum(t - d, 0) * k) * (t >= d) for d, k in ((0, 260), (0.011, 260), (0.022, 26))) * 0.6
t = t_(0.07)
plato = banda(azar.standard_normal(len(t)), 7500, 16000) * np.exp(-t * 75)
t = t_(0.05)
clic = banda(azar.standard_normal(len(t)), 1800, 7000) * np.exp(-t * 260)
