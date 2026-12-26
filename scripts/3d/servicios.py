"""Un bucle 3D por servicio: el producto al centro de un anillo de gajos que hace la ola, cada uno sobre su color.

    python servicios.py --cual bots --salida /tmp/bots --cuadros 96
    python servicios.py --cual web --hoja /tmp/web.png       cuatro momentos en una hoja, para mirar
    python servicios.py --cual web --suelta 0.12 --salida web.png    solo el producto en ese momento, sin fondo
"""

from PIL import Image, ImageDraw

import piezas
from piezas import *

a = argumentos(cual="bots", salida="", hoja="", lado=720, muestras=64, cuadros=96, desde=0, hasta=0, fuentes="", momentos="0,0.2,0.45,0.7", suelta=-1.0)
piezas.FUENTES, piezas.SUELTAS = a.fuentes, a.suelta >= 0
PROYECTOS = os.path.join(RAIZ, "public", "proyectos")
if piezas.SUELTAS:  # Van sobre cualquier color: les rebota una luz neutra.
    luces = lambda _, boveda, sol: piezas.luces("#e3e8ff", boveda, sol)


# ---------- Tiempo ----------
def suave(x):
    x = min(1.0, max(0.0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def tramo(t, ini, fin):
    """0 antes de `ini`, 1 después de `fin`, con entrada y salida suaves."""
    return suave((t - ini) / (fin - ini))


def rebote(t, ini, dura=0.18, fuerza=1.6):
    """Como `tramo`, pero se pasa un poco y vuelve."""
    x = min(1.0, max(0.0, (t - ini) / dura)) - 1
    return 1 + (fuerza + 1) * x**3 + fuerza * x**2


def onda(t, veces=1, fase=0.0):
    return math.sin(TAU * (t * veces + fase))


def juntar(nombre, *rutas):
    """Apila capturas en una sola tira vertical para poder desplazarla como una página."""
    ims = [Image.open(os.path.join(PROYECTOS, r)).convert("RGB") for r in rutas]
    tira = Image.new("RGB", (ims[0].width, sum(i.height for i in ims)))
    y = 0
    for i in ims:
        tira.paste(i, (0, y))
        y += i.height
    ruta = os.path.join(os.path.dirname(a.salida) if piezas.SUELTAS else a.salida or os.path.dirname(a.hoja), f"_{nombre}.png")
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    tira.save(ruta)
    return ruta


# ---------- Escenas: cada una devuelve la función que la coloca en el momento t (0..1) ----------
def bots():
    luces(C["azul"], 0.62, 0.62)
    ola = corona(C["azul"])
    cuerpo, ojos, antena, chispa = robot((0, 0, 1.62))
    punto((0, -1.3, 1.75), 0.3, 26, C["amarillo"])
    blanco, noche = material("blanco", BLANCO, 0.42, barniz=0.25), material("noche", "#080b30", 0.16, barniz=0.6)
    amarillo, celeste = (material(n, C[n], 0.4, barniz=0.3) for n in ("amarillo", "celeste"))
    # Mensajes con los comandos del bot de demostración del sitio.
    globos = []
    for frase, pos, mat, tinte in (
        ("/servicios", (-1.2, -1.15, 3.5), amarillo, noche),
        ("/precios", (1.62, -0.9, 3.3), blanco, noche),
        ("/contacto", (1.5, -1.5, 0.92), celeste, noche),
    ):
        g = grupo(pos)
        ancho = 0.42 + len(frase) * 0.155
        pieza(ancho, 0.58, 0.26, 0.29, mat, g, bisel=0.07)
        texto(frase, 0.34, tinte, g, (0, -0.135, -0.005))
        globos.append(g)

    def posar(t):
        ola(t)
        cuerpo.location.z = 1.72 + 0.09 * onda(t, 1)
        cuerpo.rotation_euler = (0.05 * onda(t, 1, 0.1), 0.035 * onda(t, 1, 0.3), 0.34 * onda(t, 1, 0.02))
        antena.rotation_euler = (0, 0.16 * onda(t, 2, 0.1), 0)
        chispa.scale = [1 + 0.12 * onda(t, 4)] * 3
        cierra = max(math.exp(-(((t - c) / 0.022) ** 2)) for c in (0.3, 0.37, 0.82))
        for o in ojos:
            o.scale = (1 + 0.12 * cierra, 1, max(0.12, 1 - 0.92 * cierra))
            o.location.x = (-0.48 if o is ojos[0] else 0.48) + 0.12 * onda(t, 1, 0.02)
        for i, g in enumerate(globos):
            e = max(0.001, rebote(t, 0.08 + i * 0.17) * (1 - tramo(t, 0.86, 0.97)))
            g.scale = (e, e, e)
            g.rotation_euler = (0, 0.05 * onda(t, 1, i * 0.3), (-0.22 if g.location.x < 0 else 0.22) + 0.05 * onda(t, 1, i * 0.2))

    camara((0, -12.6, 5.2), (0.08, 0, 1.72), 76)
    return posar


def web():
    luces(C["amarillo"], 0.5, 0.5)
    ola = corona(C["amarillo"])
    azul, noche, blanco = material("azul", C["azul"], 0.3, barniz=0.5), material("noche", NOCHE, 0.28, barniz=0.5), material("blanco", BLANCO, 0.4, barniz=0.2)
    m1, mapa1 = pantalla("ancha", juntar("ancha", "alpaso-portada-1440.webp", "alpaso-carta-1440.webp"), 0.92)
    m2, mapa2 = pantalla("movil", juntar("movil", "alpaso-portada-movil-480.webp", "alpaso-carta-movil-480.webp"), 0.92)
    for mapa in (mapa1, mapa2):
        mapa.inputs["Scale"].default_value = (1, 0.5, 1)
    ventana = grupo()
    pieza(4.3, 2.72, 0.2, 0.2, azul, ventana, bisel=0.05)
    lamina(4.06, 2.54, 0.12, m1, ventana, (0, -0.104, 0))
    movil = grupo()
    pieza(1.3, 2.66, 0.22, 0.26, noche, movil, bisel=0.07)
    lamina(1.16, 2.51, 0.2, m2, movil, (0, -0.1135, 0))
    # Cursor
    cursor = grupo()
    flecha = contorno([(0, 0), (0, -0.92), (0.22, -0.72), (0.37, -1.06), (0.54, -0.98), (0.39, -0.65), (0.68, -0.63)], 0.2, 0.05, blanco)
    flecha.parent = cursor
    flecha.scale = (0.8, 0.8, 0.8)

    def posar(t):
        ola(t)
        baja = tramo(t, 0.22, 0.42) - tramo(t, 0.76, 0.96)
        mapa1.inputs["Location"].default_value[1] = 0.5 - 0.5 * baja
        baja2 = tramo(t, 0.28, 0.5) - tramo(t, 0.8, 0.99)
        mapa2.inputs["Location"].default_value[1] = 0.5 - 0.5 * baja2
        ventana.location = (-0.42, 0.55, 1.95 + 0.07 * onda(t, 1))
        ventana.rotation_euler = (-0.1, 0.0, 0.3 + 0.035 * onda(t, 1, 0.2))
        movil.location = (1.42, -0.95, 1.55 + 0.1 * onda(t, 1, 0.3))
        movil.rotation_euler = (-0.08, 0, -0.24 + 0.05 * onda(t, 1, 0.45))
        # El cursor va al botón, lo toca y se aparta.
        va = tramo(t, 0.02, 0.17) - tramo(t, 0.5, 0.7)
        toca = math.exp(-(((t - 0.2) / 0.025) ** 2))
        cursor.location = (-0.5 - 0.95 * va, -1.25 + 0.16 * toca - 0.25 * (1 - va), 0.85 + 0.85 * va - 0.04 * toca)
        cursor.rotation_euler = (-0.1, 0.12 - 0.1 * va, 0.3)
        flecha.scale = [0.8 * (1 - 0.14 * toca)] * 3

    camara((0, -12.6, 4.6), (0.08, 0, 1.5), 73)
    return posar


def apps():
    """Una app se instala: su ícono vuela hasta el hueco que la espera y los demás hacen la ola."""
    luces(C["celeste"], 0.52, 0.52)
    ola = corona(C["celeste"])
    noche, blanco = material("noche", NOCHE, 0.24, barniz=0.55), material("blanco", BLANCO, 0.4, barniz=0.25)
    amarillo, rojo, verde, azul, naranja = (material(n, C[n], 0.4, barniz=0.35) for n in ("amarillo", "rojo", "verde", "azul", "naranja"))
    marco = grupo((-0.34, 0.3, 2.12))
    pieza(2.24, 3.86, 0.32, 0.42, blanco, marco, bisel=0.1)
    pieza(2.02, 3.62, 0.08, 0.34, noche, marco, (0, -0.15, 0), 0.02)
    pieza(0.52, 0.12, 0.06, 0.055, blanco, marco, (0, -0.2, 1.62), 0.02)
    # Las que ya estaban. Falta una: la tuya.
    HUECO = (0, 1)
    iconos = []

    def signo(cual, mat, g):
        s = grupo((0, -0.14, 0), g)
        if cual == "corazon":
            corazon(0.19, 0.07, mat, s, 0.02)
        elif cual == "play":
            triangulo(0.17, 0.07, mat, s, (0.02, 0, 0), bisel=0.02)
        elif cual == "globo":
            pieza(0.32, 0.23, 0.07, 0.1, mat, s, (0, 0, 0.03), 0.02)
            cola = contorno([(-0.1, -0.06), (0.02, -0.06), (-0.11, -0.17)], 0.06, 0.012, mat)
            cola.parent = s
        elif cual == "barras":
            for i, alto in enumerate((0.13, 0.22, 0.31)):
                pieza(0.075, alto, 0.07, 0.034, mat, s, (-0.105 + 0.105 * i, 0, -0.15 + alto / 2), 0.02)
        elif cual == "reloj":
            cilindro(0.155, 0.06, mat, s, bisel=0.02)
        elif cual == "lineas":
            for i, largo in enumerate((0.3, 0.3, 0.18)):
                pieza(largo, 0.06, 0.06, 0.028, mat, s, (-0.15 + largo / 2, 0, 0.1 - 0.1 * i), 0.015)
        elif cual == "sol":
            bola(0.12, mat, s)

    plan = [
        [(rojo, "corazon", blanco), (verde, "globo", blanco), (amarillo, "sol", rojo)],
        [(azul, "play", blanco), None, (naranja, "barras", blanco)],
        [(blanco, "lineas", azul), (amarillo, "reloj", noche), (rojo, "play", amarillo)],
        [(naranja, "globo", noche), (azul, "sol", amarillo), (verde, "corazon", amarillo)],
    ]
    sitio = lambda c, f: ((c - 1) * 0.63, -0.26, 1.06 - 0.68 * f)
    for f, fila in enumerate(plan):
        for c, ficha in enumerate(fila):
            if not ficha:
                continue
            g = grupo(sitio(c, f), marco)
            pieza(0.52, 0.52, 0.2, 0.16, ficha[0], g, bisel=0.05)
            signo(ficha[1], ficha[2], g)
            iconos.append((g, math.hypot(c - 1, f - 1)))
    # La app nueva: el ícono del estudio, con su aviso.
    nueva = grupo((0, 0, 0), marco)
    pieza(1.3, 1.3, 0.42, 0.4, blanco, nueva, bisel=0.12)
    a_ = contorno(silueta_a(1 / 78), 0.16, 0.05, noche)
    a_.parent = nueva
    a_.location = (0, -0.27, -0.45)
    bola(0.2, amarillo, nueva, (0, -0.28, -0.25))
    aviso = grupo((0.56, -0.2, 0.56), nueva)
    cilindro(0.25, 0.2, rojo, aviso, bisel=0.07)
    lejos_, dentro = Vector((1.42, -1.55, -0.72)), Vector(sitio(1, 1))

    def posar(t):
        ola(t)
        va = tramo(t, 0.33, 0.47) * (1 - tramo(t, 0.79, 0.95))
        golpe = math.exp(-(((t - 0.475) / 0.03) ** 2))
        marco.location.z = 2.12 + 0.05 * onda(t, 1)
        marco.rotation_euler = (-0.08 + 0.07 * golpe, 0, -0.27 + 0.05 * onda(t, 1, 0.15))
        p = lejos_.lerp(dentro, va)
        arco = math.sin(math.pi * va)
        nueva.location = (p.x + 0.25 * arco, p.y - 0.35 * arco, p.z + 0.75 * arco + (1 - va) * 0.1 * onda(t, 1, 0.4))
        nueva.rotation_euler = ((1 - va) * 0.06 * onda(t, 1, 0.1), (1 - va) * -0.1 + arco * 0.5, (1 - va) * (0.3 + 0.1 * onda(t, 1, 0.3)))
        e = 1 - (1 - 0.4) * va
        nueva.scale = (e * (1 + 0.1 * golpe), e, e * (1 - 0.12 * golpe))
        # El aviso salta apenas queda instalada, y otra vez cuando está cerca.
        aviso.scale = [max(0.001, (rebote(t, 0.52, 0.12) if 0.52 < t < 0.8 else 0) + (rebote(t, 0.97, 0.03) if t > 0.97 else 1 if t < 0.3 else 1 - tramo(t, 0.3, 0.34)))] * 3
        for g, d in iconos:
            sube = math.exp(-(((t - 0.485 - d * 0.045) / 0.035) ** 2))
            g.location.y = -0.26 - 0.3 * sube
            g.scale = [1 + 0.16 * sube] * 3

    camara((0, -13.2, 4.9), (0.06, 0, 1.86), 76)
    return posar


def reels():
    luces(C["rojo"], 0.56, 0.56)
    ola = corona(C["rojo"])
    noche, amarillo = material("noche", NOCHE, 0.26, barniz=0.5), material("amarillo", C["amarillo"], 0.4, barniz=0.35)
    marco = grupo((0, 0, 2.05))
    marco.rotation_euler = (-0.06, 0, 0.3)
    # Teléfono hueco: los videos lo atraviesan de abajo arriba.
    borde = contorno(rect_redondo(1.98, 3.42, 0.36), 0.5, 0.09, noche, agujeros=[rect_redondo(1.74, 3.18, 0.26)[::-1]])
    borde.parent = marco
    pieza(0.5, 0.11, 0.06, 0.055, noche, marco, (0, -0.2, 1.45), 0.02)
    colores = [(C["azul"], C["amarillo"]), (C["amarillo"], NOCHE), (C["celeste"], BLANCO)]
    fichas = []
    for i, (fondo, dibujo) in enumerate(colores):
        g = grupo((0, 0, 0), marco)
        pieza(1.62, 3.0, 0.16, 0.2, material(f"f{i}", fondo, 0.42, barniz=0.2), g, bisel=0.05)
        d = material(f"d{i}", dibujo, 0.4, barniz=0.3)
        s = grupo((0, -0.1, 0), g)
        if i == 0:
            # Un anillo de gajos chico, de frente.
            for k in range(12):
                b = gajo(0.36, 0.72, math.pi / 12, 0.14, material(f"g{k}", [C["amarillo"], C["rojo"], C["celeste"], C["naranja"], BLANCO, C["verde"]][k % 6], 0.4, barniz=0.3), 0.025, 0.03, 0.03)
                b.data.transform(Matrix.Translation((0, 0.36, 0)))
                b.parent = s
                b.rotation_euler = (math.pi / 2, TAU * k / 12, 0)
        elif i == 1:
            k = contorno(silueta_a(1 / 66), 0.16, 0.05, d)
            k.parent = s
            k.location = (0, 0, -0.55)
            bola(0.25, material("roja", C["rojo"], 0.35, barniz=0.3), s, (0, 0, -0.3))
        else:
            corazon(0.6, 0.18, d, s, 0.06)
        fichas.append((g, s))
    boton = grupo((0.98, -0.62, 1.02))
    cilindro(0.5, 0.26, amarillo, boton, bisel=0.08)
    triangulo(0.27, 0.12, noche, boton, (0.03, -0.16, 0), bisel=0.03)

    def posar(t):
        ola(t)
        # Tres pasadas por vuelta: deslizar, frenar y mirar.
        avance = sum(suave((t * 3 - i - 0.12) / 0.62) for i in range(3))
        for i, (g, s) in enumerate(fichas):
            p = (avance - i + 1.5) % 3 - 1.5  # -1.5 abajo, 0 dentro del teléfono, 1.5 arriba.
            g.location = (0, 0.02 + 0.5 * min(1, abs(p)) ** 1.5, p * 3.1)
            g.rotation_euler = (0.45 * p, 0, 0)
            e = max(0.001, 1 - suave((abs(p) - 0.3) / 0.4))
            g.scale = (e, e, e)
            s.scale = [1 + 0.13 * math.exp(-((p / 0.12) ** 2)) * onda(t, 3, 0.1)] * 3
        golpe = max(math.exp(-(((t * 3) % 1 - 0.06) / 0.05) ** 2), math.exp(-(((t * 3) % 1 - 1.06) / 0.05) ** 2))
        boton.scale = [1 - 0.16 * golpe] * 3
        boton.location.z = 1.02 + 0.06 * onda(t, 1)
        boton.rotation_euler = (-0.05, 0, 0.2 + 0.08 * onda(t, 1, 0.2))
        marco.rotation_euler = (-0.06, 0, 0.3 + 0.05 * onda(t, 1))

    camara((0, -13.2, 4.9), (0.1, 0, 1.8), 76)
    return posar


def video():
    luces(C["verde"], 0.54, 0.54)
    ola = corona(C["verde"])
    noche, blanco = material("noche", NOCHE, 0.2, barniz=0.6), material("blanco", BLANCO, 0.42, barniz=0.2)
    amarillo, rojo, celeste, azul, naranja = (material(n, C[n], 0.4, barniz=0.35) for n in ("amarillo", "rojo", "celeste", "azul", "naranja"))
    luz = encendido("luz", BLANCO)
    monitor = grupo((0, 0.6, 2.72))
    monitor.rotation_euler = (-0.07, 0, -0.2)
    pieza(4.5, 2.62, 0.26, 0.3, blanco, monitor, bisel=0.09)
    pieza(4.14, 2.28, 0.08, 0.18, material("fondo", NOCHE, 0.5), monitor, (0, -0.12, 0), 0.02)
    # Lo que se está editando: un anillo de gajos que se arma según avanza el cabezal.
    trozos = []
    for k in range(16):
        color = ("amarillo", "rojo", "celeste", "naranja", "azul", "blanco", "verde", "rojo")[k % 8]
        ob = gajo(0.5, 0.98, math.pi / 16, 0.05, encendido(f"t{k}", C[color]), 0.015, 0.03, 0.035)
        eje = grupo((0, -0.17, 0), monitor)
        eje.rotation_euler = (math.pi / 2, TAU * k / 16, 0)
        ob.parent = eje
        trozos.append(ob)
    boton = grupo((0, -0.52, 0.02), monitor)
    pieza(1.34, 0.94, 0.3, 0.3, amarillo, boton, bisel=0.1)
    triangulo(0.31, 0.13, noche, boton, (0.04, -0.19, 0), bisel=0.03)
    # Pista de edición
    pista = grupo((0, -1.25, 1.02))
    pista.rotation_euler = (-0.42, 0, -0.2)
    pieza(4.9, 0.98, 0.16, 0.2, noche, pista, (0, 0.1, 0), 0.05)
    cortes, x = [], -2.3
    for ancho, mat in ((1.02, rojo), (0.62, celeste), (1.34, amarillo), (0.5, azul), (0.9, naranja)):
        cortes.append((pieza(ancho - 0.06, 0.6, 0.26, 0.12, mat, pista, (x + ancho / 2, -0.04, 0), 0.05), x + ancho / 2, ancho))
        x += ancho + 0.055
    cabezal = grupo((0, 0, 0), pista)
    # Por delante de los clips, también del que se levanta a su paso.
    pieza(0.07, 1.16, 0.1, 0.035, luz, cabezal, (0, -0.4, 0), 0.02)
    bola(0.13, luz, cabezal, (0, -0.4, 0.62))

    def posar(t):
        ola(t, 0.3)
        x = min(1.0, max(0.0, (t - 0.08) / 0.78))
        ida = 0.75 * x + 0.25 * suave(x)
        lx = -2.3 + 4.6 * ida * (1 - tramo(t, 0.93, 1.0))
        cabezal.location.x = lx
        for ob, cx, ancho in cortes:
            cerca = max(0.0, 1 - abs(lx - cx) / (ancho / 2 + 0.2))
            ob.location.y = -0.04 - 0.15 * suave(cerca * 1.8)
            ob.scale.z = 1 + 0.08 * suave(cerca * 1.8)
        for k, ob in enumerate(trozos):
            sale = -1.95 + 0.22 * k
            e = max(0.001, rebote(lx, sale, 0.5)) if lx > sale else 0.001
            ob.scale = (e, e, 1)
            ob.location = (0, 0.5, 0)
        # Se toca el botón, desaparece mientras corre el video y vuelve al final.
        toca = math.exp(-(((t - 0.05) / 0.022) ** 2))
        hay = 1 - tramo(t, 0.055, 0.13) + max(0, rebote(t, 0.86, 0.12)) * (t > 0.86)
        boton.scale = [max(0.001, hay * (1 - 0.14 * toca))] * 3
        boton.location.y = -0.52 + 0.12 * toca
        monitor.location.z = 2.72 + 0.06 * onda(t, 1)
        monitor.rotation_euler.z = -0.2 + 0.04 * onda(t, 1, 0.1)
        pista.location.z = 1.02 + 0.03 * onda(t, 1, 0.35)

    camara((0, -12.8, 5.4), (0, 0, 1.78), 74)
    return posar


def medida():
    luces(C["naranja"], 0.54, 0.54)
    ola = corona(C["naranja"])
    noche = material("noche", NOCHE, 0.3, barniz=0.5)
    blanco, amarillo, rojo, celeste, verde = (material(n, C[n], 0.4, barniz=0.3) for n in ("blanco", "amarillo", "rojo", "celeste", "verde"))
    # Las piezas de la A: dos patas y la bola.
    e = 1 / 21
    r = 8 * e
    pie, punta = np.array([-33.5 * e, 8 * e]), np.array([0, 74 * e])
    largo = np.linalg.norm(punta - pie)
    ang = math.atan2(punta[0] - pie[0], punta[1] - pie[1])
    patas = []
    for s in (-1, 1):
        g = grupo()
        pieza(2 * r, largo + 2 * r, 0.9 if s < 0 else 0.84, r - 0.001, blanco, g, bisel=0.09)
        patas.append((g, s))
    astro = bola(16.5 * e, amarillo, pos=(0, 0, 16.5 * e))
    sueltas = [
        (pieza(0.72, 0.72, 0.72, 0.16, celeste, bisel=0.12), (-2.0, -0.6, 0.4), (-2.35, -0.3, 2.5), (0.6, 0.5, 1.2)),
        (cilindro(0.38, 0.6, rojo, bisel=0.1), (2.05, -0.9, 0.38), (2.3, -0.5, 2.75), (1.1, 0.3, 0.7)),
        (bola(0.33, noche), (1.35, -1.75, 0.33), (1.25, -1.3, 0.75), (0, 0, 0)),
        (triangulo(0.42, 0.36, verde, bisel=0.1), (-1.45, -1.7, 0.27), (-1.3, -1.35, 0.95), (0.4, 1.3, 0.6)),
    ]

    def posar(t):
        ola(t)
        junta = rebote(t, 0.12, 0.3, 1.15) if t < 0.72 else 1 - tramo(t, 0.76, 0.97)
        lejos = 1 - junta
        for g, s in patas:
            medio = (pie + punta) / 2
            g.location = (s * (medio[0] * -1) + s * 0.62 * lejos, 0.35 * s * lejos, medio[1] + 0.55 * lejos + 0.05 * lejos * onda(t, 1))
            g.rotation_euler = (0.5 * lejos * s, -s * ang + s * 0.85 * lejos, 0.6 * lejos)
        sube = rebote(t, 0.36, 0.2, 2.0) if t < 0.72 else 1 - tramo(t, 0.72, 0.84)
        astro.scale = [max(0.001, sube)] * 3
        for i, (ob, reposo, aire, giro) in enumerate(sueltas):
            cae = tramo(t, 0.26 + i * 0.04, 0.46 + i * 0.04) - tramo(t, 0.74, 0.98)
            v = 1 - cae
            ob.location = [reposo[k] + (aire[k] - reposo[k]) * v for k in range(3)]
            ob.location.z += 0.08 * v * onda(t, 1, i * 0.25)
            ob.rotation_euler = [giro[k] * v + (math.pi / 2 if i == 1 and k == 0 else 0) * 1.0 for k in range(3)]

    camara((0, -12.8, 5.2), (0, 0, 1.6), 71)
    return posar


def principal():
    s = escena(a.lado, a.lado, a.muestras, piezas.SUELTAS)
    s.cycles.adaptive_threshold = 0.02
    posar = {"bots": bots, "web": web, "apps": apps, "reels": reels, "video": video, "medida": medida}[a.cual]()
    if piezas.SUELTAS:
        posar(a.suelta)
        return render(a.salida)
    if a.hoja:
        ims = []
        for t in a.momentos.split(","):
            posar(float(t))
            render(a.hoja + ".tmp.png")
            ims.append(np.asarray(Image.open(a.hoja + ".tmp.png").convert("RGB")))
        Image.fromarray(np.concatenate(ims, 1)).save(a.hoja)
        os.remove(a.hoja + ".tmp.png")
        return
    os.makedirs(a.salida, exist_ok=True)
    for f in range(a.desde, a.hasta or a.cuadros):
        ruta = os.path.join(a.salida, f"{f:04}.png")
        if not os.path.exists(ruta):
            posar(f / a.cuadros)
            render(ruta)


principal()
