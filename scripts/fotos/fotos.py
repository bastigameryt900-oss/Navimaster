"""Las fotos: un set por producto.
  python scripts/fotos/fotos.py --foto video --artes <carpeta> --letras <carpeta> --salida <carpeta> [--ancho 1440] [--muestras 48]
Deja <salida>/<foto>.exr (luz lineal), <foto>-mascara.png (silueta del producto) y <foto>-prueba.jpg.
"""

import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import taller  # noqa: E402
from envases import *  # noqa: E402,F403
import piezas  # noqa: E402  (taller agrega su carpeta)
from revelar import revelar  # noqa: E402


def video():
    set_papel("verde", 3.4, 2.2)
    sol((-3.0, -4.2, 4.6), 1.22)
    cielo(0.22, 0.35)
    carton((-4, -3, 3.5), (0, 0, 1), 2.2, 4, 2.2)
    carton((4.5, -2, 2), (0, 0, 1), 1.2, 4, 0.9)
    video_funda(pos=(-0.42, 0.55, 0), giro=(0, 0, G(16)))
    video_cinta(pos=(0.30, -0.30, 0.0), giro=(G(-13), 0, G(-9)))
    camara_foto((0.13, 0.1, 0.84), 6.5, 9, -4, 85, (0.3, -0.45, 0.6), 11)


def web():
    p = set_papel("amarillo", 4.6, 2.6)
    sol((-3.4, -2.3, 4.4), 1.3)
    lavado(p, (0, -5, 2.0), 0.22)
    cielo(0.28, 0.4)
    carton((-3, 4, 7), (0, 0, 0.5), 5, 2.5, 1.6)
    web_tapa(pos=(0.10, 1.12, 0), giro=(0, 0, G(-7)))
    web_kit(pos=(-0.05, -0.35, 0), giro=(0, 0, G(6)))
    camara_foto((0.03, 0.1, 0.64), 9.3, 38, 0, 85, (0, -0.2, 0.5), 14)


def apps():
    set_papel("celeste", 14, 3)
    sol((-2.6, 2.4, 4.4), 1.12)
    cielo(0.28, 0.4)
    carton((-2, 5, 6), (0, 0, 0), 5, 2, 2.6)
    carton((5, 0, 5), (0, 0, 0), 1.5, 5, 0.9)
    apps_tapa(pos=(0.50, 0.50, 0), giro=(0, 0, G(12)))
    apps_caja(pos=(-0.20, -0.16, 0.25), giro=(0, 0, G(-9)))
    mordido("corazon", "rojo", "blanco", pos=(0.96, -1.20, 0), giro=(0, 0, G(-15)), tam=0.36, alto=0.185, lado=205)
    camara_foto((0.10, 0.13, 0.1), 9.5, 66, 0, 85, (0, 0, 0.4), 14)


def espiral(vueltas=2.62, alto=2.02, n=1200, giro=0.0):
    """El camino de la película: sale de la ranura del rollo, pasa por detrás y se levanta en remolino."""
    pts = []
    for i in range(n + 1):
        t = i / n
        v = vueltas * t  # Vueltas dadas.
        r = 0.18 + 0.44 * (1 - math.exp(-v / 0.16)) + 0.40 * (t ** 1.1) + 0.03 * math.sin(4.3 * t * TAU) * min(1, 4 * t)
        z = 0.235 + 0.50 * (1 - math.exp(-((v / 0.42) ** 2))) + (alto - 0.50) * max(0.0, t - 0.06) / 0.94 + 0.03 * math.sin(3.3 * t * TAU) * min(1, 4 * t)
        a = giro + TAU * v
        pts.append((r * math.cos(a) + 0.08 * t, r * math.sin(a), 0.30 + z))
    return pts


def reels():
    p = set_papel("rojo", 4.4, 2.4)
    sol((-3.6, 2.0, 4.2), 1.2)
    lavado(p, (0.5, -5, 1.6), 0.50)
    cielo(0.30, 0.4)
    carton((-4, -3, 3), (0, 0, 1), 2, 4, 2.0)
    cilindro(1.34, 0.30, cartulina("#fbf7ef", "podio", 0.7), None, (0, 0, 0.15), (math.pi / 2, 0, 0), 0.02)
    reels_rollo(pos=(0, 0, 0.30), giro=G(24))
    reels_caja(pos=(-0.68, -0.56, 0.30), giro=(0, 0, G(25)))
    cinta(espiral(giro=G(24)), 0.35, pelicula(), largo_imagen=3.99, pasos=1)
    camara_foto((0.03, 0, 1.08), 8.7, 13, 0, 85, (0, -0.7, 1.0), 13)


def bots():
    set_papel("azul", 3.8, 2.2)
    sol((-3.0, -4.0, 4.4), 1.25)
    cielo(0.26, 0.4)
    carton((-4, -3, 3.5), (0, 0, 1), 2.2, 4, 2.4)
    carton((4.5, -2, 2), (0, 0, 1), 1.0, 4, 1.0)
    bots_caja(pos=(-0.42, 0.72, 0), giro=(0, 0, G(17)))
    bot(pos=(0.32, -0.55, 0), giro=(0, 0, G(-8)))
    camara_foto((0.08, 0, 0.72), 6.95, 7, -3, 85, (0.32, -0.4, 1.0), 16)


def medida():
    set_papel("naranja", 3.0, 1.8)
    sol((-3.8, -4.4, 3.6), 1.10)
    cielo(0.24, 0.35)
    carton((-4, -3, 3.5), (0, 0, 1), 2.2, 4, 2.0)
    blanco, canto = impreso("medida-cinta", 0.3, 0.3, relieve=0), plastico("#f3efe4", 0.4, nombre="canto-regla")
    a, largo = math.atan2(33.5, 66.0), 2.25
    g = grupo((0, 0, 0.125 + largo * math.cos(a)))
    regla(largo, blanco, canto, g, (0, -0.036, 0), a, 0.02)
    regla(largo, blanco, canto, g, (0, 0.0, 0), -a, 0.36)
    regla(largo, blanco, canto, g, (0, 0.037, 0), -a - G(4.2), 0.10)
    laton = metal("#d9a93f", 0.24, "remache")
    for d, k in ((0, 0), (1, 1), (1, -1)):
        cilindro(0.052, 0.16 if d == 0 else 0.11, laton, g, (-k * largo * math.sin(a), 0, -d * largo * math.cos(a)), bisel=0.014)
    idea = bola(0.33, impreso("medida-idea", 0.2, 0.5, relieve=0.02), None, (0.0, -0.10, 0.33))
    idea.rotation_euler = (G(-3), G(4), G(-94))
    camara_foto((0.04, 0, 1.00), 6.8, 7, -5, 85, (0, -0.1, 1.0), 11)


def grupo_vitrina():
    pared = papel("#131a5e", "pared")
    set_papel("noche", 1.17, 0.02, mat=pared)
    sol((-3.0, -5.0, 3.3), 1.22)
    cielo(0.46, 0.4)
    carton((-6, -8, 7), (0, 0, 4), 4, 6, 1.6)
    de_pie = lambda f, y, **k: lambda g, p: f(g, (p[0], y, p[2]), **k)  # noqa: E731
    filas = [
        (2.72, [(2.35, "rojo", "reels", de_pie(reels_exhibidor, 0.52)), (2.10, "azul", "bots", de_pie(bots_exhibido, 0.62, giro=(0, 0, G(6)))),
                (2.25, "naranja", "medida", lambda g, p: medida_colgada(g, (p[0], 0.42, p[2] + 0.42)))]),
        (3.02, [(2.78, "amarillo", "web", de_pie(web_cerrada, 0.52, giro=(0, 0, G(-3)))), (1.72, "celeste", "apps", lambda g, p: apps_parada(g, (p[0], 0.56, p[2]))),
                (2.20, "verde", "video", de_pie(video_fila, 0.55))]),
    ]
    g, total, alto = vitrina(filas, pos=(0, 0, 0.62))
    caja(total + 0.16, 1.25, 0.62, {"todas": cartulina("#fbfaf6", "zocalo", 0.4, 0.2)}, 0.01, None, (0, 0.58, 0))
    calca("zocalo", total + 0.13, (total + 0.13) * 280 / 3450, 0.004, None, (0, 0.58 - 0.625 - 0.0015, 0.31), rugosidad=0.4, barniz=0.3)
    c = grupo((0, 0.35, 0.62 + alto + 0.58), None)
    pieza(5.6, 1.06, 0.34, 0.08, cartulina(C["amarillo"], "caja-cartel", 0.4, 0.2), c, bisel=0.02)
    calca("cartel", 5.48, 0.96, 0.05, c, (0, -0.1712, 0), rugosidad=0.4, barniz=0.3)
    camara_foto((0, 0, 4.22), 18.1, 3, -4, 85, (0, 0.2, 4.2), 16)


FOTOS = {"web": web, "apps": apps, "reels": reels, "video": video, "bots": bots, "medida": medida, "grupo": grupo_vitrina}

if __name__ == "__main__":
    a = argumentos(foto="video", ancho=360, muestras=40, artes="", letras="", salida=".", mascara=1, exposicion=1.0, recorte="")
    taller.ARTES = a.artes
    tintes = os.path.join(os.path.dirname(os.path.abspath(__file__)), "papeles.json")
    if os.path.exists(tintes):
        taller.PAPELES.update(json.load(open(tintes)))
    piezas.FUENTES = a.letras
    os.makedirs(a.salida, exist_ok=True)
    for foto in a.foto.split(","):
        sala(a.ancho, a.muestras)
        FOTOS[foto]()
        ruta = os.path.join(os.path.abspath(a.salida), foto)
        if a.recorte:  # Solo un trozo, para mirar el detalle: x0,y0,x1,y1 de 0 a 1 desde arriba a la izquierda.
            x0, y0, x1, y1 = map(float, a.recorte.split(","))
            r = bpy.context.scene.render
            r.use_border = r.use_crop_to_border = True
            r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, 1 - y1, 1 - y0
            ruta += "-recorte"
        if a.mascara:
            disparar(ruta)
        else:
            render(ruta + ".exr", exr=True)
        revelar(leer_exr(ruta + ".exr")[..., :3], a.exposicion).save(ruta + "-prueba.jpg", quality=93)
        print("foto", foto, flush=True)
