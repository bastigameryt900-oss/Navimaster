"""Piezas comunes de las escenas 3D de Aurora Studios (Blender como módulo de Python, Cycles por CPU)."""

import math
import os
import sys

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

# Los mismos colores y el mismo anillo que lib/paleta.ts.
NOCHE, BLANCO = "#0b1046", "#ffffff"
COLORES = {
    "rojo": "#e8193a",
    "naranja": "#ff7a1a",
    "amarillo": "#ffc91f",
    "verde": "#12b76a",
    "celeste": "#2bb8f5",
    "azul": "#2a46f0",
    "rojoHondo": "#a80f38",
    "naranjaClaro": "#ffa552",
    "amarilloClaro": "#ffe27a",
    "verdeHondo": "#067a4c",
    "celesteClaro": "#a4e2ff",
    "azulHondo": "#1a2a9e",
    "blanco": BLANCO,
    "noche": NOCHE,
}
GAJOS = [
    ("azulHondo", "rojo", 0.38), ("naranja", "celeste", 0.56), ("verde", "amarillo", 0.44), ("rojo", "azul", 0.6),
    ("celeste", "naranja", 0.36), ("amarillo", "verde", 0.52), ("rojo", "azulHondo", 0.42), ("azul", "amarillo", 0.6),
    ("amarilloClaro", "rojo", 0.36), ("naranja", "celesteClaro", 0.5), ("azulHondo", "naranja", 0.62), ("amarillo", "verdeHondo", 0.4),
    ("celeste", "amarillo", 0.54), ("naranja", "azul", 0.38), ("verde", "rojo", 0.6), ("amarillo", "verde", 0.46),
    ("azul", "naranjaClaro", 0.36), ("celesteClaro", "azulHondo", 0.58), ("naranja", "celeste", 0.44), ("verde", "rojoHondo", 0.62),
    ("azul", "amarillo", 0.38), ("rojo", "verde", 0.52), ("celeste", "naranja", 0.42), ("amarilloClaro", "azul", 0.6),
]
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))


def lineal(hexa):
    """#rrggbb a RGB lineal, que es lo que espera Blender."""
    c = np.array([int(hexa[i : i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def a_srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def escena(ancho, alto, muestras=48, transparente=False, fps=24):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = ancho, alto, 100
    s.render.film_transparent = transparente
    s.render.fps = fps
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "None"
    s.render.use_persistent_data = True
    c = s.cycles
    c.device = "CPU"
    c.samples = muestras
    c.use_adaptive_sampling = True
    c.adaptive_threshold = 0.03
    c.use_denoising = True
    c.denoiser = "OPENIMAGEDENOISE"
    c.max_bounces = 5
    c.diffuse_bounces = 3
    c.glossy_bounces = 3
    c.transmission_bounces = 2
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 6
    s.world = bpy.data.worlds.new("mundo")
    s.world.use_nodes = True
    return s


def mundo(color, fuerza=1.0, visto=None):
    """Luz de ambiente uniforme; `visto` es el color que ve la cámara de fondo."""
    n = bpy.context.scene.world.node_tree
    n.nodes.clear()
    sal = n.nodes.new("ShaderNodeOutputWorld")
    luz = n.nodes.new("ShaderNodeBackground")
    luz.inputs[0].default_value = (*lineal(color), 1)
    luz.inputs[1].default_value = fuerza
    if visto is None:
        n.links.new(luz.outputs[0], sal.inputs[0])
        return luz
    fondo = n.nodes.new("ShaderNodeBackground")
    fondo.inputs[0].default_value = (*lineal(visto), 1)
    rayo, mezcla = n.nodes.new("ShaderNodeLightPath"), n.nodes.new("ShaderNodeMixShader")
    n.links.new(rayo.outputs["Is Camera Ray"], mezcla.inputs[0])
    n.links.new(luz.outputs[0], mezcla.inputs[1])
    n.links.new(fondo.outputs[0], mezcla.inputs[2])
    n.links.new(mezcla.outputs[0], sal.inputs[0])
    return luz


def material(nombre, color, rugosidad=0.5, metal=0.0, barniz=0.0, emite=0.0, subsup=0.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    rgb = (*lineal(color), 1) if isinstance(color, str) else (*color, 1)
    p.inputs["Base Color"].default_value = rgb
    p.inputs["Roughness"].default_value = rugosidad
    p.inputs["Metallic"].default_value = metal
    p.inputs["Coat Weight"].default_value = barniz
    p.inputs["Coat Roughness"].default_value = 0.12
    if subsup:
        p.inputs["Subsurface Weight"].default_value = subsup
        p.inputs["Subsurface Radius"].default_value = (0.4, 0.3, 0.2)
    if emite:
        p.inputs["Emission Color"].default_value = rgb
        p.inputs["Emission Strength"].default_value = emite
    return m


def pantalla(nombre, imagen, brillo=1.0):
    """Material de pantalla encendida con una imagen; devuelve el nodo de mapeo para poder desplazarla."""
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    n = m.node_tree
    p = n.nodes["Principled BSDF"]
    uv, mapa, tex = n.nodes.new("ShaderNodeTexCoord"), n.nodes.new("ShaderNodeMapping"), n.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(imagen, check_existing=True)
    tex.extension = "REPEAT"
    n.links.new(uv.outputs["UV"], mapa.inputs[0])
    n.links.new(mapa.outputs[0], tex.inputs[0])
    n.links.new(tex.outputs[0], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = brillo
    p.inputs["Base Color"].default_value = (0.01, 0.01, 0.01, 1)
    p.inputs["Roughness"].default_value = 0.18
    return m, mapa


def _poner(ob, mat=None, suave=True):
    if ob.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(ob)
    if mat:
        ob.data.materials.clear()
        ob.data.materials.append(mat)
    if suave and ob.type == "MESH":
        ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
    return ob


def esfera(r=1.0, mat=None, pos=(0, 0, 0), lados=96):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=lados, ring_count=lados // 2, location=pos)
    return _poner(bpy.context.object, mat)


def suelo(mat, lado=20000, z=0.0):
    bpy.ops.mesh.primitive_plane_add(size=lado, location=(0, 0, z))
    return _poner(bpy.context.object, mat, suave=False)


def contorno(puntos, fondo, bisel=0.06, mat=None, nombre="forma", agujeros=(), resolucion=8):
    """Extruye una silueta 2D (x, z) con cantos redondeados. `fondo` es el grosor total en y."""
    c = bpy.data.curves.new(nombre, "CURVE")
    c.dimensions = "2D"
    c.fill_mode = "BOTH"
    c.resolution_u = 1
    for lazo in (puntos, *agujeros):
        s = c.splines.new("POLY")
        s.points.add(len(lazo) - 1)
        for p, (x, z) in zip(s.points, lazo):
            p.co = (x, z, 0, 1)
        s.use_cyclic_u = True
    c.extrude = max(0.0, fondo / 2 - bisel)
    c.bevel_depth = bisel
    c.bevel_resolution = resolucion
    c.offset = -bisel
    ob = bpy.data.objects.new(nombre, c)
    bpy.context.scene.collection.objects.link(ob)
    # A malla: así admite UV, sombreado suave por ángulo y modificadores.
    malla = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob)
    ob = bpy.data.objects.new(nombre, malla)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    malla.transform(Euler((math.pi / 2, 0, 0)).to_matrix().to_4x4())
    ob.rotation_euler = (0, 0, 0)
    _poner(ob, mat)
    malla.set_sharp_from_angle(angle=math.radians(40)) if hasattr(malla, "set_sharp_from_angle") else None
    return ob


def rect_redondo(ancho, alto, r, n=14, cx=0.0, cz=0.0):
    p = []
    for ex, ez, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            p.append((cx + ex * (ancho / 2 - r) + r * math.cos(a), cz + ez * (alto / 2 - r) + r * math.sin(a)))
    return p


def silueta_a(escala=1 / 25, n=28):
    """El arco del logo: trazo de 16 con puntas redondas sobre un lienzo de 100, apoyado en z = 0."""
    r = 8.0
    ap, iz, de = np.array([50.0, 15.0]), np.array([16.5, 81.0]), np.array([83.5, 81.0])
    d = (iz - ap) / np.linalg.norm(iz - ap)  # del vértice al pie izquierdo
    ang = math.atan2(d[1], d[0])
    pts = []
    # Pie izquierdo, contorno exterior izquierdo, vértice, exterior derecho, pie derecho y ángulo interior.
    for i in range(n + 1):
        a = ang - math.pi / 2 + math.pi * i / n
        pts.append(iz + r * np.array([math.cos(a), math.sin(a)]))
    a0, a1 = ang + math.pi / 2, 2 * math.pi + (math.pi - ang) - math.pi / 2
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        pts.append(ap + r * np.array([math.cos(a), math.sin(a)]))
    for i in range(n + 1):
        a = (math.pi - ang) - math.pi / 2 + math.pi * i / n
        pts.append(de + r * np.array([math.cos(a), math.sin(a)]))
    pts.append(np.array([50.0, 15.0 + r / math.sin(math.atan2(33.5, 66.0))]))
    return [((x - 50) * escala, (89 - y) * escala) for x, y in pts]


def camara(pos, mira, lente=50, desplaza=(0, 0)):
    datos = bpy.data.cameras.new("camara")
    datos.lens = lente
    datos.sensor_fit = "HORIZONTAL"
    datos.shift_x, datos.shift_y = desplaza
    ob = bpy.data.objects.new("camara", datos)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = pos
    ob.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = ob
    return ob


def area(pos, mira, tam, vatios, color=BLANCO, alto=None):
    d = bpy.data.lights.new("area", "AREA")
    d.energy, d.size, d.color = vatios, tam, tuple(lineal(color))
    if alto:
        d.shape, d.size_y = "RECTANGLE", alto
    ob = bpy.data.objects.new("area", d)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = pos
    ob.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = False
    return ob


def punto(pos, radio, vatios, color=COLORES["amarillo"]):
    d = bpy.data.lights.new("punto", "POINT")
    d.energy, d.shadow_soft_size, d.color = vatios, radio, tuple(lineal(color))
    ob = bpy.data.objects.new("punto", d)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = pos
    ob.visible_camera = ob.visible_glossy = False
    return ob


def leer_exr(ruta):
    im = bpy.data.images.load(ruta, check_existing=False)
    im.colorspace_settings.name = "Non-Color"
    w, h = im.size
    x = np.empty(w * h * im.channels, np.float32)
    im.pixels.foreach_get(x)
    c = im.channels
    bpy.data.images.remove(im)
    return x.reshape(h, w, c)[::-1]


def render(ruta, exr=False):
    s = bpy.context.scene
    f = s.render.image_settings
    if exr:
        f.file_format, f.color_mode, f.color_depth = "OPEN_EXR", "RGBA", "16"
    else:
        f.file_format, f.color_mode, f.compression = "PNG", "RGBA" if s.render.film_transparent else "RGB", 15
    s.render.filepath = ruta
    bpy.ops.render.render(write_still=True)


def argumentos(**defecto):
    """--clave valor, con el tipo del valor por defecto."""
    a = dict(defecto)
    lista = sys.argv[1:]
    for k, v in zip(lista[::2], lista[1::2]):
        k = k.lstrip("-")
        a[k] = type(defecto[k])(v) if defecto.get(k) is not None else v
    return type("A", (), a)
