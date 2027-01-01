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


def toque(f, dura=0.42):
    """Piano de baile: un golpe corto con muchos armónicos que se cierran."""
    t = t_(dura)
    y = sum(np.sin(TAU * f * h * (1 + 0.0004 * h * h) * t) / h**1.05 * np.exp(-t * (3.4 + 2.3 * h)) for h in range(1, 10) if f * h < 9000)
    return y * np.clip(t / 0.0025, 0, 1) * np.clip((dura - t) / 0.05, 0, 1)


def nota_baja(f, dura):
    """Bajo: redondo, con un poco de púa al principio."""
    t = t_(dura)
    filtro = np.exp(-t * 11)
    y = np.sin(TAU * f * t) + 0.55 * np.sin(TAU * 2 * f * t) * (0.4 + filtro) + 0.34 * np.sin(TAU * 3 * f * t) * filtro + 0.22 * np.sin(TAU * 4 * f * t) * filtro
    return np.tanh(1.7 * y) * np.clip(t / 0.004, 0, 1) * np.clip((dura - t) / 0.04, 0, 1) * np.exp(-t * 1.4)


def ruido(dura, bajo_, alto_, cae):
    """Un soplo de ruido que se apaga."""
    return banda(azar.standard_normal(int(dura * SR)), bajo_, alto_) * np.exp(-t_(dura) * cae)


def golpe_sordo(f=92, dura=0.5, cae=7):
    """Algo pesado que cae."""
    t = t_(dura)
    return np.sin(TAU * np.cumsum(f * np.exp(-t * 9) + 40) / SR) * np.exp(-t * cae)


def cuero(f, dura=0.9, cae=5.0, palo=0.5):
    """Un parche: el tono baja al soltarse y el palo suena al principio."""
    t = t_(dura)
    y = np.sin(TAU * np.cumsum(f * (1 + 0.55 * np.exp(-t * 26))) / SR) * np.exp(-t * cae)
    y += 0.42 * np.sin(TAU * np.cumsum(1.58 * f * (1 + 0.3 * np.exp(-t * 30))) / SR) * np.exp(-t * cae * 1.9)
    return np.tanh(1.5 * (y + palo * banda(azar.standard_normal(len(t)), 180, 2600) * np.exp(-t * 75))) * np.clip(t / 0.0015, 0, 1)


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


def acorde(notas, cada, nivel, voz_=campana):
    """Notas una detrás de otra, de izquierda a derecha: (onda, cuadros de atraso, nivel, lado)."""
    return [(voz_(hz(v)), i * cada, nivel, -0.4 + 0.8 * i / max(1, len(notas) - 1)) for i, v in enumerate(notas)]


t = t_(0.42)
bombo = np.sin(TAU * (46 * t + 82 * (1 - np.exp(-t * 34)) / 34)) * np.exp(-t * 8.5) * np.clip(t / 0.001, 0, 1) + 0.12 * azar.standard_normal(len(t)) * np.exp(-t * 700)
t = t_(0.22)
palma = banda(azar.standard_normal(len(t)), 900, 4200) * sum(np.exp(-np.maximum(t - d, 0) * k) * (t >= d) for d, k in ((0, 260), (0.011, 260), (0.022, 26))) * 0.6
t = t_(0.07)
plato = banda(azar.standard_normal(len(t)), 7500, 16000) * np.exp(-t * 75)
t = t_(0.05)
clic = banda(azar.standard_normal(len(t)), 1800, 7000) * np.exp(-t * 260)
