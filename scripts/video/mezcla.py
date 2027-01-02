"""La mesa de mezcla de los videos con voz: poner cada sonido en su sitio y dejar que la voz mande."""

import json
from pathlib import Path

import numpy as np
import soundfile as sf

from instrumentos import SR, azar, banda

CUADRO = SR // 30  # muestras por cuadro
COLA = 4 * SR


def abrir(carpeta):
    """Lo que dejó voz.py: los tiempos y la voz."""
    guion = json.loads((Path(carpeta) / "tiempos.json").read_text())
    return guion, sf.read(Path(carpeta) / "voz.wav")[0]


def pistas(n, cuantas):
    return (np.zeros((2, n + COLA)) for _ in range(cuantas))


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


def bombeo(n, pulso, desde):
    """El bombo aparta un poco al resto a partir de la muestra `desde`: de ahí el vaivén."""
    fase = (np.arange(n + COLA) % pulso) / SR
    return np.where(np.arange(n + COLA) >= desde, 1 - 0.45 * np.exp(-fase * 9) * np.clip(fase / 0.004, 0, 1), 1.0)


def limitar(x, techo, antes=0.005, suelta=0.07):
    """Baja el volumen un instante antes de cada golpe que se pasa y lo devuelve de a poco: suena más limpio que recortarlo."""
    hace_falta = np.minimum(1, techo / np.maximum(np.abs(x).max(0), 1e-9))
    largo, cae = int(antes * SR), np.exp(-1 / (suelta * SR / 16))
    # En pasos de 16 muestras: el mínimo de cada tramo, mirando `antes` segundos hacia adelante.
    pasos = np.minimum.reduceat(hace_falta, np.arange(0, len(hace_falta), 16))
    mira = largo // 16 + 1
    pronto = np.min([np.append(pasos[k:], np.ones(k)) for k in range(mira + 1)], 0)
    g, gana = 1.0, []
    for v in pronto:
        g = v if v < g else 1 - (1 - g) * cae
        g = min(g, v)
        gana.append(g)
    suave = np.convolve(np.pad(gana, (mira, 0), constant_values=1), np.ones(mira) / mira)[mira : mira + len(gana)]
    return x * np.minimum(np.interp(np.arange(x.shape[1]), np.arange(len(gana)) * 16 + 8, suave), 1)


def mezclar(salida, voz, musica, efectos, fin, n, aire=-20.5, cede=0.62, fuerza=-14.8, apaga=0.35, techo=0.89, limita=None):
    """
    Junta todo y lo guarda. La música se aparta `cede` cuando habla la voz, y entra entera en el remate (la muestra `fin`).
    `aire` es la sonoridad de la música sola, y `fuerza`, la de la mezcla: con sonoridad(), que marca un poco de más.
    `apaga` son los segundos en que se va el sonido al final; si el video se repite solo, casi nada.
    `techo` es el máximo: más bajo si hay golpes fuertes, que al comprimirse se pasan un poco.
    `limita` es otro máximo, previo y más limpio: ver limitar().
    """
    total = n + COLA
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
    musica *= 10 ** ((aire - sonoridad(musica)) / 20)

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
    aparta *= np.clip((fin - 0.05 * SR - np.arange(total)) / (0.2 * SR), 0, 1)
    musica *= 1 - cede * aparta
    efectos *= 0.9 * (1 - 0.38 * aparta)

    voces = np.zeros((2, total))
    voces[:, : len(voz)] = voz * 10 ** ((-15.4 - sonoridad(np.stack([voz, voz]))) / 20)
    mezcla = voces + musica + efectos
    mezcla = np.fft.irfft(np.fft.rfft(mezcla) / (1 + (32 / (np.fft.rfftfreq(total, 1 / SR) + 1e-6)) ** 4), total)[:, :n]
    mezcla[:, -int(apaga * SR) :] *= np.linspace(1, 0, int(apaga * SR)) ** 0.7
    print(f"voz {sonoridad(voces):.1f}  música {sonoridad(musica):.1f}  todo {sonoridad(mezcla):.1f} LUFS, {n / SR:.1f} s")
    mezcla *= 10 ** ((fuerza - sonoridad(mezcla)) / 20)
    if limita:
        mezcla = limitar(mezcla, limita)
    # Techo blando: los golpes no pasan de ahí (0.89 es -1 dB).
    fuera = np.abs(mezcla) > 0.6
    mezcla[fuera] = np.sign(mezcla[fuera]) * (0.6 + (techo - 0.6) * np.tanh((np.abs(mezcla[fuera]) - 0.6) / (techo - 0.6)))
    sf.write(salida, mezcla.T.astype(np.float32), SR, subtype="PCM_16")
