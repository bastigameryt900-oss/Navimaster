"""El segundo de sonido de la portada: un acorde al aparecer y el anillo que la tapa. python entrada.py salida.wav"""

import sys
import wave

import numpy as np

from instrumentos import SR, TAU, azar, banda, barrido, campana, hz, t_, tecla

CUADRO = SR // 30
FIN = 30  # El cuadro en que parte el video.
pista = np.zeros((2, 3 * SR))


def poner(sonido, cuadro, nivel, lado=0.0):
    i = int(cuadro * CUADRO)
    sonido = sonido[: pista.shape[1] - i] * nivel * 1.414
    pista[0, i : i + len(sonido)] += sonido * np.cos((lado + 1) * np.pi / 4)
    pista[1, i : i + len(sonido)] += sonido * np.sin((lado + 1) * np.pi / 4)


t = t_(0.5)
sordo = np.sin(TAU * np.cumsum(92 * np.exp(-t * 9) + 40) / SR) * np.exp(-t * 7)
poner(sordo, 0, 0.5)
for i, nota in enumerate(["D5", "F#5", "A5", "D6"]):
    poner(campana(hz(nota)), i * 2, 0.16, i * 0.25 - 0.4)
poner(barrido(0.5, 260, 4200), FIN - 14, 0.3)
for i, nota in enumerate(["D4", "E4", "F#4", "A4", "B4", "D5", "E5", "F#5", "A5", "B5"]):
    poner(tecla(hz(nota)), FIN - 11 + i * 1.15, 0.18, 0.6 - i * 0.13)
poner(sordo, FIN, 0.45)
cola = t_(1.2)
sala = banda(azar.standard_normal(len(cola)), 250, 5200) * np.exp(-cola * 3.6)
sala /= np.sqrt((sala**2).sum())
n = pista.shape[1]
pista += 0.35 * np.fft.irfft(np.fft.rfft(pista, 2 * n) * np.fft.rfft(sala, 2 * n), 2 * n)[:, :n]
pista[:, -SR // 2 :] *= np.linspace(1, 0, SR // 2)
pista *= 0.6  # Al nivel de los sonidos del anuncio.
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
    w.writeframes((np.clip(pista.T, -0.89, 0.89) * 32767).astype("<i2").tobytes())
