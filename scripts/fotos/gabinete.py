"""La caja de emergencia de «En caso de…»: el letrero, el vidrio que se rompe y el envase que espera adentro.

  python scripts/fotos/gabinete.py --que gabinete --envase web --artes <carpeta> --salida <carpeta> [--ancho 1950] [--muestras 64]

«--que» es una de estas tomas:
  gabinete   la caja colgada en la pared con un envase adentro (o «roto», vacía y con los restos del vidrio en el marco)
  astillas   el vidrio que salta hacia la cámara, cuadro por cuadro
  martillo   el martillo que toma vuelo, golpea y se va
  bot        el robot fuera de su caja, saludando
Todo sale recortado y con su sombra, para ponerlo sobre una pared de cualquier color. La primera deja además gabinete.json:
dónde caen el letrero, la ventana y las grietas del vidrio.
"""

import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import taller  # noqa: E402
import telefonos  # noqa: E402
from envases import *  # noqa: E402,F403
from giros import ENVASES  # noqa: E402
from telefonos import ALTO, ANCHO, Image, agrandar, cuadro, juntar, neutral, ocupan, srgb, tirar, world_to_camera_view  # noqa: E402

# La caja, en decímetros: el letrero arriba y la ventana abajo, en una sola pieza.
W, H, FONDO, MARCO = 2.90, 4.62, 1.02, 0.13
LETRERO = (2.64, 1.86)  # Ancho y alto de la placa.
VENTANA = (2.64, 2.36)
Z_LETRERO, Z_VENTANA = H - MARCO - LETRERO[1] / 2, MARCO + VENTANA[1] / 2
GOLPE = (0.12, Z_VENTANA - 0.02)  # Dónde pega el martillo.
# Cuánto se agranda cada envase para que llene la ventana sin tocar el vidrio.
DENTRO = {"web": 0.86, "apps": 0.72, "bots": 1.0, "reels": 2.75, "video": 1.06, "medida": 1.08}


def pared():
    """La pared blanca: después se reemplaza por el color que toque, con la sombra que le hace la caja."""
    me = bpy.data.meshes.new("pared")
    me.from_pydata([(-30, 0, -30), (30, 0, -30), (30, 0, 30), (-30, 0, 30)], [], [(0, 1, 2, 3)])
    me.materials.append(papel("#f2f2f2", "papel-base"))
    ob = bpy.data.objects.new("pared", me)
    bpy.context.scene.collection.objects.link(ob)
    ob["set"] = True
    return ob


def estudio():
    p = pared()
    sol((-3.4, -4.6, 5.4), 1.16, 1.4)
    cielo(0.30, 0.42)
    carton((-4.5, -4, 6), (0, 0, 2.2), 2.4, 5, 2.4)
    carton((5, -3, 3), (0, 0, 2.2), 1.0, 5, 1.0)
    return p, camara_foto((0.0, -FONDO * 0.55, H / 2 + 0.06), 9.0, 2.5, 7.0, 78, f=0)


def armar(nombre):
    """La caja. Devuelve sus piezas aparte del envase."""
    g = grupo()
    rojo = plastico(C["rojo"], 0.24, 0.6, 0.0, "rojo-gabinete", poro=0.02)
    crema = cartulina("#fffaf0", "forro-gabinete", 0.55)
    acero = metal("#d4d8df", 0.22, "acero-gabinete")
    # El cuerpo: un marco hondo, con la división entre el letrero y la ventana.
    hueco = redondo(VENTANA[0], VENTANA[1], 0.10, 0, Z_VENTANA)
    extruir(redondo(W, H, 0.22, 0, H / 2).difference(hueco), FONDO, 0.045, rojo, g, (0, -FONDO / 2, 0), resolucion=6)
    extruir(redondo(VENTANA[0] + 0.02, VENTANA[1] + 0.02, 0.10, 0, Z_VENTANA), 0.03, 0.002, crema, g, (0, -0.02, 0))
    # El forro claro de las paredes de adentro.
    lados = redondo(VENTANA[0] + 0.012, VENTANA[1] + 0.012, 0.106, 0, Z_VENTANA).difference(redondo(VENTANA[0] - 0.012, VENTANA[1] - 0.012, 0.094, 0, Z_VENTANA))
    extruir(lados, FONDO - 0.10, 0.002, crema, g, (0, -(FONDO - 0.10) / 2, 0))
    # La placa del letrero, hundida apenas, con sus cuatro tornillos.
    esmalte = material("esmalte-letrero", "#fbfaf6", 0.16, barniz=0.8)
    placa = extruir(redondo(*LETRERO, 0.10, 0, Z_LETRERO), 0.03, 0.01, esmalte, g, (0, -FONDO - 0.012, 0))
    for sx in (-1, 1):
        for sz in (-1, 1):
            cilindro(0.030, 0.02, acero, g, (sx * (LETRERO[0] / 2 - 0.085), -FONDO - 0.03, Z_LETRERO + sz * (LETRERO[1] / 2 - 0.085)), bisel=0.006)
    # La baliza de arriba: su base y la cúpula de color.
    cilindro(0.30, 0.10, metal("#8f95a3", 0.3, "base-baliza"), g, (0, -FONDO / 2, H + 0.05), (math.pi / 2, 0, 0), 0.012)
    cupula = plastico("#ffb31a", 0.08, 0.9, 0.35, "cupula", poro=0)
    pbr(cupula, Emission_Color=(*lineal("#ff9a10"), 1), Emission_Strength=0.35)
    c = cilindro(0.235, 0.20, cupula, g, (0, -FONDO / 2, H + 0.20), (math.pi / 2, 0, 0), 0.02)
    b = bola(0.235, cupula, g, (0, -FONDO / 2, H + 0.295))
    b.scale = (1, 1, 0.72)
    # La luz de adentro: una tira en el techo, que destaca lo que espera.
    luz = bpy.data.lights.new("tira", "AREA")
    luz.shape, luz.size, luz.size_y, luz.energy, luz.color = "RECTANGLE", VENTANA[0] * 0.8, 0.5, 26, tuple(lineal("#fff3dc"))
    o = bpy.data.objects.new("tira", luz)
    bpy.context.scene.collection.objects.link(o)
    o.location = (0, -FONDO * 0.55, Z_VENTANA + VENTANA[1] / 2 - 0.05)
    if nombre and nombre != "roto":
        hace, k, *_ = ENVASES[nombre]
        eje = grupo((0, -FONDO * 0.46, Z_VENTANA - VENTANA[1] / 2), g)
        eje.rotation_euler = (0, 0, G(-9))
        todo = grupo((0, 0, 0), eje)
        k *= DENTRO[nombre] / {"web": 0.70, "apps": 0.645, "bots": 0.90, "reels": 3.33, "video": 0.947, "medida": 0.977}[nombre]
        todo.scale = (k, k, k)
        hace(todo)
    return g, placa


# ---------- el vidrio ----------
def trizado(semilla=5):
    """Las astillas: rayos y anillos que salen del golpe, cada vez más grandes. Cada una es un polígono en el plano de la ventana."""
    azar = np.random.default_rng(semilla)
    marco = redondo(VENTANA[0], VENTANA[1], 0.10, 0, Z_VENTANA)
    cx, cz = GOLPE
    radios = [0.0, 0.10, 0.24, 0.44, 0.72, 1.10, 1.62, 2.6]
    cuantos = [9, 13, 17, 20, 22, 22, 20]
    anillos = []
    for r, n in zip(radios[1:], cuantos):
        ini = azar.uniform(0, TAU)
        anillos.append([(r * azar.uniform(0.86, 1.14), ini + TAU * (i + azar.uniform(-0.26, 0.26)) / n) for i in range(n)])
    puntos = [(cx, cz)] + [(cx + r * math.cos(a), cz + r * math.sin(a)) for anillo in anillos for r, a in anillo]
    from scipy.spatial import Delaunay

    p = np.array(puntos)
    trozos = []
    for t in Delaunay(p).simplices:
        f = Polygon(p[t]).intersection(marco)
        if f.is_empty or f.area < 0.0006:
            continue
        for q in f.geoms if hasattr(f, "geoms") else [f]:
            if isinstance(q, Polygon) and q.area > 0.0006:
                trozos.append(q)
    # De a dos o tres triángulos vecinos se hacen trozos más irregulares.
    libres, sale = list(trozos), []
    while libres:
        a = libres.pop(0)
        for _ in range(azar.integers(0, 3)):
            i = max(range(len(libres)), key=lambda j: a.intersection(libres[j]).length, default=None)
            if i is None or a.intersection(libres[i]).length < 0.02:
                break
            junto = a.union(libres[i])
            if not isinstance(junto, Polygon) or junto.area / junto.convex_hull.area < 0.72:
                break
            a = junto
            libres.pop(i)
        sale.append(a)
    return sale, marco


def vidrio_de_astilla():
    """Casi transparente de frente, con reflejo; el canto, verdoso y claro."""
    m = vidrio("astilla", 0.05, 0.02, 1.5)
    canto = bpy.data.materials.new("canto")
    canto.use_nodes = True
    canto.node_tree.nodes.clear()
    brilla = nodo(canto, "Emission", {"Color": (*lineal("#d6fbf3"), 1), "Strength": 0.95})
    pasa = nodo(canto, "BsdfTransparent", {"Color": (0.80, 0.97, 0.93, 1)})
    mezcla = nodo(canto, "MixShader", {0: 0.62, 1: pasa.outputs[0], 2: brilla.outputs[0]})
    canto.node_tree.links.new(mezcla.outputs[0], nodo(canto, "OutputMaterial").inputs[0])
    return m, canto


def astilla(forma, mats, grosor=0.032):
    """Un trozo con su grosor, centrado en su propio eje para que gire sobre sí mismo."""
    x, z = forma.centroid.x, forma.centroid.y
    pts = [(a - x, b - z) for a, b in list(forma.exterior.coords)[:-1]]
    n = len(pts)
    me = bpy.data.meshes.new("astilla")
    me.from_pydata([(a, y, b) for y in (-grosor / 2, grosor / 2) for a, b in pts], [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1)), *((i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n))])
    for m in mats:
        me.materials.append(m)
    for i, f in enumerate(me.polygons):
        f.material_index = 0 if i < 2 else 1
    ob = bpy.data.objects.new("astilla", me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = (x, -FONDO + 0.05, z)
    return ob


CUADROS_ASTILLAS = 22


def astillas(a):
    s = sala(a.ancho, a.muestras, round(a.ancho * ALTO / ANCHO))
    estudio()
    for o in [o for o in s.objects if o.name.startswith("pared")]:
        bpy.data.objects.remove(o)
    mats, azar = vidrio_de_astilla(), np.random.default_rng(11)
    cx, cz = GOLPE
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    for f in trizado()[0]:
        ob = astilla(f, mats)
        p = np.array(ob.location)
        fuera = np.array([p[0] - cx, 0, p[2] - cz])
        r = np.linalg.norm(fuera)
        fuera = fuera / max(r, 0.05)
        empuje = 1 / (1 + 1.5 * r)  # Cerca del golpe salen más fuerte.
        v = fuera * azar.uniform(1.2, 3.4) * (0.55 + empuje) + np.array([azar.normal(0, 0.5), -azar.uniform(3.2, 11.5) * (0.35 + empuje), azar.normal(0.9, 0.7)])
        eje = azar.normal(size=3)
        giro = Vector(eje / np.linalg.norm(eje))
        vueltas = azar.uniform(2.0, 9.0)
        espera = 0.035 * r  # La onda llega primero a las de adentro.
        ob.rotation_mode = "QUATERNION"
        from mathutils import Quaternion

        for n in range(-1, CUADROS_ASTILLAS + 1):
            t = max(0.0, n / 30 * 0.62 - espera)  # Un poco en cámara lenta.
            q = p + v * t + np.array([0, 0, -7.5]) * t * t
            ob.location, ob.rotation_quaternion = tuple(q), Quaternion(giro, vueltas * t)
            ob.keyframe_insert("location", frame=n)
            ob.keyframe_insert("rotation_quaternion", frame=n)
    s.render.use_motion_blur, s.render.motion_blur_shutter = True, 0.5
    s.render.film_transparent = True
    for n in map(int, a.cuadros.split(",")) if a.cuadros else range(CUADROS_ASTILLAS):
        s.frame_set(n)
        ruta = os.path.join(SALIDA, f"astillas-{n:02d}")
        guardar_brillo(tirar(ruta + "-t.exr", a.muestras), ruta + ".webp")
        os.remove(ruta + "-t.exr")
        print("cuadro astillas", n, flush=True)


def guardar_brillo(x, ruta):
    """Recorte de algo transparente: lo que más brilla también tapa más, para que el destello no se pierda."""
    color, alfa = np.maximum(x[..., :3], 0), np.clip(x[..., 3], 0, 1)
    brillo = np.clip(srgb(neutral(color * 1.1)), 0, 1)
    total = np.maximum(alfa ** (1 / 1.6), brillo.max(-1))
    c = np.clip(brillo / np.maximum(total, 1e-3)[..., None], 0, 1)
    Image.fromarray((np.dstack([c, total]) * 255 + 0.5).astype(np.uint8)).save(ruta, quality=90, method=3, exact=False)


# ---------- la caja ----------
def gabinete(a):
    s = sala(a.ancho, a.muestras, round(a.ancho * ALTO / ANCHO))
    p, cam = estudio()
    telefonos.SOMBRA["caja"] = 50
    suelta = os.path.join(SALIDA, f"vacio-{a.envase}-{os.getpid()}.exr")
    vacio = tirar(suelta, 24, talla=50)[..., :3].mean(-1)
    os.remove(suelta)
    antes = set(s.objects)
    _, placa = armar(a.envase)
    trozos, marco = trizado()
    if a.envase == "roto":  # Lo que queda agarrado del marco.
        mats, azar = vidrio_de_astilla(), np.random.default_rng(3)
        borde = marco.exterior
        for f in trozos:
            if f.distance(borde) < 0.004 and azar.random() < 0.62:
                corta = Point(*GOLPE).buffer(1.02 + 0.16 * azar.random(), 7)
                q = f.difference(corta)
                for x in q.geoms if hasattr(q, "geoms") else [q]:
                    if isinstance(x, Polygon) and x.area > 0.004:
                        astilla(x, mats)
    productos = [o for o in s.objects if o not in antes and o.type == "MESH"]
    s.frame_set(0)
    ruta = os.path.join(SALIDA, f"gabinete-{a.envase}")
    color, alfa, queda, _ = cuadro(ruta, p, productos, vacio, a.muestras, "caja", 0, ocupan(s, cam, productos, 0))
    juntar_entero(color, alfa, queda, ruta + ".webp")
    ver = lambda x, y, z: (lambda v: [round(v.x, 6), round(1 - v.y, 6)])(world_to_camera_view(s, cam, Vector((x, y, z))))  # noqa: E731
    esq = lambda w, h, z, y: [ver(x, y, z + q) for x, q in ((-w / 2, h / 2), (w / 2, h / 2), (w / 2, -h / 2), (-w / 2, -h / 2))]  # noqa: E731
    json.dump({
        "letrero": esq(*LETRERO, Z_LETRERO, -FONDO - 0.027),
        "ventana": esq(*VENTANA, Z_VENTANA, -FONDO + 0.05),
        "golpe": ver(GOLPE[0], -FONDO + 0.05, GOLPE[1]),
        "baliza": ver(0, -FONDO / 2, H + 0.26),
        "piso": ver(0, -FONDO * 0.46, Z_VENTANA - VENTANA[1] / 2),
        "grietas": [[ver(x, -FONDO + 0.03, z) for x, z in list(f.exterior.coords)[:-1]] for f in trozos],
    }, open(os.path.join(SALIDA, "gabinete.json"), "w"))
    print("gabinete", a.envase, flush=True)


def juntar_entero(color, alfa, queda, ruta):
    """Como juntar(), pero la sombra vale en todo el alto: la caja cuelga de la pared."""
    c = np.clip(srgb(neutral(color / np.maximum(alfa, 1e-3)[..., None] * 1.12)), 0, 1)
    c = c * 0.9 + 0.1 * (c * c * (3 - 2 * c))
    sombra = np.clip(1 - np.maximum(queda, 1e-4) ** (1 / 2.2) - 0.012, 0, 1) / 0.988
    total = alfa + (1 - alfa) * sombra
    c = c * (alfa / np.maximum(total, 1e-4))[..., None]
    Image.fromarray((np.clip(np.dstack([c, total]), 0, 1) * 255 + 0.5).astype(np.uint8)).save(ruta, quality=92, method=4, exact=False)


# ---------- el martillo ----------
CUADROS_MARTILLO = 14


def martillo(a):
    """Entra por abajo a la derecha, toma vuelo y pega en el cuadro 8; después rebota y sale."""
    s = sala(a.ancho, a.muestras, round(a.ancho * ALTO / ANCHO))
    p, cam = estudio()
    bpy.data.objects.remove(p)
    acero, mango, goma = metal("#dfe3ea", 0.16, "acero-martillo"), plastico(C["amarillo"], 0.24, 0.5, 0.0, "mango-martillo", poro=0), plastico("#15171f", 0.55, 0, 0, "goma", poro=0.05)
    eje = grupo()  # Donde está la mano: lejos, abajo a la derecha.
    largo = 2.35
    cabeza = grupo((0, 0, largo), eje)
    cilindro(0.155, 0.30, acero, cabeza, (0, -0.30, 0), bisel=0.03)
    cilindro(0.105, 0.34, acero, cabeza, (0, 0.0, 0), bisel=0.02)
    punta = [(-0.11, 0.0), (0.11, 0.0), (0.045, 0.42), (-0.045, 0.42)]
    q = contorno([(x, z) for x, z in punta], 0.16, 0.02, acero)
    q.parent, q.rotation_euler, q.location = cabeza, (math.pi / 2 * -1, 0, 0), (0, 0.14, 0)
    cilindro(0.062, largo - 0.1, mango, eje, (0, 0, largo / 2 + 0.05), (math.pi / 2, 0, 0), 0.02)
    cilindro(0.088, 0.95, goma, eje, (0, 0, 0.30), (math.pi / 2, 0, 0), 0.03)
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    lado = G(-38)  # El mango viene desde abajo a la derecha.
    # El ángulo con que se echa hacia la cámara (positivo) o pega (cero), cuadro por cuadro.
    tira = [(-1, 20, 0.9), (0, 26, 0.62), (1, 36, 0.36), (2, 46, 0.16), (3, 53, 0.05), (4, 56, 0.0), (5, 54, 0.0), (6, 42, 0.0), (7, 20, 0.0), (8, 0, 0.0), (9, 7, 0.05), (10, 16, 0.2), (11, 26, 0.45), (12, 36, 0.8), (13, 44, 1.2), (14, 50, 1.7)]
    golpe = Vector((GOLPE[0], -FONDO + 0.05, GOLPE[1]))
    for n, atras, baja in tira:
        r = Euler((G(atras), 0, 0)).to_matrix() @ Matrix.Identity(3)
        r = Euler((0, -lado, 0)).to_matrix().inverted() @ r if False else Euler((0, lado, 0)).to_matrix() @ r
        eje.rotation_euler = r.to_euler()
        # La cara del martillo queda en el vidrio cuando atras = 0.
        base = golpe - Euler((0, lado, 0)).to_matrix() @ Vector((0, -0.45, largo)) + Vector((0, -0.9, 0)) * 0
        base = golpe - (Euler((0, lado, 0)).to_matrix() @ Vector((0, 0.56, largo)))
        eje.location = base + Vector((1.1, -0.3, -1.6)) * baja
        eje.keyframe_insert("rotation_euler", frame=n)
        eje.keyframe_insert("location", frame=n)
    s.render.use_motion_blur, s.render.motion_blur_shutter = True, 0.5
    s.render.film_transparent = True
    obs = [o for o in s.objects if o.type == "MESH" and not o.get("set")]
    for n in map(int, a.cuadros.split(",")) if a.cuadros else range(CUADROS_MARTILLO):
        s.frame_set(n)
        ruta = os.path.join(SALIDA, f"martillo-{n:02d}")
        x = tirar(ruta + "-t.exr", a.muestras, zona=ocupan(s, cam, obs, n))
        os.remove(ruta + "-t.exr")
        color, alfa = telefonos.alisar(np.maximum(x[..., :3], 0), np.clip(x[..., 3], 0, 1))
        juntar_entero(color, alfa, np.ones_like(alfa), ruta + ".webp")
        print("cuadro martillo", n, flush=True)


if __name__ == "__main__":
    a = argumentos(que="gabinete", envase="web", ancho=1950, muestras=64, artes="", salida=".", cuadros="")
    taller.ARTES, SALIDA = a.artes, os.path.abspath(a.salida)
    telefonos.SALIDA = SALIDA
    os.makedirs(SALIDA, exist_ok=True)
    {"gabinete": gabinete, "astillas": astillas, "martillo": martillo}[a.que](a)
