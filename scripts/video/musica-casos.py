"""La música y los sonidos de «En caso de…».

    python musica-casos.py taller/web salida.wav [pistas]     lee voz.wav, tiempos.json y golpes.json

Con una carpeta al final, deja ahí además cada pista por separado, para revisarlas.

Ska a 150 pulsos por minuto (12 cuadros justos). Mientras suena la alarma, el bajo camina en puntillas; un pulso de silencio, se
rompe el vidrio y entra la banda completa. Cada servicio tiene su tono, su vuelta de acordes, su frase de vientos y su propio solista.
Los vientos contestan en los huecos que deja la voz. Lo que se ve moverse suena en su cuadro: golpes.json sale de casos.html.
"""

import json
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np

from instrumentos import SR, TAU, azar, banda, barrido, bombo, burbuja, campana, clic, cuerda, cuero, golpe_sordo, nota_baja, palma, ruido, t_, tecla, toque
from mezcla import CUADRO, abrir, mezclar, pistas, poner

AQUI = Path(sys.argv[1])
CASO = AQUI.name
guion, voz = abrir(AQUI)
suenan = json.loads((AQUI / "golpes.json").read_text())
FIN = guion["cuadros"]
N = FIN * CUADRO
ESCENAS = {e["escena"]: e for e in guion["escenas"]}
D, P, Q = suenan["golpe"], suenan["precio"], suenan["cierre"]
REMATE = FIN - 96  # Dicha la última palabra, quedan ocho pulsos para la banda.
acomp, canto, vientos, bajo, golpes, efectos = pistas(N, 6)
PULSO, CORCHEA, PAR = 12, 6, 24  # En cuadros. Cada acorde dura un par de pulsos.


def nota(m):
    """De número de tecla a hercios (69 es el la de 440)."""
    return 440 * 2 ** ((m - 69) / 12)


# ---------- Los instrumentos de esta música ----------
VIENTOS = {  # Cuánto se apagan los armónicos y dónde resuena cada uno: (hercios, cuánto, ancho en octavas).
    "trompeta": (0.95, ((1500, 1.5, 0.75), (2900, 0.9, 0.5))),
    "saxo": (1.1, ((620, 1.3, 0.5), (1450, 1.2, 0.4), (2500, 0.5, 0.4))),
    "trombon": (1.15, ((520, 1.3, 0.7), (1300, 0.7, 0.6))),
}


@lru_cache(maxsize=None)
def viento(m, dura, cual="trompeta"):
    """Un metal: al soplar más fuerte se abre, así que los armónicos altos llegan después y se van antes."""
    f, t = nota(m), t_(dura)
    fuerza = np.clip(t / 0.03, 0, 1) ** 0.7 * (0.74 + 0.26 * np.exp(-t * 10)) * np.clip((dura - t) / 0.045, 0, 1)
    fase = TAU * np.cumsum(f * (1 - 0.03 * np.exp(-t * 60) + 0.0045 * np.sin(TAU * 5.5 * t) * np.clip((t - 0.17) / 0.2, 0, 1))) / SR
    cae, resuena = VIENTOS[cual]
    y = np.zeros(len(t))
    for h in range(1, 24):
        if f * h > 11000:
            break
        cuanto = h**-cae * (1 + sum(g * np.exp(-((np.log2(f * h / c) / a) ** 2)) for c, g, a in resuena))
        y += cuanto * fuerza ** (1 + 0.16 * (h - 1)) * np.sin(h * fase + 0.7 * h * h)
    y /= np.abs(y).max()
    if cual == "saxo":  # La caña raspa un poco.
        y *= 1 + 0.16 * np.sin(fase * 0.5)
    soplo = banda(azar.standard_normal(len(t)), 900, 6500) * np.exp(-t * 55)
    return np.tanh(1.5 * y) + 0.16 * soplo / np.abs(soplo).max()


@lru_cache(maxsize=None)
def guitarra(m, dura, brillo=0.5):
    """La cuerda pulsada, afinada: la original da vueltas de muestras enteras, y en los agudos eso la corre."""
    f = nota(m)
    y = cuerda(f, dura, brillo)
    suena = SR / (int(SR / f) + 0.5 * (1 - brillo))
    k = np.arange(len(y))
    return np.interp(k * f / suena, k, y)


@lru_cache(maxsize=None)
def organo(m, dura, brillo=1.0):
    f, t = nota(m), t_(dura)
    fase = TAU * np.cumsum(f * (1 + 0.003 * np.sin(TAU * 6.3 * t))) / SR
    y = sum(a * np.sin(h * fase) for h, a in ((0.5, 0.42), (1, 1), (1.5, 0.3), (2, 0.55 * brillo), (3, 0.3 * brillo), (4, 0.2 * brillo), (6, 0.08 * brillo)) if f * h < 9000)
    return y * np.clip(t / 0.004, 0, 1) * np.clip((dura - t) / 0.03, 0, 1) * 0.5


@lru_cache(maxsize=None)
def electrico(m, dura):
    """El bajo: la cuerda y su pulso, para que también se oiga en el parlante de un teléfono."""
    t = t_(dura)
    y = 0.8 * nota_baja(nota(m), dura) + 0.5 * guitarra(m + 12, dura, 0.5)[: len(t)] + 0.34 * guitarra(m, dura, 0.4)[: len(t)]
    return (y + 0.2 * banda(azar.standard_normal(len(t)), 500, 2600) * np.exp(-t * 110)) * np.clip((dura - t) / 0.03, 0, 1)


def vibrafono(m, dura=1.1):
    f, t = nota(m), t_(dura)
    y = np.sin(TAU * f * t) * np.exp(-t * 2.6) + 0.3 * np.sin(TAU * 4 * f * t) * np.exp(-t * 9) + 0.07 * np.sin(TAU * 10 * f * t) * np.exp(-t * 34)
    return y * (1 + 0.22 * np.sin(TAU * 5.4 * t)) * np.clip(t / 0.002, 0, 1) * np.clip((dura - t) / 0.1, 0, 1)


def juego(m, dura=0.17):
    """El sonido de las consolas antiguas."""
    f, t = nota(m), t_(dura)
    return sum(np.sin(TAU * f * h * t) / h for h in (1, 3, 5, 7) if f * h < 9000) * np.exp(-t * 6) * np.clip(t / 0.002, 0, 1) * np.clip((dura - t) / 0.02, 0, 1)


def surf(m, dura=0.5):
    """Guitarra de espías: la cuerda con trémolo."""
    y = guitarra(m, dura, 0.72)
    return y * (0.7 + 0.3 * np.sin(TAU * 9 * np.arange(len(y)) / SR + 1.5))


def silbido(m, dura=0.26):
    f, t = nota(m), t_(dura)
    fase = TAU * np.cumsum(f * (1 - 0.045 * np.exp(-t * 34) + 0.007 * np.sin(TAU * 5.8 * t) * np.clip(t / 0.15, 0, 1))) / SR
    aire = banda(azar.standard_normal(len(t)), f * 0.8, f * 1.3)
    return (np.sin(fase) + 0.05 * np.sin(2 * fase) + 0.09 * aire / np.abs(aire).max()) * np.clip(t / 0.025, 0, 1) * np.clip((dura - t) / 0.06, 0, 1)


def parciales(dura, cuales, cae):
    """Algo de metal: unos pocos tonos que no calzan entre sí y se apagan."""
    t = t_(dura)
    return sum(a * np.sin(TAU * f * t + i) for i, (f, a) in enumerate(cuales)) * np.exp(-t * cae) * np.clip(t / 0.001, 0, 1)


t = t_(0.24)
caja = banda(azar.standard_normal(len(t)), 220, 9500) * np.exp(-t * 20) * 0.62 + (np.sin(TAU * 188 * t) + 0.6 * np.sin(TAU * 332 * t)) * np.exp(-t * 32) * 0.6 + banda(azar.standard_normal(len(t)), 2200, 9000) * np.exp(-t * 130) * 0.5
t = t_(0.07)
aro = (np.sin(TAU * 1720 * t) + 0.7 * np.sin(TAU * 2390 * t)) * np.exp(-t * 85)
cerrado = ruido(0.05, 7000, 16000, 85)
abierto = ruido(0.13, 6200, 15000, 24) * np.clip((0.13 - t_(0.13)) / 0.03, 0, 1)
platillo = ruido(2.0, 3600, 13000, 2.7) + 0.5 * ruido(2.0, 5200, 15000, 7)
raspa = ruido(0.045, 900, 5200, 70)  # La guitarra con las cuerdas tapadas.
maraca = ruido(0.06, 5200, 13000, 62) * np.clip(t_(0.06) / 0.006, 0, 1)
t = t_(0.16)
chasquido = banda(azar.standard_normal(len(t)), 1300, 5200) * (np.exp(-t * 90) + 0.25 * np.exp(-t * 24)) * np.clip(t / 0.001, 0, 1)
timbal, timbal2, timbal3 = cuero(176, 0.4, 9), cuero(132, 0.5, 8), cuero(98, 0.6, 7)
cencerro = np.tanh(2.2 * parciales(0.16, ((562, 1), (845, 0.8), (1690, 0.25)), 24))
yunque = parciales(0.5, ((1180, 1), (2390, 0.7), (3710, 0.5), (5230, 0.3)), 15)
triangulo = parciales(0.9, ((4180, 1), (6120, 0.6), (8450, 0.4)), 6)

# ---------- Cada servicio, su canción ----------
M, m_, D7, M6 = (0, 4, 7), (0, 3, 7), (0, 4, 7, 10), (0, 4, 7, 9)
# `tono`: la tónica, de modo que los vientos canten entre la y si bemol, donde brillan sin chillar.
# `vuelta`: cuatro acordes, la raíz en semitonos desde el tono y qué notas lleva. `frase`: (corchea, semitonos desde el tono, corcheas que dura).
CANCION = {
    "web": dict(tono=58, vuelta=((0, M6), (9, m_), (2, m_), (7, D7)), canta=lambda m: 0.2 * vibrafono(m), agrega="cencerro",
                frase=((0, 12, 0.8), (1, 16, 0.8), (2, 19, 1.5), (4, 21, 0.8), (5, 19, 0.8), (6, 16, 1.5), (8, 14, 0.8), (9, 17, 0.8), (10, 21, 1.5), (12, 19, 0.8), (13, 23, 0.8), (14, 24, 1.8))),
    "apps": dict(tono=67, vuelta=((0, M6), (5, M), (7, D7), (5, M6)), canta=lambda m: 0.3 * tecla(nota(m)), agrega="triangulo",
                 frase=((0, 12, 0.6), (1, 12, 0.8), (3, 11, 0.8), (4, 9, 1.5), (6, 12, 1.5), (8, 11, 0.6), (9, 11, 0.8), (11, 9, 0.8), (12, 7, 1.2), (14, 9, 0.8), (15, 11, 0.8))),
    "bots": dict(tono=69, vuelta=((0, m_), (10, M), (8, M), (7, D7)), canta=lambda m: 0.17 * juego(m + 12) + 0.3 * surf(m - 12, 0.17), agrega="chasquido",
                 frase=((0, 12, 0.8), (1, 10, 0.8), (2, 7, 1.6), (4, 14, 0.8), (5, 12, 0.8), (6, 10, 1.6), (8, 12, 0.8), (9, 10, 0.8), (10, 8, 1.6), (12, 11, 0.8), (13, 8, 0.8), (14, 7, 1.8))),
    "reels": dict(tono=65, vuelta=((0, M), (5, M6), (0, M6), (7, D7)), canta=lambda m: 0.26 * toque(nota(m), 0.24), agrega="palmas",
                  frase=((0, 12, 0.5), (1, 12, 0.5), (2, 12, 0.5), (3, 14, 1.4), (5, 14, 0.6), (6, 12, 1.4), (8, 12, 0.5), (9, 12, 0.5), (10, 12, 0.5), (11, 11, 1.4), (13, 7, 0.6), (14, 9, 0.6), (15, 11, 0.8))),
    "video": dict(tono=63, vuelta=((0, M), (9, m_), (5, M6), (7, D7)), canta=lambda m: 0.13 * organo(m, 0.2, 1.3), agrega="desfile",
                  frase=((0, 7, 2.6), (3, 9, 0.8), (4, 12, 1.6), (6, 16, 1.6), (8, 14, 2.6), (11, 12, 0.8), (12, 11, 0.8), (13, 12, 0.8), (14, 14, 1.8))),
    "medida": dict(tono=56, vuelta=((0, M6), (4, D7), (9, m_), (7, D7)), canta=lambda m: 0.1 * silbido(m + 12), agrega="yunque",
                   frase=((0, 19, 0.8), (1, 16, 0.8), (2, 12, 0.8), (3, 16, 0.8), (4, 20, 1.5), (6, 23, 1.5), (8, 24, 1.5), (10, 21, 1.5), (12, 19, 0.8), (13, 17, 0.8), (14, 14, 0.8), (15, 17, 0.8))),
}[CASO]
TONO, VUELTA, FRASE, CANTA, AGREGA = (CANCION[k] for k in ("tono", "vuelta", "frase", "canta", "agrega"))
MENOR = 3 in VUELTA[0][1]


def voces(acorde_, centro=65):
    """Las notas del acorde, todas cerca del centro del teclado: al cambiar, cada una se mueve apenas."""
    raiz, cuales = acorde_
    return sorted({(TONO + raiz + c - centro + 6) % 12 + centro - 6 for c in cuales})


def grave(acorde_):
    return (TONO + acorde_[0] - 31) % 12 + 31  # Entre sol y fa sostenido: lo más abajo que da un teléfono.


def debajo(m, acorde_, veces=1):
    """La siguiente nota del acorde por debajo de m: la segunda voz de los vientos."""
    clases = {(TONO + acorde_[0] + c) % 12 for c in acorde_[1]}
    for _ in range(veces):
        m -= 3
        while m % 12 not in clases:
            m -= 1
    return m


def tutti(n, m, corcheas, acorde_, nivel=0.2):
    """La sección de vientos: dos trompetas, saxo y trombón, cada cual con su pizca de atraso."""
    d = round(corcheas * 0.2 * 0.92, 3)
    for mm, cual, cuanto, lado, tarde in ((m, "trompeta", 1, -0.35, 0), (m + 0.06, "trompeta", 0.62, 0.45, 0.009), (debajo(m, acorde_), "saxo", 0.72, 0.3, 0.006), (debajo(m, acorde_, 2), "trombon", 0.7, -0.15, 0.012)):
        poner(vientos, viento(mm, d, cual), n * CUADRO + tarde * SR, nivel * cuanto, lado)


# Dónde calla la voz: ahí contestan los vientos.
habla = np.add.reduceat(np.abs(voz), np.arange(0, len(voz), CUADRO)) / CUADRO
habla = np.pad(habla, (0, max(0, FIN + 40 - len(habla))))


def calla(n, cuanto=8):
    return habla[max(0, int(n) - 1) : int(n) + cuanto].max() < 0.02


# ---------- La banda ----------
def par(n, c, sigue, arma, k=0):
    """Un par de pulsos sobre el acorde `c` desde el cuadro `n`. `arma` dice quiénes tocan y `k` es su número, para variar."""
    acorde_, v, g = VUELTA[c], voces(VUELTA[c]), grave(VUELTA[c])
    for s in range(4):
        aqui = (n + s * CORCHEA) * CUADRO
        # La marca del ska: los acordes van en el contratiempo, cortos.
        if s % 2 and "contra" in arma:
            for i, m in enumerate(v[::-1]):
                poner(acomp, guitarra(m + 12, 0.1, 0.66) * np.clip((0.1 - np.arange(int(0.1 * SR)) / SR) / 0.05, 0, 1), aqui + i * 0.0035 * SR, 0.34, -0.55)
            poner(acomp, raspa, aqui, 0.16, -0.5)
            for i, m in enumerate(v):
                poner(acomp, organo(m + (12 if m < 64 else 0), 0.1), aqui, 0.115, 0.5)
                if AGREGA in ("palmas", "triangulo"):
                    poner(acomp, toque(nota(m + 12), 0.12), aqui, 0.05, 0.25)
        if s % 2 and "tapada" in arma:
            poner(acomp, raspa, aqui, 0.24, -0.5)
        if "bajo" in arma:
            tercera, quinta = acorde_[1][1], acorde_[1][2]
            raiz2 = grave(VUELTA[sigue])
            llega_ = raiz2 - 1 if raiz2 > g else raiz2 + (1 if raiz2 != g else 2)
            camina = (g, g + tercera, g + quinta, llega_) if k % 2 == 0 else (g, g + quinta, g + tercera + (12 if g < 37 else 0), llega_)
            poner(bajo, electrico(camina[s], 0.19), aqui, 0.5 if s == 0 else 0.42)
        if "bateria" in arma:
            poner(golpes, abierto if s % 2 else cerrado, aqui, 0.24 if s % 2 else 0.2, -0.3)
            if s == 0:
                poner(golpes, bombo, aqui, 0.86)
            if s == 2:
                poner(golpes, caja, aqui, 0.62, 0.05)
                poner(golpes, bombo, aqui, 0.3)
            if s == 3 and k % 2:
                poner(golpes, bombo, aqui, 0.5)
        if "suave" in arma:
            poner(golpes, cerrado, aqui, 0.2 if s % 2 else 0.1, -0.3)
            if s == 0:
                poner(golpes, bombo, aqui, 0.6)
            if s == 2:
                poner(golpes, aro, aqui, 0.34, 0.15)
        if "agrega" in arma:
            if AGREGA == "cencerro" and s % 2 == 0:
                poner(golpes, cencerro, aqui, 0.13, 0.5)
            if AGREGA == "triangulo":
                poner(golpes, triangulo if s == 3 else maraca, aqui, 0.045 if s == 3 else 0.26, 0.5)
            if AGREGA == "chasquido" and s == 2:
                poner(golpes, chasquido, aqui, 0.6, 0.35)
            if AGREGA == "palmas" and s in (2, 3):
                poner(golpes, palma, aqui, 0.5 if s == 2 else 0.24, 0.3)
            if AGREGA == "desfile":  # Redoble de banda de colegio.
                for q, f in ((0, 0.16), (0.5, 0.07)) if s != 2 else ((0, 0.2), (1 / 3, 0.09), (2 / 3, 0.11)):
                    poner(golpes, caja, aqui + q * CORCHEA * CUADRO, f, 0.3)
            if AGREGA == "yunque" and (s == 2 or (s == 3 and k % 2)):
                poner(golpes, yunque, aqui, 0.1 if s == 2 else 0.06, 0.5)


def toca_frase(n, c, modo):
    """La parte de la frase que va sobre el acorde `c`. En modo «todos», con los vientos; en «contesta», los vientos solo si calla la voz y si no, el solista."""
    for s, grado, dura in FRASE:
        if not c * 4 <= s < c * 4 + 4:
            continue
        aqui, m = n + (s - c * 4) * CORCHEA, TONO + grado
        if modo == "todos":
            tutti(aqui, m, dura, VUELTA[c], 0.2)
            poner(canto, CANTA(m), aqui * CUADRO, 0.7, 0.2)
        elif calla(aqui, 5):
            tutti(aqui, m, min(dura, 1), VUELTA[c], 0.17)
        else:
            poner(canto, CANTA(m), aqui * CUADRO, 1, 0.25 * np.sin(s * 1.3))


def redoble(n0, pulsos, nivel=0.5):
    """Cada vez más seguido y más fuerte, hasta el cuadro n0 + pulsos."""
    n, fin = n0, n0 + pulsos * PULSO
    while n < fin - 0.1:
        q = (n - n0) / (fin - n0)
        poner(golpes, caja, n * CUADRO, nivel * (0.25 + 0.75 * q) * (1 if calla(n, 2) else 0.5), 0.05)  # Si todavía habla la voz, más bajito.
        if q > 0.5:
            poner(golpes, (timbal, timbal2, timbal3)[int(n / 3) % 3], n * CUADRO, nivel * 0.5 * q, 0.3 - 0.6 * (int(n / 3) % 2))
        n += 6 if q < 0.34 else 3


def acordes_de(pares):
    """Vueltas completas, y lo que sobre se acomoda antes del último acorde."""
    return [i % 4 for i in range(pares // 4 * 4)] + list(range(4 - pares % 4, 4)) * (pares % 4 > 0)


# ---------- La alarma: el bajo en puntillas, el redoble y un pulso de silencio antes del golpe ----------
SUBE = 3 if D > 100 else 2  # Pulsos de redoble.
for b in range(D // PULSO - 1 - SUBE):
    n = b * PULSO
    poner(bajo, electrico((TONO - 31) % 12 + 31 + 5 - b % 6 if b % 6 else (TONO - 31) % 12 + 36, 0.2), n * CUADRO, 0.46)
    poner(golpes, aro if b % 2 else bombo, n * CUADRO, 0.34 if b % 2 else 0.5, 0.15)
    poner(golpes, maraca, (n + CORCHEA) * CUADRO, 0.32, -0.35)
    poner(acomp, raspa, (n + CORCHEA) * CUADRO, 0.22, -0.5)
    if AGREGA == "chasquido" and b % 2:
        poner(golpes, chasquido, n * CUADRO, 0.5, -0.2)
n0 = D - (1 + SUBE) * PULSO
redoble(n0, SUBE, 0.42)
quinto = VUELTA[3]
for i, m in enumerate(voces(quinto)):
    y = organo(m + 12, SUBE * 0.4, 1.2)
    poner(acomp, y * np.linspace(0.2, 1, len(y)) ** 1.6 * (0.6 + 0.4 * np.sin(TAU * 10 * np.arange(len(y)) / SR) ** 2), n0 * CUADRO, 0.13, -0.4 + 0.25 * i)
for b in range(SUBE * 2):
    poner(bajo, electrico(grave(quinto) + b, 0.17), (n0 + b * CORCHEA) * CUADRO, 0.44)
poner(golpes, bombo, (D - PULSO) * CUADRO, 0.8)
poner(golpes, caja, (D - PULSO) * CUADRO, 0.5)

# ---------- Se rompe el vidrio y entra la banda ----------
TODOS = ("contra", "bajo", "bateria", "agrega")
poner(golpes, platillo, D * CUADRO, 0.34, -0.25)
lista = acordes_de((P - D) // PAR)
for k, c in enumerate(lista):
    n = D + k * PAR
    ultimo = k == len(lista) - 1
    par(n, c, lista[(k + 1) % len(lista)], TODOS if not ultimo else ("contra", "bajo", "suave"), k)
    toca_frase(n, c, "todos" if k == 0 else "contesta")
    if k and k % 4 == 0:
        poner(golpes, platillo, n * CUADRO, 0.14, 0.3)
redoble(P - PULSO, 1, 0.4)

# ---------- El precio: paran todos y queda el bajo; cuando aparece el número, contestan los vientos ----------
lista = acordes_de((Q - P) // PAR)
poner(golpes, platillo, P * CUADRO, 0.2, -0.2)
for i, m in enumerate(voces(VUELTA[lista[0]])):
    poner(acomp, organo(m, 0.3), P * CUADRO, 0.13, -0.3 + 0.3 * i)
for k, c in enumerate(lista):
    par(P + k * PAR, c, lista[(k + 1) % len(lista)], ("bajo", "suave", "tapada", "agrega") if k < len(lista) - 1 else ("contra", "bajo", "suave"), k)
for g in suenan["golpes"]:
    if g["tipo"] in ("caja", "papel") and P < g["n"] < Q:
        n = P + np.ceil((g["n"] - P - 1.5) / CORCHEA) * CORCHEA
        c = lista[min(len(lista) - 1, int((n - P) // PAR))]
        alta = max(m for m in (TONO + VUELTA[c][0] + x + o for x in VUELTA[c][1] for o in (0, 12, 24)) if m <= 79)
        tutti(n, debajo(alta, VUELTA[c]), 0.7, VUELTA[c], 0.13)
        tutti(n + CORCHEA, alta, 1.8, VUELTA[c], 0.16)
redoble(Q - PULSO, 1, 0.42)

# ---------- El cierre: la frase entera, y el último golpe ----------
poner(golpes, platillo, Q * CUADRO, 0.24, 0.2)
antes = (REMATE - Q) // PAR
for k in range(antes):
    c = (k + 4 - antes) % 4
    par(Q + k * PAR, c, (c + 1) % 4, ("contra", "bajo", "suave", "agrega"), k)
    toca_frase(Q + k * PAR, c, "contesta")
poner(golpes, platillo, REMATE * CUADRO, 0.3, -0.25)
for c in range(4):
    n = REMATE + c * PAR
    if c < 3:
        par(n, c, c + 1, TODOS, c)
        toca_frase(n, c, "todos")
    else:  # Corte: dos golpes y el final.
        for s, acorde_, grado in ((0, VUELTA[3], 1), (1, VUELTA[3], 2), (2, VUELTA[0], 0)):
            aqui, v = n + s * CORCHEA, voces(acorde_)
            alta = TONO + (24 if TONO < 62 else 12)  # Arriba, pero sin chillar.
            alta = alta if s == 2 else debajo(alta + 2 + grado * 2, acorde_)
            tutti(aqui, alta, 0.6 if s < 2 else 2.4, acorde_, 0.2 if s < 2 else 0.24)
            for i, m in enumerate(v):
                poner(acomp, guitarra(m + 12, 0.12 if s < 2 else 0.5, 0.6), aqui * CUADRO + i * 0.004 * SR, 0.34, -0.5)
                poner(acomp, organo(m + 12, 0.1 if s < 2 else 0.34), aqui * CUADRO, 0.13, 0.5)
            poner(bajo, electrico(grave(acorde_), 0.18 if s < 2 else 0.45), aqui * CUADRO, 0.5)
            poner(golpes, bombo, aqui * CUADRO, 0.9)
            poner(golpes, caja, aqui * CUADRO, 0.6 if s < 2 else 0.7)
            poner(golpes, platillo, aqui * CUADRO, 0.1 if s < 2 else 0.34, 0.2)

# ---------- Lo que se ve, se oye ----------
ESCALA = (0, 3, 5, 7, 10) if MENOR else (0, 2, 4, 7, 9)


def alegre(i, base=72):
    """La nota i de una escala que siempre calza con la canción."""
    return (TONO - base) % 12 + base + 12 * (i // 5) + ESCALA[i % 5]


def brillo(m, cae=2.5):
    return campana(nota(m)) * np.exp(-t_(2.2) * cae)


def envuelto(y, sube=0.01, baja=0.05):
    t = np.arange(len(y)) / SR
    return y * np.clip(t / sube, 0, 1) * np.clip((len(y) / SR - t) / baja, 0, 1)


def deslizado(f0, f1, dura, tiembla=0.0):
    """Un silbato de émbolo."""
    t = t_(dura)
    f = f0 * (f1 / f0) ** (t / dura) * (1 + tiembla * np.sin(TAU * 11 * t))
    return envuelto(np.sin(TAU * np.cumsum(f) / SR) + 0.14 * np.sin(2 * TAU * np.cumsum(f) / SR), 0.012, 0.04)


def sierra(f0, f1, dura, arriba=1800):
    t = t_(dura)
    fase = np.cumsum(f0 + (f1 - f0) * (t / dura) ** 0.8) / SR
    return envuelto(banda(2 * (fase % 1) - 1, 40, arriba), 0.01, 0.05)


def vidrio_roto():
    """El golpe seco, el crujido y las astillas que siguen cayendo."""
    suelta = [(banda(azar.standard_normal(int(0.5 * SR)), 1500, 15000) * np.exp(-t_(0.5) * 24), 0, 0.66, 0), (ruido(0.5, 500, 4200, 13) * (0.5 + 0.5 * np.repeat(azar.random(100), int(0.5 * SR) // 100)), 0, 0.5, 0.1), (golpe_sordo(120, 0.5, 8), 0, 0.7, 0)]
    for lado in (-0.7, -0.25, 0.25, 0.7):
        y = np.zeros(int(1.9 * SR))
        for _ in range(46):
            cuando = min(1.45, azar.exponential(0.26))
            f, cae, i = 1700 * 5.6 ** azar.random(), azar.uniform(14, 60), int(cuando * SR)
            t = t_(min(0.4, 1.9 - cuando) - 0.001)
            y[i : i + len(t)] += azar.uniform(0.3, 1) * np.exp(-cuando * 1.5) * (np.sin(TAU * f * t) + 0.6 * np.sin(TAU * 1.47 * f * t + 1) + 0.3 * np.sin(TAU * 2.09 * f * t)) * np.exp(-t * cae)
        suelta.append((y, azar.uniform(0, 0.6), 0.15, lado))
    return suelta


t = t_(0.06)
iman = (np.sin(TAU * 2650 * t) + 0.6 * np.sin(TAU * 4120 * t)) * np.exp(-t * 110) + 0.8 * banda(azar.standard_normal(len(t)), 900, 6000) * np.exp(-t * 190)
t = t_(0.2)
madera = np.sin(TAU * (150 * t + 60 * (1 - np.exp(-t * 40)) / 40)) * np.exp(-t * 26) + 0.4 * banda(azar.standard_normal(len(t)), 300, 1800) * np.exp(-t * 90)
carton, plastico = ruido(0.16, 160, 1300, 26), banda(cuero(390, 0.18, 30, 1.0), 260, 5200)
lata = parciales(0.3, ((610, 1), (1480, 0.5), (2260, 0.35)), 26)
toquecito = parciales(0.12, ((1850, 1), (2710, 0.7), (4100, 0.4)), 62) + 0.5 * ruido(0.12, 1200, 6000, 130)
CAE = {"web": [(carton, 0.55), (madera, 0.5)], "apps": [(plastico, 0.4), (madera, 0.4)], "bots": [(carton, 0.5), (madera, 0.45), (plastico, 0.2)], "reels": [(carton, 0.42), (lata, 0.13), (madera, 0.42)], "video": [(plastico, 0.4), (madera, 0.4)], "medida": [(carton, 0.45), (lata, 0.12), (madera, 0.3)]}


def chapa(f=1.0):
    return parciales(0.5, ((410 * f, 1), (873 * f, 0.7), (1390 * f, 0.5), (2250 * f, 0.35), (3320 * f, 0.2)), 17)


def sonido(g):
    """Cada sonido, en pedazos: (onda, cuadros de atraso, nivel, lado)."""
    que, i, baja = g["tipo"], g.get("i", 0), 0.45 if g.get("suave") else 1
    if que == "alarma":  # Una campana y la sirena de dos notas, que queda de fondo mientras habla la voz.
        campanilla = parciales(0.42, ((2093, 1), (2790, 0.6), (4310, 0.4)), 9)
        timbra = [(campanilla, k * 1.5, 0.12 * (1 - k / 9) ** 1.4, 0.2) for k in range(9)]
        for k in range(max(1, D // PULSO - 1 - SUBE)):
            y = viento(TONO + (7 if k % 2 else 12), 0.36, "saxo")
            timbra.append((banda(y, 300, 2600 if k < 1 else 1500), k * PULSO, 0.2 if k < 1 else 0.07, 0.3 - 0.6 * (k % 2)))
        return timbra
    if que == "palabra":
        return [(burbuja(300 + 40 * (i % 6), 560 + 70 * (i % 6), 0.1), 0, 0.2, 0)]
    if que == "toca":
        return [(toquecito, 0, 0.42, 0.35), (toquecito, 2.4, 0.28, 0.35), (golpe_sordo(210, 0.12, 30), 0, 0.2, 0.3)]
    if que == "vuelo":
        return [(barrido(0.4, 320, 1900, 0.7, 1.0), -3, 0.16, 0.5)] if baja < 1 else [(barrido(0.26, 420, 3800, 0.9, 0.9), -4, 0.62, 0.3)]
    if que == "vidrio":
        return vidrio_roto()
    if que == "salto":
        return [(barrido(0.62, 260, 2600, 0.5, 1.0), 0, 0.3, -0.1), (deslizado(nota(TONO), nota(TONO + 12), 0.3, 0.03), 0, 0.12, 0)]
    if que == "brocha":
        t = t_(0.34)
        return [(envuelto(banda(azar.standard_normal(len(t)), 1100, 5600) * (0.6 + 0.4 * np.sin(TAU * 21 * t)), 0.05, 0.16), 0, 0.3, -0.2)]
    if que == "cae":
        return [(onda, 0, v, 0) for onda, v in CAE[g["id"]]] + [(golpe_sordo(88, 0.4, 9), 0, 0.5, 0), (chapa(0.7), 0, 0.07, 0.1)]
    if que == "paso":
        return [(madera, 0, 0.13 * baja * 2, -0.15), (clic, 0, 0.07, -0.1)]
    if que == "pasoRobot":
        return [(lata, 0, 0.07, 0.2), (clic, 0, 0.12, 0.2), (burbuja(190, 130, 0.07), 0, 0.14, 0.2)]
    if que == "brinco":
        return [(burbuja(230, 640, 0.15), 0, 0.15, -0.1)]
    if que == "pasa":
        return [(barrido(0.46, 280, 2300, 0.45, 1.0), -2, 0.34, 0.4 if i % 2 else -0.4)]
    if que == "chapa":
        f = (1, 1.12, 0.89, 1.26, 0.94)[(i or int(g["n"])) % 5]
        return [(chapa(f), 0, 0.15, 0.1), (golpe_sordo(112, 0.3, 12), 0, 0.42, 0), (madera, 0, 0.2, 0)]
    if que == "cadena":
        return [(parciales(0.07, ((2300 + 190 * (k * 7 % 5), 1), (3900 + 260 * (k * 3 % 4), 0.6)), 70), -7 + k * 1.05, 0.1 + 0.012 * k, -0.4 + 0.1 * k) for k in range(8)] + [(chapa(0.84), 1, 0.16, 0), (golpe_sordo(96, 0.35, 10), 1, 0.44, 0)]
    if que == "caja":
        ding = parciales(1.0, ((nota(alegre(4, 84)), 1), (nota(alegre(4, 84)) * 2.76, 0.3)), 5)
        return [(ruido(0.07, 1500, 7000, 60), -2, 0.4, 0.1), (lata, -2, 0.12, 0.1), (ding, 0, 0.15, 0.2), (parciales(1.0, ((nota(alegre(7, 84)), 1),), 5), 2, 0.13, 0.3), (golpe_sordo(130, 0.25, 14), 1, 0.3, 0)]
    if que == "mensaje":
        quien = g["quien"]
        if quien == "escribe":
            return [(clic, k * 3, 0.1, 0.1) for k in range(6)]
        return [(burbuja(420, 900, 0.1), 0, 0.3, 0)] if quien == "yo" else [(brillo(alegre(3)), 0, 0.13, 0.1), (brillo(alegre(5)), 3, 0.15, 0.1)]
    if que == "timbre":
        t = t_(0.42)
        zumba = banda(np.sign(np.sin(TAU * 152 * t)) * (np.sin(TAU * 23 * t) > -0.3), 90, 900)
        return [(envuelto(zumba), 0, 0.1 * baja, 0)] + ([(parciales(0.5, ((nota(alegre(5 + k % 2 * 2)), 1), (nota(alegre(5 + k % 2 * 2)) * 2, 0.3)), 9), k * 2, 0.09, 0.1) for k in range(5)] if baja == 1 else [])
    if que == "senal":
        return [(burbuja(700, 1500, 0.2), k * 4, 0.2 - 0.05 * k, 0.1 * k) for k in range(3)] + [(brillo(alegre(7)), 1, 0.08, 0.2)]
    if que == "tecla":
        return [(clic, 0, 0.3, 0.1), (madera, 0, 0.07 + 0.02 * (i % 3), 0.1)]
    if que == "aprieta":
        return [(burbuja(320, 190, 0.08), 0, 0.3, 0), (clic, 0, 0.4, 0)]
    if que == "boton":
        return [(clic, 0, 0.5, 0), (iman, 0, 0.3, 0), (brillo(alegre(5)), 1, 0.12, 0.2)]
    if que == "listo":
        return [(tecla(nota(alegre(3 + i)), 1.0), 0, 0.19, 0.1), (tecla(nota(alegre(5 + i)), 1.0), 3, 0.21, 0.1)]
    if que == "hallazgo":
        return [(brillo(alegre(k + 2)), k * 2, 0.11, -0.3 + 0.2 * k) for k in range(5)]
    if que == "encaja":
        return [(iman, 0, 0.6, 0), (golpe_sordo(140, 0.3, 12), 0, 0.5, 0), (brillo(alegre(5)), 1, 0.13, 0), (brillo(alegre(7)), 3, 0.11, 0.1)]
    if que == "baja":
        return [(burbuja(900 - 130 * k, 520 - 80 * k, 0.09), k * 3, 0.22, -0.3 + 0.3 * (k % 3)) for k in range(5)]
    if que == "abanico":
        return [(ruido(0.06, 1400, 8000, 55), k * 1.6, 0.36, -0.5 + 0.25 * k) for k in range(5)] + [(barrido(0.35, 500, 2400, 0.6), -2, 0.16, 0)]
    if que in ("tapa", "gota"):
        return [(burbuja(430 + 70 * i, 1100 + 120 * i, 0.08), 0, 0.3, -0.2 + 0.15 * i), (tecla(nota(alegre(4 + i)), 1.0), 1, 0.16, -0.2 + 0.15 * i)]
    if que == "huincha":
        return [(clic, 11 * (k / 16) ** 0.7, 0.16 + 0.01 * k, -0.4 + 0.05 * k) for k in range(17)] + [(barrido(0.4, 900, 4200, 0.9, 1.3), 0, 0.14, 0.2), (chapa(1.9), 12, 0.07, 0.4)]
    if que == "chocala":
        return [(palma, 0, 1.0, 0), (palma, 0.5, 0.6, 0.3), (brillo(alegre(7)), 1, 0.1, -0.3), (brillo(alegre(9)), 2, 0.08, 0.3)]
    if que == "idea":
        return [(clic, 0, 0.5, 0), (brillo(alegre(5), 1.6), 0, 0.17, 0), (brillo(alegre(7), 1.6), 2, 0.14, 0.1), (brillo(alegre(9), 1.6), 4, 0.12, 0.2)]
    if que == "papel":
        return [(ruido(0.1, 900, 7000, 38), 0, 0.5, 0), (ruido(0.14, 700, 5000, 30), 3, 0.4, 0.2), (brillo(alegre(5)), 4, 0.1, 0)]
    if que == "palanca":
        return [(iman, -3, 0.4, -0.2), (madera, 0, 0.6, -0.2), (chapa(0.62), 0, 0.16, -0.2), (golpe_sordo(86, 0.5, 8), 0, 0.6, 0)]
    if que == "prende":
        return [(sierra(70, 330, 0.5, 1500), -2, 0.15, 0)] + [(juego(alegre(k * 2), 0.1), 6 + k * 2, 0.12, 0.2) for k in range(4)]
    if que == "escudo":
        return [(barrido(0.4, 1200, 7000, 0.35, 1.6), 0, 0.18, 0), (parciales(1.1, ((nota(alegre(5)), 1), (nota(alegre(5)) * 2.41, 0.5), (nota(alegre(5)) * 4.1, 0.3)), 4.5), 0, 0.12, 0)]
    if que == "tictac":
        return [(parciales(0.05, ((2450 if i % 2 else 3150, 1), (4700, 0.4)), 95), 0, 0.36, 0.2)]
    if que == "apaga":
        return [(clic, 0, 0.5, 0), (burbuja(520, 170, 0.16), 0, 0.22, 0)]
    if que == "ronca":
        t = t_(0.85)
        aire = banda(azar.standard_normal(len(t)), 160, 900) * (0.45 + 0.55 * np.maximum(0, np.sin(TAU * 27 * t)) ** 2)
        return [(envuelto(aire, 0.45, 0.25), 0, 0.5, 0.3)]
    if que == "pare":
        return [(chapa(0.72), 0, 0.2, 0), (golpe_sordo(84, 0.5, 7), 0, 0.8, 0), (palma, 0, 0.4, 0)]
    if que == "pito":
        t = t_(0.36)
        return [(envuelto((np.sin(TAU * 2380 * t) + np.sin(TAU * 2610 * t)) * (0.6 + 0.4 * np.sin(TAU * 38 * t)), 0.01, 0.04), 0, 0.085, 0.2)]
    if que == "puerta":
        return [(envuelto(banda(np.sign(np.sin(TAU * np.cumsum(70 + 60 * t_(0.3)) / SR)), 300, 2200), 0.05, 0.1), -2, 0.05, 0.3), (brillo(alegre(7)), 2, 0.14, 0.2), (brillo(alegre(5)), 6, 0.13, 0.2)]
    if que == "tijera":
        return [(ruido(0.05, 3000, 12000, 70), 0, 0.6, 0), (parciales(0.2, ((3120, 1), (5040, 0.6)), 26), 0, 0.12, 0), (ruido(0.06, 2200, 9000, 60), 2, 0.6, 0.1)]
    if que == "gira":
        return [(barrido(0.34, 300, 3000, 0.6, 1.0), 0, 0.42, 0.2), (deslizado(nota(TONO), nota(TONO + 7), 0.24, 0.02), 1, 0.12, 0)]
    if que == "fiesta":  # El disco que raspa antes de que entre el ritmo.
        return [(barrido(0.12, 500, 2600, 0.5, 1.4), 0, 0.4, 0), (barrido(0.12, 2600, 500, 0.5, 1.4), 3.4, 0.4, 0), (barrido(0.1, 700, 3000, 0.6, 1.4), 7, 0.34, 0)]
    if que == "barrido":
        return [(barrido(0.55, 600, 6500, 0.8, 1.1), 0, 0.3, 0)] + [(brillo(alegre(2 + k), 4), 1 + k * 1.5, 0.06, -0.5 + 0.13 * k) for k in range(8)]
    if que == "sello":
        return [(golpe_sordo(78, 0.6, 6), 0, 1.0, 0), (carton, 0, 0.6, 0), (palma, 0, 0.35, 0), (brillo(alegre(5)), 3, 0.11, 0.1), (brillo(alegre(7)), 5, 0.1, 0.2)]
    if que == "resbala":
        return [(deslizado(1250, 340, 0.3, 0.02), 0, 0.14, 0), (ruido(0.3, 1500, 6000, 3) * np.clip((0.3 - t_(0.3)) / 0.1, 0, 1), 0, 0.14, 0)]
    if que == "prohibe":
        return [(sierra(nota(TONO - 23), nota(TONO - 23), 0.1, 1700), k * 4, 0.2, 0) for k in range(2)] + [(chapa(0.72), 0, 0.17, 0), (golpe_sordo(80, 0.5, 7), 0, 0.8, 0)]
    if que == "graba":
        return [(parciales(0.11, ((1560, 1),), 4), 0, 0.1, 0.1)] + [(clic, 2 + k * 1.7, 0.13, -0.3) for k in range(20)]
    if que == "rebobina":
        t = t_(0.5)
        return [(envuelto(np.sin(TAU * np.cumsum(500 + 1500 * (t / 0.5) ** 2 + 240 * np.sin(TAU * 17 * t)) / SR), 0.02, 0.06), 0, 0.07, 0.1), (barrido(0.5, 500, 3600, 0.8), 0, 0.16, 0)]
    if que == "pule":
        arriba = i % 2 == 0
        return [(deslizado(900 if arriba else 1500, 1500 if arriba else 900, 0.13, 0.05), 0, 0.055, -0.3 if arriba else 0.3), (envuelto(ruido(0.15, 1800, 7000, 2), 0.03, 0.06), 0, 0.2, -0.3 if arriba else 0.3)]
    if que == "brilla":
        return [(brillo(m, 3), k * 1.7, 0.09, -0.5 + 0.25 * k) for k, m in enumerate((alegre(7), alegre(9), alegre(8), alegre(11), alegre(12)))]
    if que == "fluorescente":
        zumba = sum(np.sin(TAU * 100 * h * t_(1.0)) / h for h in (1, 2, 3, 5, 7, 9))
        return [(toquecito, k, 0.3, 0) for k in (0, 2.4, 5.2)] + [(envuelto(zumba, 0.02, 0.5), 6, 0.035, 0)]
    if que == "sale":
        return [(barrido(0.3, 400, 3600, 0.5, 1.0), -5, 0.34, 0), (golpe_sordo(110, 0.35, 11), 0, 0.6, 0), (tecla(nota(alegre(3)), 1), 0, 0.22, 0), (tecla(nota(alegre(5)), 1), 2, 0.24, 0)]
    if que == "enchufa":
        chispa = ruido(0.09, 1800, 9000, 30) * (np.sin(TAU * 95 * t_(0.09)) > 0)
        return [(iman, 0, 0.34, -0.3 + 0.2 * i), (madera, 0, 0.3, -0.3 + 0.2 * i), (chispa, 0.6, 0.2, -0.3 + 0.2 * i), (tecla(nota(alegre(i + 2)), 1), 1, 0.13, -0.3 + 0.2 * i)]
    if que == "datos":
        return [(juego(alegre(5 + (k * 3) % 7), 0.06), k * 1.5, 0.05, 0.6 * np.sin(k * 2.1)) for k in range(14)]
    if que == "motor":
        t = t_(1.0)
        fase = np.cumsum(34 + 50 * np.clip(t / 0.5, 0, 1)) / SR
        return [(envuelto(banda(2 * (fase % 1) - 1, 60, 700), 0.05, 0.4), 0, 0.2, 0)] + [(clic, 12 * (k / 9) ** 0.6, 0.24, 0.2) for k in range(10)]
    if que == "timbra":
        return [(golpe_sordo(118, 0.25, 13), 0, 0.5, 0), (carton, 0, 0.4, 0), (iman, 0, 0.34, 0), (tecla(nota(alegre(3 + i % 4)), 0.8), 0, 0.13, 0.1)]
    if que == "hamaca":
        t = t_(0.5)
        return [(envuelto(banda(np.sign(np.sin(TAU * np.cumsum(150 - 70 * t) / SR)), 260, 1500) * np.exp(-t * 3), 0.06, 0.2), 0, 0.05, 0), (golpe_sordo(95, 0.4, 9), 0, 0.5, 0), (deslizado(520, 300, 0.24, 0.05), 0, 0.09, 0)]
    raise SystemExit(f"No hay sonido para «{que}»")


for g in suenan["golpes"]:
    sobra = 1 if calla(g["n"], 4) else 0.6  # Si cae sobre una palabra, más bajito.
    for onda, tarda, nivel, lado in sonido(g):
        poner(efectos, onda, (g["n"] + tarda) * CUADRO, nivel * sobra, float(np.clip(lado, -1, 1)))


def ecualizar(p, puntos):
    """Sube o baja cada zona: `puntos` va de hercios a decibeles, y entre uno y otro se une derecho."""
    f = np.fft.rfftfreq(p.shape[1], 1 / SR) + 1e-6
    return np.fft.irfft(np.fft.rfft(p) * 10 ** (np.interp(np.log2(f), np.log2(list(puntos)), list(puntos.values())) / 20), p.shape[1])


# La guitarra y el órgano son delgados mientras hay voz; cuando toca sola la banda, recuperan el cuerpo.
solos = np.clip((np.arange(acomp.shape[1]) / CUADRO - REMATE + 4) / 6, 0, 1)
acomp = ecualizar(acomp, {60: -14, 170: -9, 300: -6, 520: -3.5, 1000: -1.5, 2000: 1, 4000: 3, 9000: 2}) * (1 - solos) + ecualizar(acomp, {60: -12, 130: -4, 220: 0, 4000: 1, 9000: 2}) * solos
vientos = ecualizar(vientos, {80: -9, 200: -3, 400: 0, 3000: 0, 9000: -2})
acomp, canto, vientos, bajo = 2.1 * acomp, 0.9 * canto, 1.5 * vientos, 0.7 * bajo
musica = acomp + canto + vientos + bajo + golpes
# Dicha la última palabra, la banda toma el lugar de la voz.
musica *= 1 + 0.9 * solos


def abre_paso(p, cuanto):
    """Mientras se habla, baja solo la zona donde se entienden las palabras."""
    viva, e = [], 0.0
    for x in habla:
        e += ((x > 0.012) - e) * (0.7 if x > 0.012 else 0.16)
        viva.append(e)
    env = np.interp(np.arange(p.shape[1]) / CUADRO, np.arange(len(viva)) + 0.5, viva)
    return p - cuanto * env * np.stack([banda(x, 850, 4600) for x in p])


musica, efectos = abre_paso(musica, 0.5), abre_paso(efectos, 0.4)
if len(sys.argv) > 3:
    import soundfile as sf

    for nombre, p in (("acomp", acomp), ("canto", canto), ("vientos", vientos), ("bajo", bajo), ("golpes", golpes), ("efectos", efectos)):
        sf.write(Path(sys.argv[3]) / f"{nombre}.wav", p[:, :N].T.astype(np.float32), SR)
mezclar(sys.argv[2], voz, musica, efectos, REMATE * CUADRO, N, aire=-18.6, cede=0.6, fuerza=-13.1, apaga=0.3, techo=0.84, limita=0.76)
