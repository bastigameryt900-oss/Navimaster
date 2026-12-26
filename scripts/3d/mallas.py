"""Los juguetes que la web dibuja en vivo con WebGL: las mismas formas de las escenas, con menos puntos.

    python mallas.py --salida ../../web/publico/3d

juguetes.bin.gz   por vértice, 16 bytes: posición (3 × int16), parte y material (2 × uint8), normal (3 × int8), hueco (uint8)
                  y color (4 × uint8). Detrás de todos los vértices van los índices (uint16).
juguetes.json     dónde empieza cada juguete, cuánto mide y el pivote de cada parte que se mueve sola.
"""

import gzip
import json

import estudio
import piezas
from piezas import *

from mathutils.bvhtree import BVHTree  # Existe desde que se carga bpy.

a = argumentos(salida="")

# Se dibujan enteros en cada cuadro: basta con pocos puntos, salvo en los que se ven grandes.
FINO = {"bots": (10, 3), "telefono": (9, 2)}
detalle = [5, 2]
estudio_contorno, estudio_rect, estudio_esfera = estudio.contorno, estudio.rect_redondo, estudio.esfera


def contorno(puntos, fondo, bisel=0.06, mat=None, nombre="forma", agujeros=(), resolucion=2):
    return estudio_contorno(puntos, fondo, bisel, mat, nombre, agujeros, detalle[1])


def rect_redondo(ancho, alto, r, n=5, cx=0.0, cz=0.0):
    return estudio_rect(ancho, alto, r, detalle[0], cx, cz)


def esfera(r=1.0, mat=None, pos=(0, 0, 0), lados=0):
    return estudio_esfera(r, mat, pos, 28)


def cilindro(r, alto, mat, padre=None, pos=(0, 0, 0), giro=(0, 0, 0), bisel=0.05):
    ob = contorno([(r * math.cos(TAU * i / 32), r * math.sin(TAU * i / 32)) for i in range(32)], alto, min(bisel, alto / 2 - 0.002), mat)
    ob.parent, ob.location, ob.rotation_euler = padre, pos, giro
    return ob


for f in (contorno, rect_redondo, esfera, cilindro):
    setattr(piezas, f.__name__, f)

PLASTICO, LUZ, VISOR, PANTALLA = range(4)


def tono(nombre, color=None, tipo=PLASTICO):
    m = bpy.data.materials.get(nombre)
    if not m:
        m = material(nombre, color or C[nombre])
        m["tipo"], m["hex"] = tipo, color or C[nombre]
    return m


def parte(nombre, pos, padre):
    """Algo que se mueve por su cuenta alrededor de ese punto."""
    g = grupo(pos, padre)
    g["parte"] = nombre
    return g


# ---------- Los juguetes: de frente a la cámara, con el origen en su centro ----------
def bots(g):
    cuerpo, ojos, antena, chispa = robot((0, 0, -0.1), g, tono("blanco"))
    for o in ojos:
        bpy.data.objects.remove(o)  # Los dibuja el sombreador: así miran, pestañean y se alegran.
    antena["parte"] = "antena"
    for m, hexa, tipo in (("noche", "#0a0e3a", VISOR), ("naranja", C["naranja"], PLASTICO), ("luz", C["amarillo"], LUZ)):
        bpy.data.materials[m]["tipo"], bpy.data.materials[m]["hex"] = tipo, hexa


def web(g):
    pieza(3.9, 3.0, 0.42, 0.34, tono("blanco"), g, bisel=0.12)
    pieza(3.9, 0.56, 0.48, 0.26, tono("azulHondo"), g, (0, -0.02, 1.24), 0.1)
    for x, c in ((-1.6, "rojo"), (-1.3, "amarillo"), (-1.0, "verde")):
        bola(0.1, tono(c), g, (x, -0.27, 1.24))
    pieza(3.36, 0.9, 0.3, 0.18, tono("azul"), g, (0, -0.24, 0.38), 0.07)
    pieza(1.3, 0.18, 0.1, 0.08, tono("blanco"), g, (-0.8, -0.42, 0.52), 0.03)
    pieza(0.85, 0.18, 0.1, 0.08, tono("amarillo"), g, (-1.02, -0.42, 0.24), 0.03)
    pieza(1.6, 0.92, 0.3, 0.18, tono("amarillo"), g, (-0.88, -0.24, -0.7), 0.07)
    bloque = parte("bloque", (0.86, -0.24, -0.7), g)
    pieza(1.6, 0.92, 0.3, 0.18, tono("rojo"), bloque, bisel=0.07)
    cursor = parte("cursor", (1.0, -0.62, -0.62), g)
    flecha = contorno([(0, 0), (0, -1.0), (0.24, -0.78), (0.4, -1.14), (0.58, -1.05), (0.42, -0.7), (0.74, -0.68)], 0.24, 0.06, tono("naranja"))
    flecha.parent = cursor
    flecha.scale = [1.25] * 3


def apps(g):
    pieza(2.5, 4.0, 0.46, 0.52, tono("blanco"), g, bisel=0.13)
    pieza(2.22, 3.7, 0.1, 0.42, tono("azulHondo"), g, (0, -0.22, 0), 0.04)
    pieza(0.56, 0.13, 0.08, 0.06, tono("blanco"), g, (0, -0.28, 1.6), 0.02)
    fila = parte("fila", (0, -0.34, 0), g)
    colores = ("rojo", "verde", "amarillo", "azul", "naranja", "celeste", "amarillo", "rojo", "blanco", "celeste")
    for i, c in enumerate(colores):
        pieza(0.56, 0.56, 0.2, 0.17, tono(c), fila, ((i % 3 - 1) * 0.68, 0, 1.0 - 0.72 * (i // 3)), 0.06)
    icono = parte("icono", (0.86, -0.78, -1.12), g)
    pieza(1.6, 1.6, 0.46, 0.48, tono("naranja"), icono, bisel=0.13)
    letra = contorno(silueta_a(1 / 64, 6), 0.2, 0.05, tono("blanco"))
    letra.parent, letra.location = icono, (0, -0.28, -0.56)
    bola(0.25, tono("amarillo"), icono, (0, -0.3, -0.3))


def reels(g):
    pieza(2.2, 4.0, 0.46, 0.5, tono("azulHondo"), g, bisel=0.13)
    pieza(1.94, 3.72, 0.1, 0.4, tono("rojo"), g, (0, -0.22, 0), 0.04)
    cilindro(0.62, 0.2, tono("blanco"), g, (0, -0.33, 0.2), bisel=0.07)
    triangulo(0.36, 0.14, tono("rojo"), g, (-0.0, -0.46, 0.2), bisel=0.05)
    pieza(1.44, 0.14, 0.1, 0.065, tono("naranjaClaro"), g, (0, -0.3, -1.42), 0.03)
    pieza(0.8, 0.15, 0.14, 0.07, tono("amarillo"), g, (-0.32, -0.33, -1.42), 0.03)
    late = parte("corazon", (1.12, -0.5, -0.86), g)
    cilindro(0.6, 0.26, tono("amarillo"), late, bisel=0.09)
    c = corazon(0.36, 0.16, tono("rojo"), late, 0.05)
    c.location = (0, -0.18, 0)


def video(g):
    pieza(3.9, 2.5, 0.44, 0.36, tono("blanco"), g, (0, 0, 0.62), 0.13)
    pieza(3.5, 2.1, 0.12, 0.22, tono("verdeHondo"), g, (0, -0.2, 0.62), 0.04)
    cilindro(0.66, 0.2, tono("amarillo"), g, (0, -0.32, 0.62), bisel=0.07)
    triangulo(0.38, 0.14, tono("azulHondo"), g, (0, -0.45, 0.62), bisel=0.05)
    pieza(4.1, 0.94, 0.5, 0.24, tono("azulHondo"), g, (0, -0.05, -1.4), 0.12)
    x = -1.84
    for ancho, c in ((0.86, "rojo"), (0.56, "celeste"), (1.12, "amarillo"), (0.4, "naranja"), (0.62, "verde")):
        pieza(ancho - 0.07, 0.54, 0.2, 0.12, tono(c), g, (x + ancho / 2, -0.34, -1.4), 0.05)
        x += ancho
    aguja = parte("aguja", (0, -0.5, -1.4), g)
    pieza(0.1, 1.06, 0.1, 0.045, tono("blanco"), aguja, bisel=0.03)
    bola(0.15, tono("blanco"), aguja, (0, 0, 0.56))


def medida(g):
    cubo = parte("cubo", (-0.98, 0, -1.7), g)
    pieza(1.7, 1.7, 1.7, 0.3, tono("azul"), cubo, (0, 0, 0.85), 0.2)
    rollo = parte("cilindro", (0.98, 0, -1.7), g)
    cilindro(0.86, 1.7, tono("rojo"), rollo, (0, 0, 0.85), (math.pi / 2, 0, 0), 0.17)
    arriba = parte("triangulo", (-0.42, 0, 0.0), g)
    triangulo(1.24, 1.3, tono("verde"), arriba, (0, 0, 0.86), bisel=0.16).rotation_euler = (0, -math.pi / 2, 0)
    pelota = parte("pelota", (1.0, 0, 0.0), g)
    bola(0.6, tono("amarillo"), pelota, (0, 0, 0.62))


def telefono(g):
    pieza(2.78, 5.86, 0.42, 0.46, tono("blanco"), g, bisel=0.12)
    pieza(2.6, 5.68, 0.1, 0.4, tono("noche"), g, (0, -0.2, 0), 0.03)
    lamina(2.46, 2.46 * 2110 / 975, 0.33, tono("pantalla", "#2a46f0", PANTALLA), g, (0, -0.252, 0))
    for z, alto in ((1.5, 0.5), (0.75, 0.8)):
        pieza(0.12, alto, 0.16, 0.05, tono("celesteClaro"), g, (1.42, 0, z), 0.04)


JUGUETES = (bots, web, apps, reels, video, medida, telefono)


# ---------- A números ----------
def huecos(arbol, sitios, normales, lejos):
    """Cuánto cielo ve cada punto: oscurece los rincones donde se juntan las piezas."""
    azar = np.random.default_rng(7)
    u, v = azar.random(40), azar.random(40)
    r, f = np.sqrt(u), TAU * v
    rayos = np.stack([r * np.cos(f), r * np.sin(f), np.sqrt(1 - u)], 1)
    salida, hechos = [], {}
    for p, n in zip(sitios, normales):
        clave = (*np.round(p, 3), *np.round(n, 1))
        if clave not in hechos:
            n = Vector(n)
            t = n.orthogonal().normalized()
            b = n.cross(t)
            tapado = 0.0
            for x, y, z in rayos:
                _, _, _, d = arbol.ray_cast(Vector(p) + n * 0.012, t * x + b * y + n * z, lejos)
                tapado += 0 if d is None else 1 - d / lejos
            hechos[clave] = 1 - tapado / len(rayos)
        salida.append(hechos[clave])
    return salida


def exportar(cual):
    escena(64, 64, 1)
    detalle[:] = FINO.get(cual.__name__, (5, 2))
    g = grupo()
    g["parte"] = "todo"
    cual(g)
    objetos = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    for o in objetos:  # Las caras grandes mandan sobre las normales de su borde: así se ven planas y sin manchas.
        m = o.modifiers.new("caras", "WEIGHTED_NORMAL")
        m.mode, m.weight, m.keep_sharp = "FACE_AREA", 100, True
    bpy.context.view_layer.update()
    mira = bpy.context.evaluated_depsgraph_get()
    partes, verts, caras, bruto = ["todo"], [], [], []
    pivotes = {"todo": (0.0, 0.0, 0.0)}
    for o in objetos:
        d = o.evaluated_get(mira)
        malla = d.to_mesh()
        malla.calc_loop_triangles()
        m = o.matrix_world
        rota = m.to_3x3().inverted().transposed()
        base = len(verts)
        verts += [m @ v.co for v in malla.vertices]
        caras += [[base + malla.loops[i].vertex_index for i in t.loops] for t in malla.loop_triangles]
        dueno = o
        while "parte" not in dueno:
            dueno = dueno.parent
        nombre = dueno["parte"]
        if nombre not in partes:
            partes.append(nombre)
            pivotes[nombre] = tuple(dueno.matrix_world.translation)
        mat = o.data.materials[0]
        color = [int(mat["hex"][i : i + 2], 16) for i in (1, 3, 5)]
        for t in malla.loop_triangles:
            for i in t.loops:
                p = m @ malla.vertices[malla.loops[i].vertex_index].co
                n = (rota @ malla.corner_normals[i].vector).normalized()
                bruto.append((tuple(p), tuple(n), partes.index(nombre), int(mat["tipo"]), color))
        d.to_mesh_clear()
    arbol = BVHTree.FromPolygons(verts, caras)
    talla = max(max(abs(c) for c in v) for v in verts)
    cielo = huecos(arbol, [b[0] for b in bruto], [b[1] for b in bruto], talla * 0.5)
    vertices, indices, vistos = bytearray(), [], {}
    for (p, n, numero, tipo, color), h in zip(bruto, cielo):
        q = [x - y for x, y in zip(p, pivotes[partes[numero]])]
        # De Blender (z arriba, y al fondo) a WebGL (y arriba, z hacia quien mira).
        dato = struct_pack([q[0], q[2], -q[1]], talla, numero, tipo, [n[0], n[2], -n[1]], h, color)
        if dato not in vistos:
            vistos[dato] = len(vistos)
            vertices += dato
        indices.append(vistos[dato])
    ficha = {"vertices": len(vistos), "indices": len(indices), "talla": round(talla, 4), "partes": {k: [round(v, 4) for v in (pivotes[k][0], pivotes[k][2], -pivotes[k][1])] for k in partes}}
    return ficha, bytes(vertices), indices


def struct_pack(p, talla, numero, tipo, n, h, color):
    import struct

    return struct.pack("<3h2B3b5B", *(round(c / talla * 32767) for c in p), numero, tipo, *(round(c * 127) for c in n), round(max(0.0, min(1.0, h)) * 255), *color, 255)


vertices, indices, fichas = b"", b"", {}
for cual in JUGUETES:
    ficha, v, i = exportar(cual)
    fichas[cual.__name__] = {"desdeV": len(vertices) // 16, "desdeI": len(indices) // 2, **ficha}
    vertices += v
    indices += np.array(i, "<u2").tobytes()
    print(cual.__name__, ficha["vertices"], "vértices,", ficha["indices"] // 3, "triángulos")
os.makedirs(a.salida, exist_ok=True)
with open(os.path.join(a.salida, "juguetes.bin.gz"), "wb") as archivo:
    archivo.write(gzip.compress(vertices + indices, 9, mtime=0))
with open(os.path.join(a.salida, "juguetes.json"), "w") as archivo:
    json.dump({"bytesV": len(vertices), "juguetes": fichas}, archivo, separators=(",", ":"))
print(round(os.path.getsize(os.path.join(a.salida, "juguetes.bin.gz")) / 1024), "KB")
