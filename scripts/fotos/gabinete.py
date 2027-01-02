"""La caja de emergencia de «En caso de…»: el letrero, el vidrio que se rompe y el envase que espera adentro.

  python scripts/fotos/gabinete.py --que gabinete --envase web --artes <carpeta> --salida <carpeta> [--ancho 1950] [--muestras 64]

«--que» es una de estas tomas:
  gabinete   la caja colgada en la pared. «--envase» es lo que tiene adentro: un envase, «vacia», «rota» (con los restos del vidrio
             en el marco) o «fono» (un teléfono con la pantalla negra: encima va la conversación)
  astillas   el vidrio que salta hacia la cámara, cuadro por cuadro
  martillo   el martillo que toma vuelo, golpea y se va. «--color» es el del mango
  vueltas    un envase girando, recortado y sin sombra: una imagen cada 15 grados
  boton      un botón de emergencia, pero verde y con el globo del chat, que se hunde
  tornillo   la cabeza de un tornillo, para colgar los letreros
  medidas    al final, con todo lo anterior listo: envases.json, con el lugar de cada envase en su caja
Todo sale recortado para ponerlo sobre muro.py. La caja trae su sombra, y deja además gabinete.json: dónde caen el letrero,
la ventana, la pantalla del teléfono y el golpe.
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
    if nombre == "fono":
        telefono_adentro(g)
    elif nombre not in ("vacia", "rota"):
        hace, *_, (w, h, _) = ENVASES[nombre]
        eje = grupo((0, -FONDO * 0.46, Z_VENTANA - VENTANA[1] / 2), g)
        eje.rotation_euler = (0, 0, G(-9))
        todo = grupo((0, 0, 0), eje)
        k = min(1.98 / w, 1.84 / h)  # Todos llenan la ventana.
        todo.scale = (k, k * (0.68 if nombre == "reels" else 1), k)  # La de reels es cuadrada y no cabría a lo hondo.
        hace(todo)
    return g, placa


FONO = (0.98, 2.12, 0.16)  # El teléfono de «escríbenos»: ancho, alto y esquina.


def telefono_adentro(g):
    """De pie y apenas de lado, con la pantalla apagada: la conversación se la pone el video."""
    eje = grupo((0, -FONDO * 0.50, Z_VENTANA - VENTANA[1] / 2 + 0.012), g)
    eje.rotation_euler = (G(-3), 0, G(-9))
    w, h, r = FONO
    extruir(redondo(w, h, r, 0, h / 2), 0.11, 0.026, metal("#3b3f4a", 0.30, "marco-fono"), eje)
    extruir(redondo(w - 0.022, h - 0.022, r - 0.011, 0, h / 2), 0.014, 0.006, material("vidrio-negro", "#020203", 0.07, barniz=1.0), eje, (0, -0.052, 0))
    eje["fono"] = True
    return eje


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


def vidrio_de_astilla(quieta=False):
    """Casi transparente de frente, con reflejo; el canto, verdoso y claro (más cargado en los restos, que van sobre fondo claro)."""
    m = vidrio("astilla", 0.05, 0.02, 1.5)
    canto = bpy.data.materials.new("canto")
    canto.use_nodes = True
    canto.node_tree.nodes.clear()
    brilla = nodo(canto, "Emission", {"Color": (*lineal("#4fb3a4" if quieta else "#d6fbf3"), 1), "Strength": 0.95})
    pasa = nodo(canto, "BsdfTransparent", {"Color": (0.80, 0.97, 0.93, 1)})
    mezcla = nodo(canto, "MixShader", {0: 0.85 if quieta else 0.62, 1: pasa.outputs[0], 2: brilla.outputs[0]})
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
    p, cam = estudio()
    bpy.data.objects.remove(p)
    # Ventanales alrededor: al girar, cada trozo los refleja un instante y destella.
    for pos, w, h, luz in (((-3.2, -9, 5.6), 2.6, 3.4, 13), ((3.6, -8.5, 1.0), 1.6, 4.0, 10), ((0.4, -7, 8.5), 4.5, 1.3, 12), ((-5.5, -2.5, 1.0), 1.4, 4.0, 9), ((1.6, -10, -2.6), 3.4, 1.0, 8)):
        carton(pos, (0, -FONDO, Z_VENTANA), w, h, luz)
    mats, azar = vidrio_de_astilla(), np.random.default_rng(11)
    cx, cz = GOLPE
    ojo = np.array(cam.location)
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    from mathutils import Quaternion

    for f in trizado()[0]:
        ob = astilla(f, mats)
        p = np.array(ob.location)
        fuera = np.array([p[0] - cx, 0, p[2] - cz])
        r = np.linalg.norm(fuera)
        fuera = fuera / max(r, 0.05)
        empuje = 1 / (1 + 1.5 * r)  # Cerca del golpe salen más fuerte.
        v = fuera * azar.uniform(1.2, 3.4) * (0.55 + empuje) + np.array([azar.normal(0, 0.5), -azar.uniform(3.2, 11.5) * (0.35 + empuje), azar.normal(1.1, 0.8)])
        if azar.random() < 0.13:  # Unos pocos vienen derecho a la cámara y le pasan al lado.
            hacia = ojo + np.array([azar.choice([-1, 1]) * azar.uniform(0.35, 1.0), 0, azar.normal(0.1, 0.55)]) - p
            v = hacia / np.linalg.norm(hacia) * azar.uniform(15, 27) + np.array([0, 0, 1.6])
        eje = azar.normal(size=3)
        giro = Vector(eje / np.linalg.norm(eje))
        vueltas = azar.uniform(2.0, 9.0)
        espera = 0.035 * r  # La onda llega primero a las de adentro.
        ob.rotation_mode = "QUATERNION"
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
    """Recorte de algo transparente: el vidrio casi no tapa, y lo que brilla se suma como luz."""
    color, alfa = np.maximum(x[..., :3], 0), np.clip(x[..., 3], 0, 1)
    brillo = np.clip(srgb(neutral(color * 1.25)), 0, 1)
    total = np.clip(np.maximum(alfa * 0.30, brillo.max(-1)), 0, 1)
    c = np.clip(brillo / np.maximum(total, 1e-3)[..., None], 0, 1)
    Image.fromarray((np.dstack([c, total]) * 255 + 0.5).astype(np.uint8)).save(ruta, quality=90, method=3, exact=False)


# ---------- la caja ----------
def gabinete(a):
    s = sala(a.ancho, a.muestras, round(a.ancho * ALTO / ANCHO))
    p, cam = estudio()
    telefonos.SOMBRA["caja"] = 50
    nombre = f"gabinete-{a.envase}"
    suelta = os.path.join(SALIDA, f"vacio-{nombre}-{os.getpid()}.exr")
    vacio = tirar(suelta, 24, talla=50)[..., :3].mean(-1)
    os.remove(suelta)
    antes = set(s.objects)
    armar(a.envase)
    marco, trozos = None, []
    if a.envase == "rota":  # Lo que queda agarrado del marco.
        trozos, marco = trizado()
        mats, azar = vidrio_de_astilla(True), np.random.default_rng(3)
        borde = marco.exterior
        for f in trozos:
            if f.distance(borde) < 0.004 and azar.random() < 0.86:
                q = f.difference(Point(*GOLPE).buffer(0.84 + 0.26 * azar.random(), 5))
                for x in q.geoms if hasattr(q, "geoms") else [q]:
                    if isinstance(x, Polygon) and x.area > 0.004:
                        astilla(x, mats)
    productos = [o for o in s.objects if o not in antes and o.type == "MESH"]
    s.frame_set(0)
    ruta = os.path.join(SALIDA, nombre)
    color, alfa, queda, _ = cuadro(ruta, p, productos, vacio, a.muestras, "caja", 0, ocupan(s, cam, productos, 0))
    juntar_entero(color, alfa, queda, ruta + ".webp")
    print("gabinete", nombre, flush=True)
    ver_ = lambda v: [round(v.x, 6), round(1 - v.y, 6)]  # noqa: E731
    ver = lambda x, y, z: ver_(world_to_camera_view(s, cam, Vector((x, y, z))))  # noqa: E731
    esq = lambda w, h, z, y: [ver(x, y, z + q) for x, q in ((-w / 2, h / 2), (w / 2, h / 2), (w / 2, -h / 2), (-w / 2, -h / 2))]  # noqa: E731
    datos = {"letrero": esq(*LETRERO, Z_LETRERO, -FONDO - 0.027), "ventana": esq(*VENTANA, Z_VENTANA, -FONDO + 0.05), "golpe": ver(GOLPE[0], -FONDO + 0.05, GOLPE[1]),
             "baliza": ver(0, -FONDO / 2, H + 0.26), "piso": ver(0, -FONDO * 0.46, Z_VENTANA - VENTANA[1] / 2)}
    eje = next((o for o in s.objects if o.get("fono")), None)
    if eje:
        w, h, _ = FONO
        datos["pantalla"] = [ver_(world_to_camera_view(s, cam, eje.matrix_world @ Vector((x, -0.0595, z)))) for x, z in ((-w / 2 + 0.035, h - 0.035), (w / 2 - 0.035, h - 0.035), (w / 2 - 0.035, 0.035), (-w / 2 + 0.035, 0.035))]
    json.dump(datos, open(os.path.join(SALIDA, "fono.json" if eje else "gabinete.json"), "w"))


def juntar_entero(color, alfa, queda, ruta):
    """Como juntar(), pero la sombra vale en todo el alto: la caja cuelga de la pared."""
    c = np.clip(srgb(neutral(color / np.maximum(alfa, 1e-3)[..., None] * 1.12)), 0, 1)
    c = c * 0.9 + 0.1 * (c * c * (3 - 2 * c))
    sombra = np.clip(1 - np.maximum(queda, 1e-4) ** (1 / 2.2) - 0.012, 0, 1) / 0.988
    total = alfa + (1 - alfa) * sombra
    c = c * (alfa / np.maximum(total, 1e-4))[..., None]
    Image.fromarray((np.clip(np.dstack([c, total]), 0, 1) * 255 + 0.5).astype(np.uint8)).save(ruta, quality=92, method=4, exact=False)


# ---------- el martillo ----------
CUADROS_MARTILLO = 16
PEGA = 7  # El cuadro en que toca el vidrio; en el siguiente se queda quieto.


def martillo(a):
    """Entra por la derecha, toma vuelo, pega de punta y rebota. Siempre de perfil, para que se lea de un vistazo."""
    s = sala(a.ancho, a.muestras, round(a.ancho * ALTO / ANCHO))
    p, cam = estudio()
    bpy.data.objects.remove(p)
    carton((-2.5, -7, 1.0), (0.5, -1.5, 1.5), 1.2, 5, 3.2)
    acero, mango, goma = metal("#e6e9ef", 0.13, "acero-martillo"), plastico(C[a.color], 0.22, 0.6, 0.0, "mango-martillo", poro=0), plastico("#14161e", 0.5, 0, 0, "goma", poro=0.05)
    largo = 2.55
    eje = grupo()  # Donde está la mano.
    cabeza = grupo((0, 0, largo), eje)
    # La cabeza, a lo largo de x: a la izquierda la punta que rompe, a la derecha la cara plana.
    acostado = (0, 0, math.pi / 2)
    pieza(0.34, 0.40, 0.34, 0.05, acero, cabeza, (0, 0, 0), 0.035)
    cilindro(0.135, 0.34, acero, cabeza, (0.32, 0, 0), acostado, 0.02)
    cilindro(0.205, 0.17, acero, cabeza, (0.54, 0, 0), acostado, 0.035)
    punta = [(0.0, 0.155), (-0.30, 0.125), (-0.74, 0.022), (-0.76, 0.0)]
    from telefonos import torno

    t = torno([(r, -x) for x, r in punta][::-1], acero, cabeza, (-0.14, 0, 0), 48)
    t.rotation_euler = (0, -math.pi / 2, 0)
    cilindro(0.062, 0.05, goma, cabeza, (0, 0, 0.215), (math.pi / 2, 0, 0), 0.012)
    cilindro(0.082, largo - 0.2, mango, eje, (0, 0, largo / 2 - 0.02), (math.pi / 2, 0, 0), 0.03)
    cilindro(0.118, 1.10, goma, eje, (0, 0, 0.32), (math.pi / 2, 0, 0), 0.045)
    for z in (-0.02, 0.17, 0.36, 0.55, 0.74):
        toro(0.118, 0.020, goma, eje, (0, 0, z))
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    gira = lambda grados: Euler((0, G(grados), 0)).to_matrix() @ Euler((0, 0, G(-30))).to_matrix()  # De perfil, pero con la punta hacia el vidrio.  # noqa: E731
    golpe = Vector((GOLPE[0], -FONDO + 0.05, GOLPE[1])) - gira(-24) @ Vector((-0.90, 0, 0))  # Dónde queda la cabeza cuando pega.
    # Cuadro a cuadro: cuánto se inclina y dónde va la cabeza, medido desde el golpe.
    tira = [(-1, 2, 2.9, -0.6), (0, 8, 2.1, 0.25), (1, 18, 1.45, 0.95), (2, 28, 1.0, 1.42), (3, 35, 0.78, 1.64), (4, 38, 0.72, 1.70), (5, 31, 0.64, 1.52), (6, 5, 0.34, 0.78), (7, -24, 0, 0), (8, -24, 0, 0),
            (9, -20, 0.04, 0.07), (10, -11, 0.20, 0.20), (11, 0, 0.55, 0.22), (12, 10, 1.05, 0.06), (13, 18, 1.65, -0.25), (14, 24, 2.35, -0.7), (15, 29, 3.1, -1.3), (16, 32, 3.9, -2.0)]
    for n, inclina, dx, dz in tira:
        r = gira(inclina)
        eje.rotation_euler = r.to_euler()
        eje.location = golpe + Vector((dx, -0.35 * min(1, abs(dx)), dz)) - r @ Vector((0, 0, largo))
        eje.keyframe_insert("rotation_euler", frame=n)
        eje.keyframe_insert("location", frame=n)
    s.render.use_motion_blur, s.render.motion_blur_shutter = True, 0.5
    s.render.film_transparent = True
    obs = [o for o in s.objects if o.type == "MESH" and not o.get("set")]
    for n in map(int, a.cuadros.split(",")) if a.cuadros else range(CUADROS_MARTILLO):
        s.frame_set(n)
        recorte(s, cam, obs, n, os.path.join(SALIDA, f"martillo-{a.color}-{n:02d}"), a.muestras)
        print("cuadro martillo", n, flush=True)


def recorte(s, cam, obs, n, ruta, muestras, mueve=True):
    """Un cuadro recortado y sin sombra."""
    x0, x1, y0, y1 = ocupan(s, cam, obs, n)
    if x1 - x0 < 0.01 or y1 - y0 < 0.01:  # Todavía no se asoma.
        return Image.new("RGBA", (s.render.resolution_x, s.render.resolution_y)).save(ruta + ".webp")
    x = tirar(ruta + "-t.exr", muestras, zona=ocupan(s, cam, obs, n))
    os.remove(ruta + "-t.exr")
    color, alfa = np.maximum(x[..., :3], 0), np.clip(x[..., 3], 0, 1)
    if mueve:
        color, alfa = telefonos.alisar(color, alfa)
    juntar_entero(color, alfa, np.ones_like(alfa), ruta + ".webp")


# ---------- los envases, girando ----------
def vueltas(a):
    """Una vuelta entera en 24 imágenes. La primera es la que se ve dentro de la caja; con eso el video lo hace saltar y girar a gusto."""
    s = sala(a.ancho, a.muestras, round(a.ancho * 1.3))
    estudio()
    for o in [o for o in s.objects if o.name.startswith("pared") or o.type == "CAMERA"]:
        bpy.data.objects.remove(o)
    hace, _, _, _, hondo, (w, h, _) = ENVASES[a.envase]
    k = min(2.02 / h, 1.66 / math.hypot(w, 2 * hondo))  # El más grande que cabe entero también cuando pasa de lado.
    cam = camara_foto((0, 0, 0), 9.0, 2.5, 7.0, 160, f=0)
    eje = grupo()
    todo = grupo((0, 0, -h * k / 2), eje)
    todo.scale = [k] * 3
    hace(todo)
    s.render.film_transparent = True
    obs = [o for o in s.objects if o.type == "MESH" and not o.get("set")]
    for n in map(int, a.cuadros.split(",")) if a.cuadros else range(24):
        eje.rotation_euler = (0, 0, G(-9 + 15 * n))
        bpy.context.view_layer.update()
        recorte(s, cam, obs, 0, os.path.join(SALIDA, f"{a.envase}-gira-{n:02d}"), a.muestras, False)
        print("cuadro", a.envase, n, flush=True)


# ---------- el botón ----------
def boton(a):
    """Un pulsador de emergencia, pero verde: se hunde en seis cuadros."""
    import telefonos as tf

    s = sala(a.ancho, a.muestras, a.ancho)
    sol((-3.4, -4.6, 5.4), 1.16, 1.4)
    cielo(0.30, 0.42)
    carton((-4.5, -4, 6), (0, 0, 0), 2.4, 5, 2.4)
    carton((5, -3, 3), (0, 0, 0), 1.0, 5, 1.0)
    cam = camara_foto((0, -0.35, 0), 9.0, 9, 7.0, 140, f=0)
    g = grupo()
    cilindro(1.0, 0.22, metal("#d4d8df", 0.24, "acero-boton"), g, (0, -0.11, 0), bisel=0.05)
    toro(0.80, 0.075, metal("#9aa1ad", 0.2, "aro"), g, (0, -0.24, 0), (math.pi / 2, 0, 0))
    cilindro(0.62, 0.36, material("vastago", "#20242e", 0.4), g, (0, -0.30, 0), bisel=0.02)
    hongo = grupo((0, 0, 0), g)
    verde = plastico("#16c46a", 0.16, 0.9, 0.05, "verde-boton", poro=0)
    perfil = [(0.0, 0.34), (0.20, 0.335), (0.42, 0.31), (0.60, 0.26), (0.72, 0.19), (0.785, 0.10), (0.79, 0.03), (0.77, -0.02), (0.70, -0.045), (0.0, -0.05)]
    from scipy.interpolate import PchipInterpolator  # noqa: F401

    t = tf.torno(perfil, verde, hongo, (0, 0, 0), 128)
    t.rotation_euler = (math.pi / 2, 0, 0)
    blanco = plastico("#ffffff", 0.28, 0.4, 0, "blanco-boton", poro=0)
    extruir(icono("chat", 0.74), 0.05, 0.012, blanco, hongo, (0, -0.325, 0.02))
    s.render.film_transparent = True
    obs = [o for o in s.objects if o.type == "MESH" and not o.get("set")]
    for n, sale in enumerate((0.42, 0.38, 0.27, 0.17, 0.13, 0.20)):
        hongo.location = (0, -0.28 - sale, 0)
        bpy.context.view_layer.update()
        recorte(s, cam, obs, 0, os.path.join(SALIDA, f"boton-{n}"), a.muestras, False)
        print("boton", n, flush=True)


def medidas(a):
    """Dónde queda cada envase dentro de la caja y cuánto ocupa en su propia imagen: así el video lo saca desde el mismo lugar. Deja envases.json."""
    abrir = lambda n: Image.open(os.path.join(SALIDA, n)).convert("RGBA")  # noqa: E731
    sal = {}
    vacia = abrir("gabinete-vacia.webp")
    for e in ENVASES:
        if not os.path.exists(os.path.join(SALIDA, f"{e}-gira-00.webp")):
            continue
        con = np.asarray(abrir(f"gabinete-{e}.webp").convert("RGB").resize((1300, 1920), Image.LANCZOS), np.int16)
        sin = np.asarray(vacia.convert("RGB").resize((1300, 1920), Image.LANCZOS), np.int16)
        q = json.load(open(os.path.join(SALIDA, "gabinete.json")))["ventana"]
        # Lo que cambió mucho dentro de la ventana es el envase; su sombra y su reflejo cambian poco.
        cambia = np.abs(con - sin).max(-1) > 70
        cambia[: int(q[0][1] * 1920) + 12] = False
        filas, cols = np.flatnonzero(cambia.sum(1) > 60), np.flatnonzero(cambia.sum(0) > 60)
        x0, y0, x1, y1 = abrir(f"{e}-gira-00.webp").split()[3].point(lambda v: 255 * (v > 128)).getbbox()
        sal[e] = {"caja": {"x": round(float(cols[0] + cols[-1]) / 2, 1), "piso": float(filas[-1]), "alto": float(filas[-1] - filas[0])}, "solo": {"x": (x0 + x1) / 2, "piso": y1, "alto": y1 - y0, "ancho": x1 - x0}}
    json.dump(sal, open(os.path.join(SALIDA, "envases.json"), "w"))
    print(json.dumps(sal, indent=1))


def tornillo(a):
    s = sala(160, a.muestras, 160)
    sol((-3.4, -4.6, 5.4), 1.16, 1.4)
    cielo(0.30, 0.42)
    carton((-4.5, -4, 6), (0, 0, 0), 2.4, 5, 2.4)
    cam = camara_foto((0, 0, 0), 9.0, 2.5, 7.0, 1250, f=0)
    acero = metal("#cfd4dc", 0.22, "acero-tornillo")
    cruz = unary_union([redondo(0.105, 0.022, 0.006), redondo(0.022, 0.105, 0.006)])
    extruir(Point(0, 0).buffer(0.082, 48).difference(cruz), 0.05, 0.02, acero, None, (0, -0.02, 0), (0, G(24), 0), resolucion=6)
    cilindro(0.075, 0.02, metal("#4a4f5a", 0.5, "fondo-tornillo"), None, (0, -0.005, 0), bisel=0.004)
    s.render.film_transparent = True
    recorte(s, cam, [o for o in s.objects if o.type == "MESH" and not o.get("set")], 0, os.path.join(SALIDA, "tornillo"), a.muestras, False)


if __name__ == "__main__":
    a = argumentos(que="gabinete", envase="web", ancho=1950, muestras=64, artes="", salida=".", cuadros="", color="amarillo")
    taller.ARTES, SALIDA = a.artes, os.path.abspath(a.salida)
    telefonos.SALIDA = SALIDA
    os.makedirs(SALIDA, exist_ok=True)
    {"gabinete": gabinete, "astillas": astillas, "martillo": martillo, "vueltas": vueltas, "boton": boton, "tornillo": tornillo, "medidas": medidas}[a.que](a)
