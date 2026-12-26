"""Los objetos sueltos de la web, sin fondo: los pasos del proceso, los compromisos, la pregunta, la bola y los gajos.

    python objetos.py --cual cohete --salida cohete.png --fuentes carpeta-con-anybody.ttf
    python objetos.py --hoja todos.png --lado 240 --muestras 12        todos en una lámina, para mirar

Los de los servicios salen de sus propias escenas: servicios.py --suelta.
"""

from PIL import Image

import piezas
from piezas import *

a = argumentos(cual="", salida="", hoja="", lado=640, muestras=72, fuentes="", sobre="")
piezas.FUENTES, piezas.SUELTAS = a.fuentes, True


# ---------- Formas que solo se usan aquí ----------
def torno(perfil, mat, padre=None, pos=(0, 0, 0), lados=72):
    """Da vueltas a un perfil (radio, altura) alrededor del eje vertical."""
    puntos = [(r * math.cos(TAU * i / lados), r * math.sin(TAU * i / lados), z) for r, z in perfil for i in range(lados)]
    caras = [(j * lados + i, j * lados + (i + 1) % lados, (j + 1) * lados + (i + 1) % lados, (j + 1) * lados + i) for j in range(len(perfil) - 1) for i in range(lados)]
    malla = bpy.data.meshes.new("torno")
    malla.from_pydata(puntos, [], caras)
    ob = bpy.data.objects.new("torno", malla)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
    malla.set_sharp_from_angle(angle=math.radians(38))
    ob.parent = padre
    ob.location = pos
    return ob


def tubo(puntos, grosor, mat, padre=None, pos=(0, 0, 0)):
    """Un tubo que pasa por esos puntos."""
    c = bpy.data.curves.new("tubo", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = "3D", grosor, 8, True
    s = c.splines.new("POLY")
    s.points.add(len(puntos) - 1)
    for p, q in zip(s.points, puntos):
        p.co = (*q, 1)
    s.use_smooth = True
    ob = bpy.data.objects.new("tubo", c)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    ob.parent = padre
    ob.location = pos
    return ob


def visto(tam, mat, padre, pos=(0, 0, 0), fondo=0.12):
    """La marca de «listo»: dos barras de puntas redondas."""
    g = grupo(pos, padre)
    grueso = 0.26 * tam
    vx, vz = -0.14 * tam, -0.3 * tam
    for largo, ang, lado in ((0.56 * tam, math.radians(45), -1), (1.02 * tam, math.radians(-50), 1)):
        b = pieza(largo + grueso, grueso, fondo, grueso / 2 - 0.001, mat, g, bisel=min(0.03, fondo / 3))
        b.location = (vx + lado * math.cos(ang) * largo / 2, 0, vz + abs(math.sin(ang)) * largo / 2)
        b.rotation_euler = (0, ang, 0)
    return g


def insignia(r, padre, pos, color="verde"):
    """Un sello redondo con su marca."""
    g = grupo(pos, padre)
    cilindro(r, 0.24, tono(color), g, bisel=0.07)
    visto(r * 1.1, tono("blanco"), g, (0, -0.15, 0.02 * r))
    return g


def cola(puntos, fondo, mat, padre):
    ob = contorno(puntos, fondo, 0.1, mat)
    ob.parent = padre
    return ob


def tono(nombre):
    return bpy.data.materials.get(nombre) or material(nombre, C[nombre], 0.4, barniz=0.3)


def tinta():
    return bpy.data.materials.get("tinta") or material("tinta", NOCHE, 0.26, barniz=0.5)


# ---------- Los pasos ----------
def conversar():
    """Paso 1: tu idea sale de la conversación."""
    g = grupo((-0.1, 0, 1.75))
    g.rotation_euler = (-0.05, 0, 0.3)
    globo = grupo((-0.25, 0, -0.2), g)
    pieza(3.3, 2.15, 0.8, 0.7, tono("blanco"), globo, bisel=0.16)
    cola([(-1.2, -0.8), (-0.45, -0.8), (-1.32, -1.62), (-1.42, -1.56)], 0.46, tono("blanco"), globo)
    for x, c in ((-0.85, "rojo"), (0, "naranja"), (0.85, "azul")):
        bola(0.27, tono(c), globo, (x, -0.42, 0))
    # La idea: una bombilla.
    foco = grupo((1.45, -0.35, 1.45), g)
    foco.rotation_euler = (0, 0.32, 0)
    vidrio = material("vidrio", C["amarillo"], 0.3, barniz=0.5, emite=0.35)
    perfil = [(0.001, 0.86), (0.2, 0.84), (0.42, 0.74), (0.6, 0.55), (0.68, 0.28), (0.64, 0.02), (0.5, -0.24), (0.36, -0.44), (0.3, -0.6)]
    torno(perfil, vidrio, foco)
    for i in range(3):
        cilindro(0.31 - 0.03 * i, 0.13, tinta(), foco, (0, 0, -0.68 - 0.15 * i), (math.pi / 2, 0, 0), 0.04)
    for ang in (-1.05, -0.5, 0.05, 0.6, 1.15):
        r = pieza(0.13, 0.34, 0.13, 0.06, tono("amarillo"), foco, (1.1 * math.sin(ang), 0, 0.28 + 1.1 * math.cos(ang)), 0.04)
        r.rotation_euler = (0, ang, 0)
    camara((0, -12.6, 4.4), (0.2, 0, 2.02), 76)


def definir():
    """Paso 2: la solución queda escrita, punto por punto."""
    g = grupo((0, 0, 1.9))
    g.rotation_euler = (-0.12, 0.06, 0.34)
    pieza(2.7, 3.5, 0.26, 0.34, tono("azul"), g, bisel=0.09)
    pieza(2.3, 2.95, 0.08, 0.16, tono("blanco"), g, (0, -0.16, -0.12), 0.03)
    pieza(1.16, 0.42, 0.34, 0.18, tinta(), g, (0, -0.2, 1.6), 0.07)
    cilindro(0.24, 0.3, tinta(), g, (0, -0.2, 1.82), bisel=0.07)
    for i, (color, largo) in enumerate((("rojo", 1.2), ("naranja", 0.95), ("verde", 1.1), ("celeste", 0.8))):
        z = 0.88 - 0.64 * i
        cilindro(0.21, 0.12, tono(color), g, (-0.78, -0.25, z), bisel=0.04)
        visto(0.25, tono("blanco"), g, (-0.78, -0.33, z), 0.06)
        pieza(largo, 0.19, 0.09, 0.09, tono("celesteClaro"), g, (-0.38 + largo / 2, -0.23, z), 0.03)
    # Un lápiz.
    lapiz = grupo((1.55, -0.75, -0.35), g)
    lapiz.rotation_euler = (0, 0.5, 0)
    cilindro(0.2, 2.1, tono("amarillo"), lapiz, (0, 0, 0.3), (math.pi / 2, 0, 0), 0.03)
    cilindro(0.205, 0.2, tono("celesteClaro"), lapiz, (0, 0, 1.42), (math.pi / 2, 0, 0), 0.03)
    cilindro(0.2, 0.36, tono("rojo"), lapiz, (0, 0, 1.66), (math.pi / 2, 0, 0), 0.09)
    torno([(0.2, -0.74), (0.075, -1.12)], tono("naranjaClaro"), lapiz)
    torno([(0.078, -1.11), (0.04, -1.24), (0.001, -1.27)], tinta(), lapiz)
    camara((0, -12.6, 4.4), (0.2, 0, 1.85), 84)


def construir():
    """Paso 3: bloques que arman una página, y el cursor que pone el último."""
    g = grupo((0, 0, 1.75))
    g.rotation_euler = (-0.1, 0, -0.32)
    pieza(3.9, 3.0, 0.3, 0.3, tono("blanco"), g, bisel=0.09)
    pieza(3.9, 0.52, 0.34, 0.24, tinta(), g, (0, -0.02, 1.24), 0.08)
    for x, c in ((-1.62, "rojo"), (-1.34, "amarillo"), (-1.06, "verde")):
        bola(0.095, tono(c), g, (x, -0.2, 1.24))
    pieza(3.42, 0.86, 0.34, 0.16, tono("azul"), g, (0, -0.2, 0.42), 0.06)
    pieza(1.62, 0.95, 0.34, 0.16, tono("amarillo"), g, (-0.9, -0.2, -0.62), 0.06)
    pieza(1.24, 0.17, 0.1, 0.08, tono("blanco"), g, (-0.86, -0.4, 0.55), 0.03)
    pieza(0.8, 0.17, 0.1, 0.08, tono("celeste"), g, (-1.08, -0.4, 0.27), 0.03)
    # El bloque que falta, ya casi en su sitio.
    suelto = grupo((1.18, -1.0, -0.5), g)
    suelto.rotation_euler = (0.05, 0.2, 0.14)
    pieza(1.62, 0.95, 0.34, 0.16, tono("rojo"), suelto, bisel=0.06)
    flecha = contorno([(0, 0), (0, -0.92), (0.22, -0.72), (0.37, -1.06), (0.54, -0.98), (0.39, -0.65), (0.68, -0.63)], 0.22, 0.05, tono("naranja"))
    flecha.parent = suelto
    flecha.location = (0.12, -0.42, 0.06)
    flecha.scale = [1.05] * 3
    camara((0, -12.6, 4.4), (0.12, 0, 1.68), 84)


def entregar():
    """Paso 4: despega."""
    g = grupo((0.1, 0, 2.0))
    g.rotation_euler = (0.1, 0.42, 0.2)
    cuerpo = [(0.001, 1.95), (0.16, 1.86), (0.36, 1.62), (0.54, 1.28), (0.68, 0.82), (0.75, 0.3), (0.74, -0.25), (0.66, -0.72), (0.52, -1.05)]
    corte = 4
    torno([(r * 1.015, z) for r, z in cuerpo[: corte + 1]], tono("rojo"), g)
    torno(cuerpo[corte:], tono("blanco"), g)
    torno([(0.7, 0.86), (0.735, 0.8), (0.75, 0.7), (0.71, 0.66)], tinta(), g)
    torno([(0.52, -1.02), (0.5, -1.12), (0.36, -1.14), (0.42, -1.36), (0.001, -1.3)], tinta(), g)
    cilindro(0.4, 0.2, tono("azul"), g, (0, -0.68, 0.18), bisel=0.07)
    cilindro(0.27, 0.12, material("ojo", C["celeste"], 0.12, barniz=0.8, emite=0.25), g, (0, -0.76, 0.18), bisel=0.05)
    for i in range(3):
        eje = grupo((0, 0, 0), g)
        eje.rotation_euler = (0, 0, TAU * i / 3 - math.pi / 2 + 0.62)
        aleta = contorno([(0.52, -0.08), (0.98, -0.52), (1.16, -1.36), (0.92, -1.36), (0.5, -0.98)], 0.2, 0.07, tono("naranja"))
        aleta.parent = eje
    fuego = grupo((0, 0, -1.32), g)
    torno([(0.36, 0.02), (0.44, -0.24), (0.36, -0.62), (0.16, -1.02), (0.001, -1.24)], encendido("llama", C["naranja"]), fuego)
    torno([(0.24, -0.0), (0.3, -0.2), (0.22, -0.46), (0.001, -0.74)], encendido("centro", C["amarillo"]), fuego, (0, -0.2, 0))
    punto((-0.4, -0.6, 0.2), 0.4, 40, C["naranja"])
    for x, z, r, c in ((-1.45, -1.35, 0.17, "amarillo"), (-0.55, -2.15, 0.13, "celeste"), (-1.75, -0.45, 0.11, "verde"), (1.5, 1.2, 0.13, "amarillo"), (-1.0, 1.35, 0.1, "blanco")):
        bola(r, tono(c), None, (x + 0.1, -0.4, z + 2.1))
    camara((0, -12.6, 4.4), (-0.02, 0, 1.78), 82)


# ---------- Los compromisos ----------
def precio():
    """El precio, confirmado."""
    g = grupo((0, 0, 1.8))
    g.rotation_euler = (-0.06, -0.3, 0.3)
    r = 0.24
    pts = []
    for (x, z), (ini, fin) in (((1.25, 0.76), (90, 0)), ((1.25, -0.76), (0, -90)), ((-0.85, -0.76), (-90, -142)), ((-1.62, 0), (218, 142)), ((-0.85, 0.76), (142, 90))):
        pts += [(x + r * math.cos(math.radians(b)), z + r * math.sin(math.radians(b))) for b in np.linspace(ini, fin, 12)]
    hoyo = [(-1.18 + 0.2 * math.cos(TAU * i / 40), 0.2 * math.sin(TAU * i / 40)) for i in range(40)]
    ficha = contorno(pts[::-1], 0.42, 0.11, tono("amarillo"), agujeros=[hoyo[::-1]])
    ficha.parent = g
    signo = texto("$", 1.75, tinta(), g, (0.3, -0.24, 0.02), grosor=0.05)
    signo.data.bevel_depth = 0.03
    cinta = torno([(0.42 + 0.05 * math.cos(b), 0.05 * math.sin(b)) for b in np.linspace(0, TAU, 14)], tono("rojo"), g, (-1.55, -0.1, 0.0))
    cinta.rotation_euler = (0.25, 0.5, 0)
    insignia(0.56, g, (1.3, -0.42, -0.95))
    camara((0, -12.6, 4.4), (0.05, 0, 1.72), 88)


def boleta():
    """Sin cobros sorpresa: la cuenta clara."""
    g = grupo((0, 0, 1.85))
    g.rotation_euler = (-0.08, 0.08, 0.3)
    w, h = 1.15, 1.72
    pts = [(-w, h), (w, h)]
    pts += [(w - 2 * w * i / 8, -h - (0.0 if i % 2 == 0 else -0.24)) for i in range(9)]
    papel = contorno([(x, z) for x, z in pts][::-1], 0.2, 0.05, tono("blanco"))
    papel.parent = g
    pieza(2.8, 0.5, 0.56, 0.24, tinta(), g, (0, 0.02, h), 0.1)
    for i, (color, largo) in enumerate((("azul", 0.95), ("naranja", 0.72), ("celeste", 0.85))):
        z = 0.98 - 0.46 * i
        pieza(largo, 0.19, 0.1, 0.09, tono(color), g, (-0.86 + largo / 2, -0.14, z), 0.03)
        pieza(0.42, 0.19, 0.1, 0.09, tono("celesteClaro"), g, (0.65, -0.14, z), 0.03)
    pieza(1.86, 0.06, 0.06, 0.028, tinta(), g, (0, -0.13, -0.32), 0.02)
    pieza(1.86, 0.5, 0.18, 0.2, tono("verde"), g, (0, -0.18, -0.78), 0.06)
    visto(0.34, tono("blanco"), g, (-0.6, -0.32, -0.78), 0.08)
    pieza(0.74, 0.17, 0.08, 0.08, tono("blanco"), g, (0.42, -0.3, -0.78), 0.03)
    moneda = grupo((1.35, -0.55, -1.05), g)
    moneda.rotation_euler = (0.1, 0.2, 0.35)
    cilindro(0.52, 0.2, tono("amarillo"), moneda, bisel=0.06)
    signo = texto("$", 0.66, tinta(), moneda, (0, -0.12, 0), grosor=0.02)
    signo.data.bevel_depth = 0.012
    camara((0, -12.6, 4.4), (0.12, 0, 1.78), 86)


def calendario():
    """Todo definido desde el inicio."""
    g = grupo((0, 0, 1.75))
    g.rotation_euler = (-0.1, 0, -0.32)
    pieza(3.2, 3.0, 0.4, 0.36, tono("blanco"), g, bisel=0.11)
    pieza(3.2, 0.82, 0.46, 0.34, tono("rojo"), g, (0, -0.02, 1.1), 0.12)
    for x in (-0.86, 0.86):
        pieza(0.24, 0.72, 0.24, 0.11, tinta(), g, (x, -0.2, 1.52), 0.06)
    colores = ("azul", "celeste", "amarillo", "naranja", "verde", "azulHondo", "celeste", "rojo", "amarillo", "azul", "naranja", "verde")
    for i, c in enumerate(colores):
        x, z = -1.08 + 0.72 * (i % 4), 0.32 - 0.66 * (i // 4)
        pieza(0.56, 0.5, 0.2, 0.13, tono(c), g, (x, -0.24, z), 0.05)
    insignia(0.58, g, (1.45, -0.6, -1.1))
    camara((0, -12.6, 4.4), (0.06, 0, 1.76), 86)


def carpeta():
    """Tu material sigue siendo tuyo."""
    g = grupo((0, 0, 1.7))
    g.rotation_euler = (-0.1, 0, 0.32)
    atras = contorno([(-1.75, -1.2), (1.75, -1.2), (1.75, 1.05), (0.1, 1.05), (-0.2, 1.38), (-1.75, 1.38)], 0.2, 0.09, tono("naranja"))
    atras.parent = g
    atras.location = (0, 0.32, 0)
    # Una foto: tu paisaje.
    foto = grupo((0.35, 0.04, 0.72), g)
    foto.rotation_euler = (0, 0.16, 0)
    pieza(2.0, 1.7, 0.12, 0.14, tono("blanco"), foto, bisel=0.04)
    pieza(1.72, 1.4, 0.06, 0.08, tono("celeste"), foto, (0, -0.06, 0), 0.02)
    cilindro(0.24, 0.08, tono("amarillo"), foto, (0.42, -0.1, 0.32), bisel=0.02)
    adelante = contorno(rect_redondo(3.5, 1.9, 0.22), 0.24, 0.1, tono("amarillo"))
    adelante.parent = g
    adelante.location = (0, -0.34, -0.3)
    adelante.rotation_euler = (0.16, 0, 0)
    # Con llave: es tuyo.
    candado = grupo((0.95, -0.85, -0.65), g)
    pieza(1.06, 0.9, 0.44, 0.24, tono("azul"), candado, bisel=0.12)
    arco = [(0.3 * math.cos(b), 0, 0.62 + 0.3 * math.sin(b)) for b in np.linspace(0, math.pi, 28)]
    tubo([(0.3, 0, 0.3), *arco, (-0.3, 0, 0.3)], 0.095, tono("celesteClaro"), candado)
    cilindro(0.13, 0.12, tinta(), candado, (0, -0.24, 0.06), bisel=0.03)
    pieza(0.11, 0.3, 0.1, 0.05, tinta(), candado, (0, -0.24, -0.12), 0.03)
    camara((0, -12.6, 4.4), (0.06, 0, 1.72), 86)


# ---------- Otras ----------
def pregunta():
    """Un «?» sin su punto: el punto es la bola, que la web mueve aparte."""
    g = grupo((0, 0, 1.8))
    g.rotation_euler = (-0.06, 0, 0.3)
    t = texto("?", 5.6, tono("rojo"), g, grosor=0.42)
    t.data.bevel_depth, t.data.bevel_resolution, t.data.offset = 0.07, 5, -0.05
    bpy.context.view_layer.update()
    malla = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(t)
    # Se queda solo el gancho: fuera la isla de abajo.
    import bmesh

    b = bmesh.new()
    b.from_mesh(malla)
    alto = [v.co.y for v in b.verts]
    corte = min(alto) + (max(alto) - min(alto)) * 0.27
    bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.y < corte], context="VERTS")
    b.to_mesh(malla)
    ob = bpy.data.objects.new("gancho", malla)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    ob.parent = g
    camara((0, -12.6, 4.4), (0, 0, 2.35), 92)


def pelota():
    """La bola amarilla de la marca."""
    bola(1.0, material("bola", C["amarillo"], 0.34, barniz=0.45, emite=0.12), None, (0, 0, 1.75))
    camara((0, -12.6, 4.4), (0, 0, 1.75), 190)


SUELTOS = (("rojo", (0.95, 0.5, 0.35)), ("amarillo", (0.7, -0.6, 0.9)), ("azul", (1.1, 0.35, -0.6)), ("celeste", (0.75, -0.75, -0.35)), ("naranja", (0.9, 0.85, 0.2)), ("verde", (1.15, -0.4, 0.5)))


def trozo(i):
    """Un gajo suelto, volando."""
    color, giros = SUELTOS[i]
    ob = gajo(1.3, 2.05, math.pi / 14, 0.26, tono(color))
    ob.data.transform(Matrix.Translation((0, -0.375, -0.13)))
    ob.location = (0, 0, 1.75)
    ob.rotation_euler = giros
    camara((0, -12.6, 4.4), (0, 0, 1.75), 330)


OBJETOS = {f.__name__: f for f in (conversar, definir, construir, entregar, precio, boleta, calendario, carpeta, pregunta, pelota)}
OBJETOS |= {f"gajo-{SUELTOS[i][0]}": (lambda i=i: trozo(i)) for i in range(len(SUELTOS))}
# Lo que rebota por debajo: la luz de la sección donde va cada uno.
AZULADA, DORADA = "#8ea2ff", "#ffe08a"
SOBRE = {"precio": AZULADA, "boleta": AZULADA, "calendario": AZULADA, "carpeta": AZULADA, "pregunta": BLANCO}


def hacer(cual, salida):
    escena(a.lado, a.lado, a.muestras, True).cycles.adaptive_threshold = 0.02
    luces(a.sobre or SOBRE.get(cual, DORADA), 0.6, 0.62)
    OBJETOS[cual]()
    render(salida)


if a.hoja:
    todos = a.cual.split(",") if a.cual else list(OBJETOS)
    col = min(5, len(todos))
    lamina_ = Image.new("RGB", (a.lado * col, a.lado * -(-len(todos) // col)), "#7f8fb0")
    for i, cual in enumerate(todos):
        hacer(cual, a.hoja + ".tmp.png")
        im = Image.open(a.hoja + ".tmp.png").convert("RGBA")
        lamina_.paste(im, (i % col * a.lado, i // col * a.lado), im)
    lamina_.save(a.hoja)
    os.remove(a.hoja + ".tmp.png")
else:
    hacer(a.cual, a.salida)
