"""Valparaíso de juguete para el cierre de la web: cerros de casas de colores alrededor de la bahía, con su ascensor.

    python valparaiso.py --capa cerca --salida cerca.png            de día
    python valparaiso.py --capa lejos --noche 1 --salida lejos-noche.png
    python valparaiso.py --capa bote --salida bote.png              las piezas que la web mueve aparte: bote, velero y ascensor

Cada capa va sin fondo: la web pone el cielo, el sol y el mar, y las separa al bajar.
"""

import random

import piezas
from piezas import *

a = argumentos(capa="cerca", salida="", ancho=2400, alto=1040, muestras=64, noche=0, fuentes="")
azar = random.Random({"lejos": 11, "cerca": 29}.get(a.capa, 5))
focos = random.Random(3)  # Aparte, para que de noche las casas sean las mismas.
sueltas = a.capa in ("bote", "velero", "ascensor")
escena(480 if sueltas else a.ancho, 480 if sueltas else a.alto, a.muestras, True).cycles.adaptive_threshold = 0.02
piezas.SUELTAS = True

if a.noche:
    luces("#1a2a9e", 0.16, 0.13, (0.45, 0.62, -1.0))
else:
    luces("#ffd9a0", 0.62, 0.62, (0.45, 0.62, -1.0))

CASAS = ["rojo", "amarillo", "celeste", "naranja", "azul", "verde", "blanco", "amarilloClaro", "celesteClaro", "naranjaClaro", "rojoHondo"]
TECHOS = {"rojo": "azulHondo", "amarillo": "rojo", "celeste": "naranja", "naranja": "azulHondo", "azul": "amarillo", "verde": "rojoHondo", "blanco": "rojo", "amarilloClaro": "verdeHondo", "celesteClaro": "rojo", "naranjaClaro": "azul", "rojoHondo": "celesteClaro"}


def tono(n):
    return bpy.data.materials.get(n) or material(n, C[n], 0.5, barniz=0.15)


def luz(nombre, fija=False):
    """Una ventana: de día, vidrio; de noche, casi todas encendidas."""
    if a.noche and (fija or focos.random() < 0.72):
        n = focos.choice(("luzA", "luzB"))
        return bpy.data.materials.get(n) or encendido(n, {"luzA": "#ffd45c", "luzB": "#ffb347"}[n])
    return bpy.data.materials.get("vidrio") or material("vidrio", "#16246e" if not a.noche else "#0c1450", 0.25, barniz=0.5)


def casa(x, y, z, escala=1.0, color=None):
    g = grupo((x, y, z))
    g.scale = [escala] * 3
    color = color or azar.choice(CASAS)
    ancho, alto = azar.uniform(0.62, 0.98), azar.uniform(0.62, 1.18)
    pieza(ancho, alto, 0.6, 0.05, tono(color), g, (0, 0, alto / 2), 0.035)
    techo = tono(TECHOS[color])
    forma = azar.random()
    if forma < 0.45:  # Dos aguas.
        w = ancho / 2 + 0.09
        contorno([(-w, alto - 0.02), (w, alto - 0.02), (0.04, alto + 0.36), (-0.04, alto + 0.36)], 0.74, 0.03, techo).parent = g
    elif forma < 0.75:  # Plano, con su cornisa.
        pieza(ancho + 0.14, 0.13, 0.74, 0.05, techo, g, (0, 0, alto + 0.03), 0.03)
    else:  # Una sola agua.
        w = ancho / 2 + 0.08
        contorno([(-w, alto - 0.02), (w, alto - 0.02), (w, alto + 0.1), (-w, alto + 0.34)], 0.74, 0.03, techo).parent = g
    pisos = max(1, round(alto / 0.46))
    marco = tono("blanco" if color != "blanco" else "celesteClaro")
    for p in range(pisos):
        h = (p + 0.55) * alto / pisos
        lados = (-0.2, 0.2) if ancho > 0.72 or p else (0,)
        for i, dx in enumerate(lados):
            if p == 0 and i == 1:
                pieza(0.17, 0.32, 0.05, 0.06, tono(TECHOS[color]), g, (dx * ancho / 0.8, -0.31, 0.17), 0.015)  # La puerta.
                continue
            pieza(0.23, 0.25, 0.04, 0.03, marco, g, (dx * ancho / 0.8, -0.305, h), 0.012)
            pieza(0.17, 0.19, 0.05, 0.02, luz(color), g, (dx * ancho / 0.8, -0.315, h), 0.008)
    return ancho * escala


def arbol(x, y, z, escala=1.0):
    g = grupo((x, y, z))
    g.scale = [escala] * 3
    cilindro(0.05, 0.4, tono("naranjaClaro"), g, (0, 0, 0.18), (math.pi / 2, 0, 0), 0.015)
    if azar.random() < 0.5:
        bola(0.3, tono(azar.choice(("verde", "verdeHondo"))), g, (0, 0, 0.55))
    else:
        for i in range(3):
            r = 0.32 - 0.08 * i
            bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=r, radius2=0.02, depth=0.42, location=(0, 0, 0.42 + 0.24 * i))
            c = bpy.context.object
            c.data.materials.append(tono("verdeHondo"))
            c.data.polygons.foreach_set("use_smooth", [True] * len(c.data.polygons))
            c.data.set_sharp_from_angle(angle=math.radians(40))
            c.parent = g


def cerro(alto, y, color, medio, fase, fondo=0.5):
    """Una loma de lado a lado con su borde de arriba ondulado. Devuelve la altura en cada punto."""

    def cima(x):
        u = abs(x) / 12
        valle = medio + (alto - medio) * min(1.0, u * 1.25) ** 1.35  # Bajo al centro: por ahí amanece.
        return max(0.12, valle + 0.26 * math.sin(x * 0.85 + fase) + 0.14 * math.sin(x * 1.9 + fase * 2.3))

    xs = np.linspace(-15, 15, 160)
    ob = contorno([(-15, -1.2)] + [(15, -1.2)] + [(float(x), cima(x)) for x in xs[::-1]], fondo, 0.09, tono(color), resolucion=4)
    ob.location = (0, y, 0)
    return cima


def terraza(cima, y, densidad, escala, limite=0.0, evita=()):
    x = -13.6
    while x < 13.6:
        libre = not any(ini < x < fin for ini, fin in evita)
        z = min(cima(x - 0.3), cima(x + 0.3)) - 0.05
        if abs(x) > limite and libre and azar.random() < densidad:
            if azar.random() < 0.86:
                x += casa(x, y, z, escala * azar.uniform(0.88, 1.15)) * azar.uniform(0.95, 1.15) + 0.03
                continue
            arbol(x, y, z, escala * azar.uniform(0.9, 1.4))
        x += 0.5


if a.capa == "lejos":
    for i, (alto, medio, color, y, d) in enumerate(((7.2, 1.5, "celeste", 5.0, 0.55), (5.9, 1.1, "verde", 3.4, 0.8), (4.6, 0.7, "verdeHondo", 1.8, 0.92))):
        cima = cerro(alto, y, color, medio, 1.3 + 2.1 * i)
        terraza(cima, y - 0.05, d, 0.74, 0.6)
    camara((0, -46, 5.2), (0, 0, 3.55), 66)
elif a.capa == "cerca":
    # El ascensor sube por la derecha: ahí no hay casas que lo tapen.
    for i, (alto, medio, color, y, d) in enumerate(((5.3, -0.3, "verde", 1.6, 0.96), (3.5, -0.55, "naranjaClaro", 0.0, 0.97), (1.7, -0.75, "verdeHondo", -1.7, 0.97))):
        cima = cerro(alto, y, color, medio, 0.4 + 1.7 * i)
        terraza(cima, y - 0.05, d, 1.0, 4.4 - 0.4 * i, ((7.0 - 0.55 * i, 9.3 - 0.95 * i),))
    riel = grupo((6.35, -2.35, 0.3))
    largo, ang = 6.4, math.radians(57)
    riel.rotation_euler = (0, -ang, 0)
    pieza(largo, 0.86, 0.16, 0.08, tono("azulHondo"), riel, (largo / 2, 0, 0), 0.04)
    for lado in (-0.22, 0.22):
        pieza(largo, 0.09, 0.1, 0.04, tono("celesteClaro"), riel, (largo / 2, -0.12, lado), 0.02)
    for i in range(15):
        pieza(0.1, 0.66, 0.06, 0.03, tono("naranja"), riel, (0.3 + i * largo / 15.2, -0.09, 0), 0.02)
    for (x, z), color in (((6.1, 0.0), "rojo"), ((9.95, 5.55), "amarillo")):  # Las dos estaciones.
        g = grupo((x, -2.3, z))
        pieza(1.25, 0.9, 0.95, 0.08, tono(color), g, (0, 0, 0.45), 0.05)
        contorno([(-0.78, 0.88), (0.78, 0.88), (0.05, 1.32), (-0.05, 1.32)], 1.12, 0.04, tono("azulHondo")).parent = g
        for dx in (-0.32, 0.32):
            pieza(0.34, 0.4, 0.06, 0.06, luz(color, True), g, (dx, -0.49, 0.52), 0.015)
    # El muelle: un borde de tablas para apoyar la ciudad en el agua.
    pieza(31, 1.1, 1.2, 0.1, tono("azulHondo"), None, (0, -2.7, -0.62), 0.05)
    for i in range(30):
        pieza(0.96, 0.3, 1.4, 0.07, tono(("naranja", "amarillo", "naranjaClaro")[i % 3]), None, (-14.5 + i, -2.74, -0.0), 0.04)
    camara((0, -46, 5.2), (0, 0, 3.55), 66)
elif a.capa == "ascensor":
    pieza(1.5, 1.35, 1.0, 0.2, tono("rojo"), None, (0, 0, 1.75), 0.08)
    pieza(1.5, 0.3, 1.04, 0.1, tono("blanco"), None, (0, 0, 1.36), 0.05)
    pieza(1.7, 0.2, 1.14, 0.08, tono("amarillo"), None, (0, 0, 2.48), 0.05)
    for x in (-0.44, 0, 0.44):
        pieza(0.35, 0.5, 0.08, 0.07, luz(""), None, (x, -0.5, 1.92), 0.02)
    for x in (-0.45, 0.45):
        cilindro(0.17, 0.2, tono("azulHondo"), None, (x, -0.3, 0.98), bisel=0.05)
    camara((0, -12.6, 3.0), (0, 0, 1.72), 150)
else:
    casco = [(-1.75, 1.0), (-1.3, 0.1), (1.15, 0.1), (1.85, 1.12), (0.9, 0.95)]
    contorno(casco[::-1], 0.95, 0.14, tono("rojo" if a.capa == "bote" else "azul"))
    contorno([(-1.72, 0.98), (-1.6, 0.74), (1.7, 0.86), (1.86, 1.12), (0.9, 0.96)][::-1], 1.02, 0.06, tono("blanco"))
    if a.capa == "bote":
        pieza(1.15, 0.85, 0.7, 0.12, tono("amarillo"), None, (-0.35, 0, 1.4), 0.05)
        pieza(1.35, 0.16, 0.86, 0.07, tono("azulHondo"), None, (-0.35, 0, 1.87), 0.04)
        for x in (-0.65, -0.1):
            pieza(0.34, 0.36, 0.06, 0.08, luz(""), None, (x, -0.36, 1.45), 0.02)
        cilindro(0.045, 1.0, tono("blanco"), None, (0.75, 0, 1.45), (math.pi / 2, 0, 0), 0.015)
        contorno([(0.78, 1.95), (1.35, 1.75), (0.78, 1.55)][::-1], 0.05, 0.015, tono("verde"))
    else:
        cilindro(0.05, 2.9, tono("blanco"), None, (0.1, 0, 2.3), (math.pi / 2, 0, 0), 0.02)
        contorno([(0.2, 1.2), (1.5, 1.25), (0.2, 3.65)], 0.08, 0.03, tono("amarillo"))
        contorno([(0.02, 1.2), (0.02, 3.3), (-1.25, 1.3)], 0.08, 0.03, tono("naranja"))
    camara((0, -12.6, 2.6), (0, 0, 1.72 if a.capa == "bote" else 1.95), 110 if a.capa == "bote" else 100)

render(a.salida)
