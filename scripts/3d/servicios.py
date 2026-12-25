"""Un bucle 3D por servicio. Todo parte de lo mismo: crema, tinta y el sol del logo.

    python servicios.py --cual bots --salida /tmp/bots --cuadros 96
    python servicios.py --cual web --hoja /tmp/web.png       cuatro momentos en una hoja, para mirar
"""

from PIL import Image, ImageDraw

from estudio import *

a = argumentos(cual="bots", salida="", hoja="", lado=720, muestras=64, cuadros=96, desde=0, hasta=0, fuentes="", momentos="0,0.2,0.45,0.7")
TAU = math.tau
PROYECTOS = os.path.join(RAIZ, "public", "proyectos")
MUNDO = {"bots": TINTA, "web": SOL, "reels": "#efeae0", "video": TINTA, "medida": SOL}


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


# ---------- Piezas ----------
def grupo(pos=(0, 0, 0), padre=None):
    g = bpy.data.objects.new("grupo", None)
    bpy.context.scene.collection.objects.link(g)
    g.location = pos
    g.parent = padre
    return g


def pieza(ancho, alto, fondo, r, mat, padre=None, pos=(0, 0, 0), bisel=0.05):
    ob = contorno(rect_redondo(ancho, alto, r), fondo, min(bisel, fondo / 2 - 0.002), mat)
    ob.parent = padre
    ob.location = pos
    return ob


def lamina(ancho, alto, r, mat, padre=None, pos=(0, 0, 0)):
    """Placa sin grosor con la imagen del material encajada."""
    pts = rect_redondo(ancho, alto, r)
    malla = bpy.data.meshes.new("lamina")
    malla.from_pydata([(x, 0, z) for x, z in pts], [], [list(range(len(pts)))])
    uv = malla.uv_layers.new()
    for lazo in malla.loops:
        x, z = pts[lazo.vertex_index]
        uv.data[lazo.index].uv = (x / ancho + 0.5, z / alto + 0.5)
    ob = bpy.data.objects.new("lamina", malla)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    if ob.data.polygons[0].normal.y > 0:
        ob.data.flip_normals()
    ob.parent = padre
    ob.location = pos
    return ob


def bola(r, mat, padre=None, pos=(0, 0, 0)):
    ob = esfera(r, mat, (0, 0, 0), 64)
    ob.parent = padre
    ob.location = pos
    return ob


def cilindro(r, alto, mat, padre=None, pos=(0, 0, 0), giro=(0, 0, 0), bisel=0.05):
    pts = [(r * math.cos(TAU * i / 96), r * math.sin(TAU * i / 96)) for i in range(96)]
    ob = contorno(pts, alto, bisel, mat)  # El eje queda en y.
    ob.parent = padre
    ob.location = pos
    ob.rotation_euler = giro
    return ob


def media_luna(r, fondo, mat, padre=None, pos=(0, 0, 0), bisel=0.05):
    """El medio sol del logo."""
    pts = [(r * math.cos(math.pi * i / 48), r * math.sin(math.pi * i / 48)) for i in range(49)]
    ob = contorno(pts, fondo, min(bisel, fondo / 2 - 0.002), mat)
    ob.parent = padre
    ob.location = pos
    return ob


def triangulo(r, fondo, mat, padre=None, pos=(0, 0, 0), redondo=0.28, bisel=0.05):
    """Símbolo de reproducir, con las puntas redondeadas."""
    vert = [(r * math.cos(ang), r * math.sin(ang)) for ang in (0, TAU / 3, 2 * TAU / 3)]
    c, pts = redondo * r, []
    for i, ang in enumerate((0, TAU / 3, 2 * TAU / 3)):
        cx, cz = vert[i][0] * (1 - 2 * redondo), vert[i][1] * (1 - 2 * redondo)
        for k in range(17):
            b = ang - math.pi / 3 + 2 * math.pi / 3 * k / 16
            pts.append((cx + c * math.cos(b) * 1.0, cz + c * math.sin(b)))
    ob = contorno(pts, fondo, min(bisel, fondo / 2 - 0.002), mat)
    ob.parent = padre
    ob.location = pos
    return ob


def texto(frase, alto, mat, padre=None, pos=(0, 0, 0), fuente="archivo800.ttf", grosor=0.012):
    c = bpy.data.curves.new("texto", "FONT")
    c.body = frase
    c.font = bpy.data.fonts.load(os.path.join(a.fuentes, fuente), check_existing=True)
    c.size, c.extrude, c.align_x, c.align_y = alto, grosor, "CENTER", "CENTER"
    c.space_character = 0.97
    ob = bpy.data.objects.new("texto", c)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    ob.parent = padre
    ob.location = pos
    return ob


def juntar(nombre, *rutas):
    """Apila capturas en una sola tira vertical para poder desplazarla como una página."""
    ims = [Image.open(os.path.join(PROYECTOS, r)).convert("RGB") for r in rutas]
    tira = Image.new("RGB", (ims[0].width, sum(i.height for i in ims)))
    y = 0
    for i in ims:
        tira.paste(i, (0, y))
        y += i.height
    ruta = os.path.join(a.salida or os.path.dirname(a.hoja), f"_{nombre}.png")
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    tira.save(ruta)
    return ruta


def luces(mundo_hex, boveda=0.5, sol=0.5, giro=(0.55, 0.62, -1.0)):
    """El suelo se ve del color pedido aunque la escena lleve más o menos luz: no hay fondo que casar."""
    mundo("#ffffff", boveda, mundo_hex)
    d = bpy.data.lights.new("dia", "SUN")
    v = Vector(giro).normalized()
    d.energy, d.angle = sol * math.pi / -v.z, math.radians(24)
    ob = bpy.data.objects.new("dia", d)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = v.to_track_quat("-Z", "Y").to_euler()
    m = material("suelo", tuple(lineal(mundo_hex) / (boveda + sol)), 1.0)
    m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0
    suelo(m)


def encendido(nombre, color):
    """Se ve exactamente de su color, esté donde esté: es una fuente de luz."""
    m = material(nombre, "#000000", 1.0, emite=1.0)
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Emission Color"].default_value = (*lineal(color), 1)
    p.inputs["Specular IOR Level"].default_value = 0
    return m


def corazon(r, fondo, mat, padre=None, bisel=0.05):
    """Dos lóbulos y una punta redonda unidos por sus tangentes."""
    cx, cz, rl, pz, rp = 0.47 * r, 0.3 * r, 0.52 * r, -0.72 * r, 0.16 * r
    dx, dz = cx, cz - pz
    d = math.hypot(dx, dz)
    base = math.atan2(dz, dx) - math.pi / 2 + math.asin((rl - rp) / d)  # Normal de la tangente derecha.
    base -= 2 * math.asin((rl - rp) / d)
    pts = [(rp * math.cos(b), pz + rp * math.sin(b)) for b in np.linspace(-math.pi - base, base, 14)]
    fin = math.pi - math.acos(cx / rl)
    pts += [(cx + rl * math.cos(b), cz + rl * math.sin(b)) for b in np.linspace(base, fin, 40)]
    pts += [(-x, z) for x, z in pts[:13:-1]]
    ob = contorno(pts, fondo, min(bisel, fondo / 2 - 0.002), mat)
    ob.parent = padre
    return ob


# ---------- Escenas: cada una devuelve la función que la coloca en el momento t (0..1) ----------
def bots():
    luces(TINTA, 0.62, 0.62)
    crema, tinta, sol = material("crema", CREMA, 0.42, barniz=0.25), material("tinta", "#0c0b10", 0.16, barniz=0.6), material("sol", SOL, 0.4, barniz=0.3)
    luz = encendido("luz", SOL)
    cuerpo = grupo((0, 0, 1.62))
    # Cabeza: un globo de conversación.
    pieza(2.7, 2.0, 1.25, 0.72, crema, cuerpo, bisel=0.2)
    cola = contorno([(-0.95, -0.75), (-0.25, -0.75), (-0.98, -1.5), (-1.08, -1.46)], 0.62, 0.12, crema)
    cola.parent = cuerpo
    pieza(2.06, 1.24, 0.3, 0.5, tinta, cuerpo, (0, -0.56, 0.04), 0.1)
    ojos = [media_luna(0.27, 0.1, luz, cuerpo, (x, -0.73, -0.08), 0.03) for x in (-0.48, 0.48)]
    for x in (-1.45, 1.45):
        cilindro(0.34, 0.3, sol, cuerpo, (x, 0, 0), (0, 0, math.pi / 2), 0.08)
    antena = grupo((0, 0, 0.98), cuerpo)
    cilindro(0.05, 0.5, crema, antena, (0, 0, 0.22), (math.pi / 2, 0, 0), 0.02)
    chispa = bola(0.17, luz, antena, (0, 0, 0.55))
    punto((0, -1.3, 1.75), 0.3, 26, SOL)
    # Mensajes con los comandos del bot de demostración del sitio.
    globos = []
    for frase, pos, mat, tinte in (
        ("/servicios", (-1.2, -1.15, 3.5), sol, tinta),
        ("/precios", (1.62, -0.9, 3.3), crema, tinta),
        ("/contacto", (1.5, -1.5, 0.66), sol, tinta),
    ):
        g = grupo(pos)
        ancho = 0.42 + len(frase) * 0.155
        pieza(ancho, 0.58, 0.26, 0.29, mat, g, bisel=0.07)
        texto(frase, 0.34, tinte, g, (0, -0.135, -0.005))
        globos.append(g)

    def posar(t):
        cuerpo.location.z = 1.62 + 0.09 * onda(t, 1)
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

    camara((0, -12.6, 5.2), (0.08, 0, 1.93), 82)
    return posar


def web():
    luces(SOL, 0.5, 0.5)
    tinta, crema = material("tinta", "#0d0c11", 0.28, barniz=0.5), material("crema", CREMA, 0.4, barniz=0.2)
    m1, mapa1 = pantalla("ancha", juntar("ancha", "alpaso-portada-1440.webp", "alpaso-carta-1440.webp"), 0.92)
    m2, mapa2 = pantalla("movil", juntar("movil", "alpaso-portada-movil-480.webp", "alpaso-carta-movil-480.webp"), 0.92)
    for mapa in (mapa1, mapa2):
        mapa.inputs["Scale"].default_value = (1, 0.5, 1)
    ventana = grupo()
    pieza(4.3, 2.72, 0.2, 0.2, tinta, ventana, bisel=0.05)
    lamina(4.06, 2.54, 0.12, m1, ventana, (0, -0.104, 0))
    movil = grupo()
    pieza(1.3, 2.66, 0.22, 0.26, tinta, movil, bisel=0.07)
    lamina(1.16, 2.51, 0.2, m2, movil, (0, -0.1135, 0))
    # Cursor
    cursor = grupo()
    flecha = contorno([(0, 0), (0, -0.92), (0.22, -0.72), (0.37, -1.06), (0.54, -0.98), (0.39, -0.65), (0.68, -0.63)], 0.2, 0.05, crema)
    flecha.parent = cursor
    flecha.scale = (0.8, 0.8, 0.8)

    def posar(t):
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

    camara((0, -12.6, 4.6), (0.08, 0, 1.62), 74)
    return posar


def reels():
    luces("#efeae0", 0.52, 0.48)
    tinta, crema, sol = material("tinta", "#0d0c11", 0.26, barniz=0.5), material("crema", CREMA, 0.4, barniz=0.2), material("sol", SOL, 0.4, barniz=0.35)
    marco = grupo((0, 0, 2.05))
    marco.rotation_euler = (-0.06, 0, 0.3)
    # Teléfono hueco: los videos lo atraviesan de abajo arriba.
    borde = contorno(rect_redondo(1.98, 3.42, 0.36), 0.5, 0.09, tinta, agujeros=[rect_redondo(1.74, 3.18, 0.26)[::-1]])
    borde.parent = marco
    pieza(0.5, 0.11, 0.06, 0.055, tinta, marco, (0, -0.2, 1.45), 0.02)
    colores = [("#15141b", SOL), (SOL, "#15141b"), ("#ff7ab8", "#fdfcf9")]
    fichas = []
    for i, (fondo, dibujo) in enumerate(colores):
        g = grupo((0, 0, 0), marco)
        pieza(1.62, 3.0, 0.16, 0.2, material(f"f{i}", fondo, 0.42, barniz=0.2), g, bisel=0.05)
        d = material(f"d{i}", dibujo, 0.4, barniz=0.3)
        s = grupo((0, -0.1, 0), g)
        if i == 0:
            media_luna(0.52, 0.14, d, s, (0, 0, -0.2))
            for k in range(5):
                r = pieza(0.1, 0.3, 0.12, 0.05, d, s, bisel=0.03)
                ang = math.pi * (k + 0.5) / 5
                r.location = (0.8 * math.cos(ang), 0, -0.2 + 0.8 * math.sin(ang))
                r.rotation_euler = (0, math.pi / 2 - ang, 0)
        elif i == 1:
            k = contorno(silueta_a(1 / 66), 0.16, 0.05, d)
            k.parent = s
            k.location = (0, 0, -0.55)
            media_luna(0.25, 0.16, material("blanco", CREMA, 0.4), s, (0, 0, -0.55), 0.04)
        else:
            corazon(0.6, 0.18, d, s, 0.06)
        fichas.append((g, s))
    boton = grupo((0.98, -0.62, 1.02))
    cilindro(0.5, 0.26, sol, boton, bisel=0.08)
    triangulo(0.27, 0.12, tinta, boton, (0.03, -0.16, 0), bisel=0.03)

    def posar(t):
        # Tres pasadas por vuelta: deslizar, frenar y mirar.
        avance = sum(suave((t * 3 - i - 0.12) / 0.62) for i in range(3))
        for i, (g, s) in enumerate(fichas):
            p = (avance - i + 1.5) % 3 - 1.5  # -1.5 abajo, 0 dentro del teléfono, 1.5 arriba.
            g.location = (0, 0.02 + 0.5 * min(1, abs(p)) ** 1.5, p * 3.1)
            g.rotation_euler = (0.45 * p, 0, 0)
            e = max(0.001, 1 - suave((abs(p) - 0.5) / 0.46))
            g.scale = (e, e, e)
            s.scale = [1 + 0.13 * math.exp(-((p / 0.12) ** 2)) * onda(t, 3, 0.1)] * 3
        golpe = max(math.exp(-(((t * 3) % 1 - 0.06) / 0.05) ** 2), math.exp(-(((t * 3) % 1 - 1.06) / 0.05) ** 2))
        boton.scale = [1 - 0.16 * golpe] * 3
        boton.location.z = 1.02 + 0.06 * onda(t, 1)
        boton.rotation_euler = (-0.05, 0, 0.2 + 0.08 * onda(t, 1, 0.2))
        marco.rotation_euler = (-0.06, 0, 0.3 + 0.05 * onda(t, 1))

    camara((0, -13.2, 4.9), (0.12, 0, 1.98), 88)
    return posar


def video():
    luces(TINTA, 0.62, 0.62)
    tinta, crema, sol = material("tinta", "#0c0b10", 0.2, barniz=0.6), material("crema", CREMA, 0.42, barniz=0.2), material("sol", SOL, 0.4, barniz=0.35)
    gris, luz = material("gris", "#4a4756", 0.45, barniz=0.2), encendido("luz", SOL)
    monitor = grupo((0, 0.5, 2.35))
    monitor.rotation_euler = (-0.07, 0, -0.2)
    pieza(4.5, 2.62, 0.26, 0.3, crema, monitor, bisel=0.09)
    cielo = material("cielo", "#1d1b26", 0.5)
    pieza(4.14, 2.28, 0.08, 0.18, cielo, monitor, (0, -0.12, 0), 0.02)
    # Lo que se está editando: un amanecer. Asoma tras el horizonte según avanza el cabezal.
    astro = media_luna(0.62, 0.03, luz, monitor, (0, -0.18, -1.1), 0.01)
    pieza(4.14, 0.74, 0.09, 0.16, material("mar", "#2f2b3b", 0.45, barniz=0.3), monitor, (0, -0.21, -0.77), 0.02)
    rayos = []
    for k in range(7):
        ang = math.pi * (k + 0.5) / 7
        r = pieza(0.08, 0.26, 0.03, 0.04, luz, monitor, (0.92 * math.cos(ang), -0.18, -0.4 + 0.92 * math.sin(ang)), 0.01)
        r.rotation_euler = (0, math.pi / 2 - ang, 0)
        rayos.append(r)
    boton = grupo((0, -0.52, 0.02), monitor)
    pieza(1.34, 0.94, 0.3, 0.3, sol, boton, bisel=0.1)
    triangulo(0.31, 0.13, tinta, boton, (0.04, -0.19, 0), bisel=0.03)
    # Pista de edición
    pista = grupo((0, -1.55, 0.36))
    pista.rotation_euler = (-0.42, 0, -0.2)
    pieza(4.9, 0.98, 0.16, 0.2, material("base", "#211f29", 0.45, barniz=0.3), pista, (0, 0.1, 0), 0.05)
    cortes, x = [], -2.3
    for ancho, mat in ((1.02, crema), (0.62, gris), (1.34, sol), (0.5, gris), (0.9, crema)):
        cortes.append((pieza(ancho - 0.06, 0.6, 0.26, 0.12, mat, pista, (x + ancho / 2, -0.04, 0), 0.05), x + ancho / 2, ancho))
        x += ancho + 0.055
    cabezal = grupo((0, 0, 0), pista)
    # Por delante de los clips, también del que se levanta a su paso.
    pieza(0.07, 1.16, 0.1, 0.035, luz, cabezal, (0, -0.4, 0), 0.02)
    bola(0.13, luz, cabezal, (0, -0.4, 0.62))

    def posar(t):
        x = min(1.0, max(0.0, (t - 0.08) / 0.78))
        ida = 0.75 * x + 0.25 * suave(x)
        lx = -2.3 + 4.6 * ida * (1 - tramo(t, 0.93, 1.0))
        cabezal.location.x = lx
        for ob, cx, ancho in cortes:
            cerca = max(0.0, 1 - abs(lx - cx) / (ancho / 2 + 0.2))
            ob.location.y = -0.04 - 0.15 * suave(cerca * 1.8)
            ob.scale.z = 1 + 0.08 * suave(cerca * 1.8)
        astro.location.z = -1.08 + 0.68 * tramo(lx, -2.2, -0.3)
        for k, r in enumerate(rayos):
            r.scale = [max(0.001, rebote(lx, -0.45 + 0.16 * k, 0.55) if lx > -0.45 + 0.16 * k else 0)] * 3
        # Se toca el botón, desaparece mientras corre el video y vuelve al final.
        toca = math.exp(-(((t - 0.05) / 0.022) ** 2))
        hay = 1 - tramo(t, 0.055, 0.13) + max(0, rebote(t, 0.86, 0.12)) * (t > 0.86)
        boton.scale = [max(0.001, hay * (1 - 0.14 * toca))] * 3
        boton.location.y = -0.52 + 0.12 * toca
        monitor.location.z = 2.35 + 0.06 * onda(t, 1)
        monitor.rotation_euler.z = -0.2 + 0.04 * onda(t, 1, 0.1)
        pista.location.z = 0.36 + 0.03 * onda(t, 1, 0.35)

    camara((0, -12.8, 5.4), (0, 0, 1.74), 76)
    return posar


def medida():
    luces(SOL, 0.5, 0.5)
    tinta, crema, brillo = material("tinta", "#100f15", 0.3, barniz=0.5), material("crema", CREMA, 0.42, barniz=0.25), material("rosa", "#ff8a2a", 0.4, barniz=0.3)
    # Las piezas de la A: dos patas, y el sol en crema.
    e = 1 / 21
    r = 8 * e
    pie, punta = np.array([-33.5 * e, 8 * e]), np.array([0, 74 * e])
    largo = np.linalg.norm(punta - pie)
    ang = math.atan2(punta[0] - pie[0], punta[1] - pie[1])
    patas = []
    for s in (-1, 1):
        g = grupo()
        pieza(2 * r, largo + 2 * r, 0.9 if s < 0 else 0.84, r - 0.001, tinta, g, bisel=0.09)
        patas.append((g, s))
    astro = bola(16.5 * e, crema)
    sueltas = [
        (pieza(0.72, 0.72, 0.72, 0.16, crema, bisel=0.12), (-2.0, -0.6, 0.4), (-2.35, -0.3, 2.5), (0.6, 0.5, 1.2)),
        (cilindro(0.38, 0.6, brillo, bisel=0.1), (2.05, -0.9, 0.38), (2.3, -0.5, 2.75), (1.1, 0.3, 0.7)),
        (bola(0.33, tinta), (1.35, -1.75, 0.33), (1.25, -1.3, 0.75), (0, 0, 0)),
        (triangulo(0.42, 0.36, crema, bisel=0.1), (-1.45, -1.7, 0.27), (-1.3, -1.35, 0.95), (0.4, 1.3, 0.6)),
    ]

    def posar(t):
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

    camara((0, -12.8, 5.2), (0, 0, 1.6), 70)
    return posar


def principal():
    s = escena(a.lado, a.lado, a.muestras)
    s.cycles.adaptive_threshold = 0.02
    posar = {"bots": bots, "web": web, "reels": reels, "video": video, "medida": medida}[a.cual]()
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
