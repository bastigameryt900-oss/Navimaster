"""La música y los sonidos de «Con todas sus letras».

    python musica-letras.py taller/ salida.wav     lee voz.wav, tiempos.json y golpes.json

Música de supermercado elegante: guitarra de nailon, órgano, vibráfono y chasquidos, a 120 pulsos por minuto (15 cuadros justos).
Cada pregunta queda en suspenso sobre un acorde que también es la llegada del servicio anterior, así que cada servicio suena en
un tono nuevo sin que se note la costura. Lo que se ve moverse suena en su cuadro: golpes.json sale de letras.html.
"""

import json
import sys
from pathlib import Path

import numpy as np

from instrumentos import SR, TAU, azar, banda, barrido, bombo, burbuja, campana, clic, cuerda, cuero, golpe_sordo, nota_baja, palma, ruido, t_, tecla, toque
from mezcla import CUADRO, abrir, mezclar, pistas, poner

guion, voz = abrir(sys.argv[1])
suenan = json.loads((Path(sys.argv[1]) / "golpes.json").read_text())
N = guion["cuadros"] * CUADRO
DE = {e["escena"]: e["desde"] for e in guion["escenas"]}
DURA = {e["escena"]: e["dura"] for e in guion["escenas"]}
colchon, acomp, canto, bajo, golpes, efectos = pistas(N, 6)
CORCHEA = 7.5  # En cuadros.
SERVICIOS = ["web", "apps", "bots", "reels", "video", "medida"]
# El tono de cada uno, en semitonos desde do: re, sol, do, fa, si bemol y mi bemol. El acorde de llegada de uno tira hacia el otro.
TONO = dict(zip(SERVICIOS, (2, 7, 0, 5, 10, 3)))
CASA = 2  # Re, el de la marca.


def nota(m):
    """De número de tecla a hercios (69 es el la de 440)."""
    return 440 * 2 ** ((m - 69) / 12)


# ---------- Los instrumentos de esta música ----------
def organo(f, dura, brillo=1.0):
    """De rueda fónica, con el parlante que gira."""
    t = t_(dura)
    fase = TAU * np.cumsum(f * (1 + 0.0032 * np.sin(TAU * 6.3 * t))) / SR
    y = sum(a * np.sin(h * fase) for h, a in ((0.5, 0.42), (1, 1), (1.5, 0.3), (2, 0.55 * brillo), (3, 0.3 * brillo), (4, 0.2 * brillo), (6, 0.08 * brillo)) if f * h < 9000)
    return y * (1 + 0.15 * np.sin(TAU * 6.3 * t + 1)) * np.clip(t / 0.007, 0, 1) * np.clip((dura - t) / 0.04, 0, 1) * 0.5


def vibrafono(f, dura=2.2):
    t = t_(dura)
    y = np.sin(TAU * f * t) * np.exp(-t * 1.9) + 0.3 * np.sin(TAU * 4 * f * t) * np.exp(-t * 8) + 0.07 * np.sin(TAU * 10 * f * t) * np.exp(-t * 34)
    return y * (1 + 0.24 * np.sin(TAU * 5.4 * t)) * np.clip(t / 0.002, 0, 1) * np.clip((dura - t) / 0.1, 0, 1)


def juego(f, dura=0.16):
    """El sonido de las consolas antiguas."""
    t = t_(dura)
    return sum(np.sin(TAU * f * h * t) / h for h in (1, 3, 5, 7) if f * h < 9000) * np.exp(-t * 6) * np.clip(t / 0.002, 0, 1) * np.clip((dura - t) / 0.02, 0, 1)


def bronces(f, dura):
    """Una sección de vientos de mentira, como la de las ofertas."""
    t = t_(dura)
    abre = np.clip(t / 0.05, 0, 1) * (0.55 + 0.45 * np.exp(-t * 5))
    y = sum(np.sin(TAU * f * d * h * t + h) / h ** (1.05 + 0.9 * (1 - abre)) for d in (0.997, 1.0035) for h in range(1, 13) if f * h < 9000)
    return y * 0.4 * np.clip(t / 0.02, 0, 1) * np.clip((dura - t) / 0.06, 0, 1)


def regla(f=128, dura=0.9):
    """Una regla que vibra en el borde de la mesa: se acorta y sube."""
    t = t_(dura)
    f_ = f * (1 + 1.5 * (t / dura) ** 1.6)
    return np.tanh(2.2 * np.sin(TAU * np.cumsum(f_) / SR)) * np.exp(-t * 4.4) * (0.6 + 0.4 * np.sin(TAU * np.cumsum(f_ / 2) / SR) ** 2)


def guitarra(f, dura, brillo=0.5):
    """La cuerda pulsada, afinada: la original da vueltas de muestras enteras, y en los agudos eso la corre hasta un décimo de semitono."""
    y = cuerda(f, dura, brillo)
    suena = SR / (int(SR / f) + 0.5 * (1 - brillo))
    k = np.arange(len(y))
    return np.interp(k * f / suena, k, y)


def contrabajo(f, dura):
    """Pulsado con el dedo: la cuerda y su madera, para que también se oiga en el parlante de un teléfono."""
    t = t_(dura)
    pulso = guitarra(f * 2, dura, 0.42) * 0.55 + guitarra(f, dura, 0.3) * 0.5
    dedo = banda(azar.standard_normal(len(t)), 350, 2200) * np.exp(-t * 95) * 0.25
    return (0.78 * nota_baja(f, dura) + pulso[: len(t)] + dedo) * np.clip((dura - t) / 0.04, 0, 1)


def silbido(f, dura=0.34):
    """Alguien que silba mientras trabaja: entra apenas bajo, tiembla y lleva aire."""
    t = t_(dura)
    fase = TAU * np.cumsum(f * (1 - 0.045 * np.exp(-t * 30) + 0.007 * np.sin(TAU * 5.6 * t) * np.clip(t / 0.15, 0, 1))) / SR
    aire = banda(azar.standard_normal(len(t)), f * 0.8, f * 1.3)
    return (np.sin(fase) + 0.05 * np.sin(2 * fase) + 0.09 * aire / np.abs(aire).max()) * np.clip(t / 0.03, 0, 1) * np.clip((dura - t) / 0.08, 0, 1)


pasa = ruido(2, 4200, 12000, 2.8)  # El platillo que queda sonando.
maraca = ruido(0.06, 5200, 13000, 62) * np.clip(t_(0.06) / 0.006, 0, 1)
t = t_(0.07)
aro = (np.sin(TAU * 1720 * t) + 0.7 * np.sin(TAU * 2390 * t)) * np.exp(-t * 85)
t = t_(0.16)
chasquido = banda(azar.standard_normal(len(t)), 1300, 5200) * (np.exp(-t * 90) + 0.25 * np.exp(-t * 24)) * np.clip(t / 0.001, 0, 1)
t = t_(0.2)
madera = np.sin(TAU * (150 * t + 60 * (1 - np.exp(-t * 40)) / 40)) * np.exp(-t * 26) + 0.4 * banda(azar.standard_normal(len(t)), 300, 1800) * np.exp(-t * 90)
carton = ruido(0.16, 160, 1300, 26)
timbal, timbal2 = cuero(132, 0.5, 8), cuero(98, 0.6, 7)

# ---------- La armonía ----------
# Cuatro acordes que dan la vuelta: primero, sexto, segundo y quinto. La raíz y sus voces, en semitonos desde el tono.
VUELTA = [(0, (4, 7, 11, 14)), (9, (4, 7, 10, 13)), (2, (3, 7, 10, 14)), (7, (4, 10, 14, 21))]
CUARTO, TERCERO = (5, (4, 7, 11, 14)), (4, (3, 7, 10, 14))
# La melodía de cada acorde, una nota por corchea; baja de a medio tono para pasar de uno a otro.
MELODIA = [(7, 9, 11, None), (10, None, 7, 13), (12, None, 9, 5), (4, None, 2, None)]


def voces(tono, acorde_, centro=64):
    """Las notas del acorde, todas cerca del centro del teclado: al cambiar, cada una se mueve apenas."""
    raiz, cuales = acorde_
    return sorted({(tono + raiz + c - centro + 6) % 12 + centro - 6 for c in cuales})


def grave(tono, acorde_):
    return (tono + acorde_[0] - 31) % 12 + 31  # Entre sol y fa sostenido, lo más abajo que da un teléfono.


def sosten(notas, n, pulsos, nivel, brillo=1500):
    """Un acorde largo de fondo."""
    largo = int((pulsos * 15 + 5) * CUADRO)
    t = np.arange(largo) / SR
    forma = np.clip(t / 0.07, 0, 1) * np.clip((largo / SR - t) / 0.25, 0, 1)
    for m in notas:
        for desafine, lado in ((-0.05, -0.8), (0.05, 0.8)):
            f = nota(m + desafine)
            poner(colchon, sum(np.sin(TAU * f * h * t + azar.uniform(0, TAU)) / h / (1 + (f * h / brillo) ** 2.2) for h in range(1, 8)) * forma, n * CUADRO, nivel, lado)


def rasgueo(notas, n, nivel, dura=0.55):
    """La guitarra: las cuerdas suenan una detrás de otra, apenas corridas."""
    for i, m in enumerate(notas):
        poner(acomp, guitarra(nota(m), dura, 0.34), n * CUADRO + i * 0.008 * SR, nivel, -0.45 + 0.1 * i)


def acordes_de(pulsos):
    """Qué acorde de la vuelta va en cada par de pulsos: vueltas completas, y lo que sobre se acomoda antes del quinto, que siempre va al final."""
    pares = pulsos // 2
    lista = [i % 4 for i in range(pares // 4 * 4)] + list(range(4 - pares % 4, 4)) * (pares % 4 > 0)
    return [(c, 2) for c in lista[:-1]] + [(lista[-1], 2 + pulsos % 2)]


def compas(n0, tono, pulsos, banda_, canta, lleno=True):
    """El ritmo completo por `pulsos` tiempos desde el cuadro `n0`. `banda_` va de 1 (apenas) a 3 (todos) y `canta` lleva la melodía."""
    n = n0
    for cual, cuantos in acordes_de(pulsos):
        acorde_ = VUELTA[cual]
        v, g = voces(tono, acorde_), grave(tono, acorde_)
        sosten(v, n, cuantos, 0.017)
        for s in range(cuantos * 2):
            aqui, c = n + s * CORCHEA, cual * 4 + s
            # Bossa: la guitarra y el bajo se adelantan media vuelta.
            if c % 16 in (0, 3, 6, 9, 12, 14):
                rasgueo(v, aqui, 0.28 if c % 16 in (0, 9) else 0.22, 0.66)
            if banda_ > 1 and c % 16 in (3, 6, 12):
                for i, m in enumerate(v[1:]):
                    poner(acomp, organo(nota(m + 12), 0.11), aqui * CUADRO, 0.07, 0.2 + 0.2 * i)
            if s % 4 == 0 or s % 4 == 3:
                poner(bajo, contrabajo(nota(g + (7 if s % 4 else 0)), 0.34 if s % 4 == 0 else 0.2), aqui * CUADRO, 0.44 if s % 4 == 0 else 0.34)
                poner(golpes, bombo, aqui * CUADRO, 0.7 if s % 4 == 0 else 0.34)
            if s % 4 == 2:
                poner(golpes, chasquido, aqui * CUADRO, 0.72, 0.15)
                if banda_ > 2:
                    poner(golpes, palma, aqui * CUADRO, 0.24, -0.1)
            if banda_ > 1 and c % 16 in (0, 3, 6, 10, 13):
                poner(golpes, aro, aqui * CUADRO, 0.2, 0.4)
            for mitad in (0, 1):
                poner(golpes, maraca, (aqui + mitad * CORCHEA / 2) * CUADRO, (0.3, 0.12, 0.22, 0.12)[(s * 2 + mitad) % 4], -0.35)
            m = MELODIA[cual][s] if s < 4 else None
            if m is not None:
                poner(canto, canta(nota(60 + tono + m)), aqui * CUADRO, 1, 0.25 * np.sin(c * 1.3))
        n += cuantos * 15
    if lleno:  # El redoble que entrega el pase.
        for i, (d, onda) in enumerate(((15, timbal), (11.25, timbal), (7.5, timbal2), (3.75, timbal2))):
            poner(golpes, onda, (n - d) * CUADRO, 0.16 + 0.05 * i, 0.4 - 0.25 * i)


def pregunta(n0, tono, pulsos):
    """El suspenso: queda el quinto del tono que viene, con el bajo subiendo hacia él."""
    quinto = VUELTA[3]
    v, g = voces(tono, quinto), grave(tono, quinto)
    largo = pulsos * 0.5
    for i, m in enumerate(v):
        y = organo(nota(m), largo, 0.8)
        poner(acomp, y * np.linspace(0.35, 1, len(y)) ** 1.4 * (0.6 + 0.4 * np.sin(TAU * 8 * t_(largo)) ** 2), n0 * CUADRO, 0.085, -0.4 + 0.25 * i)
    subida = ((0, 7, 10, 11) if pulsos == 2 else (0, 4, 7, 9, 10, 11))[: pulsos * 2]
    for i, s in enumerate(subida):
        poner(bajo, contrabajo(nota(g + s - (12 if g + s > 47 else 0)), 0.2), (n0 + i * CORCHEA) * CUADRO, 0.3)
    for p in range(pulsos):
        poner(golpes, chasquido, (n0 + p * 15) * CUADRO, 0.44, 0.15 if p % 2 else -0.15)
    poner(golpes, pasa[::-1][-int(0.5 * SR) :] * np.linspace(0, 1, int(0.5 * SR)), (n0 + pulsos * 15 - 15) * CUADRO, 0.16)


def sigilo(n0, corcheas, nivel=0.34):
    """La música del detective: el bajo baja en puntillas mientras se mira la letra chica."""
    for i in range(corcheas):
        m = 38 - i
        poner(bajo, contrabajo(nota(m), 0.13), (n0 + i * CORCHEA) * CUADRO, nivel)
        poner(acomp, guitarra(nota(m + 24), 0.22, 0.5), (n0 + i * CORCHEA) * CUADRO, 0.24, 0.3)
        if i % 2:
            poner(golpes, chasquido, (n0 + i * CORCHEA) * CUADRO, 0.34, 0.2)
        poner(golpes, aro, (n0 + i * CORCHEA) * CUADRO, 0.09, -0.4)


# ---------- El gancho: una oferta con fanfarria, que se desinfla al mirarla de cerca ----------
for n, dura, nivel in ((0, 0.17, 0.1), (7.5, 0.17, 0.09), (11.25, 0.62, 0.12)):
    largo = dura + (0.34 if dura > 0.5 else 0)
    for i, m in enumerate((50, 57, 62, 66, 69, 74)):
        y = bronces(nota(m), largo)
        if dura > 0.5:  # Como un disco al que le sacan el enchufe.
            t = t_(largo)
            fase = np.cumsum(np.where(t < dura, 1.0, np.clip(1 - 0.75 * ((t - dura) / 0.34), 0.2, 1)))
            y = np.interp(fase, np.arange(len(y)), y) * np.clip((largo - t) / 0.12, 0, 1)
        poner(acomp, y, n * CUADRO, nivel, -0.5 + 0.2 * i)
    poner(golpes, bombo, n * CUADRO, 0.9)
    poner(golpes, palma, n * CUADRO, 0.4, 0.1)
    poner(bajo, contrabajo(nota(38), dura), n * CUADRO, 0.4)
poner(golpes, pasa, 11.25 * CUADRO, 0.24, -0.2)
sigilo(DE["gancho"] + 37.5, 5)

# ---------- Con todas sus letras: la escalera que baja hasta la primera pregunta ----------
l0 = DE["letras"]


def escalera(n0, llena):
    for k, acorde_ in enumerate((CUARTO, TERCERO, VUELTA[2])):
        v, n = voces(CASA, acorde_), n0 + k * 30
        sosten(v, n, 2, 0.022)
        for s in (0, 3):
            rasgueo(v, n + s * CORCHEA, 0.27, 0.7)
            poner(bajo, contrabajo(nota(grave(CASA, acorde_) + (7 if s else 0)), 0.3), (n + s * CORCHEA) * CUADRO, 0.4 if s == 0 else 0.3)
            poner(golpes, bombo, (n + s * CORCHEA) * CUADRO, 0.66 if s == 0 else 0.32)
        poner(golpes, chasquido, (n + 15) * CUADRO, 0.5, 0.15)
        for s in range(8):
            poner(golpes, maraca, (n + s * CORCHEA / 2) * CUADRO, (0.28, 0.12, 0.2, 0.12)[s % 4], -0.35)
        for i, m in enumerate(v[::-1][:3]):
            poner(canto, vibrafono(nota(m + 12)), (n + (0, 1, 2)[i] * CORCHEA) * CUADRO, 0.15 if llena else 0.1, 0.3 - 0.3 * i)


escalera(l0, True)
poner(golpes, pasa, l0 * CUADRO, 0.2, -0.2)

# ---------- Los seis servicios: la misma canción, cada vez con otro instrumento al frente ----------
CANTAN = {
    "web": lambda f: 0.15 * vibrafono(f),
    "apps": lambda f: 0.2 * toque(f, 0.34),
    "bots": lambda f: 0.2 * juego(f * 2, 0.17),
    "reels": lambda f: 0.25 * tecla(f),
    "video": lambda f: 0.2 * organo(f, 0.2, 1.3),
    "medida": lambda f: 0.13 * silbido(f * 2),
}
for s in SERVICIOS:
    duda, dice = f"{s}-duda", s
    pregunta(DE[duda], TONO[s], DURA[duda] // 15)
    poner(golpes, pasa, DE[dice] * CUADRO, 0.13, 0.25)
    compas(DE[dice], TONO[s], DURA[dice] // 15, 3 if s in ("reels", "bots") else 2, CANTAN[s])

# ---------- El precio, la letra chica y el cierre ----------
escalera(DE["precio"], False)
sigilo(DE["chica"], 6)
n0 = DE["sorpresa"]
for k, s in enumerate((0, 2, 4)):  # La respuesta pisa fuerte, en el quinto.
    for i, m in enumerate(voces(CASA, VUELTA[3])):
        poner(acomp, organo(nota(m + 12 * (k == 2)), 0.16), (n0 + s * CORCHEA) * CUADRO, 0.1, -0.4 + 0.25 * i)
    poner(bajo, contrabajo(nota(33), 0.2), (n0 + s * CORCHEA) * CUADRO, 0.36)
    poner(golpes, bombo, (n0 + s * CORCHEA) * CUADRO, 0.6)
    poner(golpes, chasquido, (n0 + s * CORCHEA) * CUADRO, 0.36, 0.15)
f0 = DE["cierre"]
poner(golpes, pasa, f0 * CUADRO, 0.26, -0.2)
compas(f0, CASA, 8, 3, lambda f: 0.19 * vibrafono(f) + 0.05 * campana(f * 2), lleno=False)
fin = f0 + 120
for i, m in enumerate((50, 57, 62, 66, 69, 71, 76)):
    poner(acomp, guitarra(nota(m), 1.6, 0.4), fin * CUADRO + i * 0.03 * SR, 0.16, -0.5 + 0.16 * i)
    if i > 2:
        poner(canto, vibrafono(nota(m + 12)), fin * CUADRO + i * 0.06 * SR, 0.13, -0.3 + 0.12 * i)
sosten((62, 66, 69, 71), fin, 1.6, 0.02)
poner(bajo, contrabajo(nota(38), 0.9), fin * CUADRO, 0.44)
poner(golpes, bombo, fin * CUADRO, 0.8)
poner(golpes, pasa, fin * CUADRO, 0.2, 0.2)

# ---------- Lo que se ve, se oye ----------
ALEGRE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86]  # Re, de a saltos que siempre calzan.
t = t_(0.06)
iman_ = (np.sin(TAU * 2650 * t) + 0.6 * np.sin(TAU * 4120 * t)) * np.exp(-t * 110) + 0.8 * banda(azar.standard_normal(len(t)), 900, 6000) * np.exp(-t * 190)
vidrio = lambda f: campana(f) * np.exp(-t_(2.2) * 2.5)  # noqa: E731
lata = sum(np.sin(TAU * f * t_(0.3)) * a for f, a in ((610, 1), (1480, 0.5), (2260, 0.35))) * np.exp(-t_(0.3) * 26)
plastico = banda(cuero(390, 0.18, 30, 1.0), 260, 5200)
CAE = {  # Cada envase cae según de qué está hecho.
    "web": [(carton, 0, 0.5), (madera, 0, 0.5)],
    "apps": [(plastico, 0, 0.34), (madera, 0, 0.36)],
    "bots": [(carton, 0, 0.45), (madera, 0, 0.45), (plastico, 2.5, 0.14), (plastico, 4, 0.08)],
    "reels": [(carton, 0, 0.36), (lata, 0, 0.1), (madera, 0, 0.4)],
    "video": [(plastico, 0, 0.3), (plastico, 1.2, 0.16), (madera, 0, 0.34)],
    "medida": [(carton, 0, 0.34), (madera, 0, 0.3), (regla(), 1, 0.07)],
}


def plumon(dura, i):
    """La punta de fieltro contra el cartón: un roce parejo con su chirrido."""
    t = t_(dura)
    y = banda(azar.standard_normal(len(t)), 1700, 6200) * (0.55 + 0.45 * np.abs(np.sin(TAU * 4.1 * t + i)))
    y /= np.abs(y).max()
    return (y + 0.10 * np.sin(TAU * np.cumsum(2350 + 260 * np.sin(TAU * 3.7 * t + i)) / SR)) * np.clip(t / 0.02, 0, 1) * np.clip((dura - t) / 0.05, 0, 1)


def tono_en(n):
    """En qué tono va la música en el cuadro `n`."""
    return next((TONO[s] for s in SERVICIOS if DE[f"{s}-duda"] <= n < DE[s] + DURA[s]), CASA)


def sonido(g):
    """Cada sonido, en pedazos: (onda, cuadros de atraso, nivel, lado)."""
    que, i, lado, baja = g["tipo"], g.get("i", 0), g.get("lado", 0), 0.5 if g.get("suave") else 1
    tono = tono_en(g["n"])
    if que == "afiche":
        return [(golpe_sordo(84, 0.6, 6), 0, 0.5, 0)]
    if que == "golpe":
        return [(golpe_sordo(104, 0.4, 9), 0, 0.34, 0), (madera, 0, 0.3, 0)]
    if que == "lupa":
        return [(barrido(0.6, 300, 1700, 0.55, 1.0), 0, 0.2, 0.3), (vidrio(nota(98)), 13, 0.10, 0.2), (vidrio(nota(105)), 15, 0.07, 0.35), (clic, 13, 0.3, 0)]
    if que == "portal":
        return [(barrido(0.62, 200, 4200, 0.82, 1.0), -3, 0.34, 0), (golpe_sordo(70, 0.7, 5), 13, 0.5, 0), *((vidrio(nota(m)), 12 + k * 1.5, 0.05, -0.4 + 0.25 * k) for k, m in enumerate((86, 90, 93, 98)))]
    if que == "logo":
        return [(barrido(0.3, 500, 1900, 0.7), 0, 0.1, -0.3)]
    if que == "bloque":
        m = ALEGRE[min(g["fila"] * 2 + i, 10)]
        return [(madera, 0, 0.4, -0.4 + 0.16 * i), (tecla(nota(m), 1.1), 0, 0.15, -0.4 + 0.16 * i), (golpe_sordo(110, 0.3, 11), 0, 0.24 if i == 0 else 0, 0)]
    if que == "ola":
        return [(tecla(nota(m), 0.8), k * 1.1, 0.08, -0.6 + 0.13 * k) for k, m in enumerate(ALEGRE)]
    if que == "giro":
        return [(barrido(0.46, 260, 2500, 0.45, 1.1), -3, 0.22 * baja, 0.4 * lado)]
    if que in ("cae", "atras"):
        return [(onda, d, v * baja * (1.15 if que == "atras" else 1), 0) for onda, d, v in CAE[g["id"]]]
    if que == "palabra":
        return [(burbuja(300 + 60 * i, 560 + 90 * i, 0.1), 0, 0.22 * baja, 0)]
    if que == "vuelta":
        return [(barrido(0.52, 340, 3600, 0.62, 1.0), -2, 0.28, 0), (barrido(0.3, 2400, 700, 0.3, 1.2), 4, 0.1, 0.2)]
    if que == "plumon":
        return [(plumon(max(0.2, g["dura"] / 30), g["n"]), 0, 0.055, -0.2)]
    if que == "iman":
        return [(iman_, 0, 0.5, -0.3), (iman_, 1.1, 0.24, -0.3), (madera, 0, 0.26, -0.2), (tecla(nota(tono % 12 + 72 + (0, 4, 7)[i % 3]), 0.8), 0, 0.14, -0.2)]
    if que in ("pegatina", "vale"):
        suave = 0.6 if que == "vale" else 1
        m = tono % 12 + 84 + (0, 7, 4, 7, 12, 16)[i % 6]
        return [(barrido(0.14, 700, 2600, 0.8), -3, 0.10 * suave, 0), (ruido(0.1, 500, 4200, 45), 1, 0.34 * suave, 0), (golpe_sordo(120, 0.25, 13), 1, 0.36 * suave, 0), (vidrio(nota(m)), 2, 0.09, 0.2), (vidrio(nota(m + 5)), 4, 0.07, 0.3)]
    if que == "laser":
        t = t_(0.3)
        return [(np.sin(TAU * np.cumsum(900 + 2200 * t / 0.3) / SR) * np.sin(TAU * 60 * t) ** 2 * np.clip(t / 0.03, 0, 1) * np.clip((0.3 - t) / 0.03, 0, 1), 0, 0.03, 0)]
    if que == "bip":
        t = t_(0.1)
        f = nota(tono % 12 + 84)
        return [((np.sin(TAU * f * t) + 0.3 * np.sin(TAU * 3 * f * t)) * np.clip(t / 0.002, 0, 1) * np.clip((0.1 - t) / 0.008, 0, 1), 0, 0.19, 0.1)]
    if que == "aleja":
        return [(barrido(0.5, 2600, 420, 0.6, 1.1), 0, 0.15, 0)]
    if que == "dato":
        return [(madera, 0, 0.3, 0), (vidrio(nota(86 + 4 * i)), 0, 0.08, -0.2 + 0.4 * i), (vidrio(nota(93)), 2, 0.06, 0.2)]
    raise SystemExit(f"No hay sonido para «{que}»")


for g in suenan:
    for onda, tarda, nivel, lado in sonido(g):
        poner(efectos, onda, (g["n"] + tarda) * CUADRO, nivel, float(np.clip(lado, -1, 1)))



def ecualizar(p, puntos):
    """Sube o baja cada zona: `puntos` va de hercios a decibeles, y entre uno y otro se une derecho."""
    f = np.fft.rfftfreq(p.shape[1], 1 / SR) + 1e-6
    return np.fft.irfft(np.fft.rfft(p) * 10 ** (np.interp(np.log2(f), np.log2(list(puntos)), list(puntos.values())) / 20), p.shape[1])


# La guitarra y el órgano le dejan al habla la zona donde se entiende y toman brillo arriba; las voces de fondo, igual.
acomp = ecualizar(acomp, {60: -14, 170: -9, 300: -6.5, 520: -4, 1000: -1, 2000: 2, 4000: 4, 9000: 2})
colchon = ecualizar(colchon, {100: -8, 300: -3, 900: 0})
musica = colchon + acomp + canto + bajo + golpes
# Dicha la última palabra, la banda toma el lugar de la voz.
remate = guion["remate"]
musica *= 1 + 0.62 * np.clip((np.arange(musica.shape[1]) / CUADRO - remate) / 12, 0, 1)
if len(sys.argv) > 3:  # Cada pista por separado, para escucharlas.
    import soundfile as sf

    for nombre, p in (("colchon", colchon), ("acomp", acomp), ("canto", canto), ("bajo", bajo), ("golpes", golpes), ("efectos", efectos)):
        sf.write(Path(sys.argv[3]) / f"{nombre}.wav", p[:, :N].T.astype(np.float32), SR)
mezclar(sys.argv[2], voz, musica, efectos, remate * CUADRO, N, aire=-19.5, cede=0.55, fuerza=-13.4, apaga=0.5, techo=0.74)
