"""Lata de Coca-Cola de 350 ml, hielos y bodegón para Al Paso Food Truck. Blender como módulo de Python, Cycles por CPU.

  python lata.py giro   salida_%02d.png  --cuadros 0-29 --ancho 480 --alto 860
  python lata.py sola   salida.png       --ancho 900 --alto 1500
  python lata.py hielo  salida.png       --semilla 1
  python lata.py meson  salida.png       --fondo pared.png
Unidad: 1 = 1 cm.
"""
import argparse, math, os, sys
import bpy
import numpy as np
from mathutils import Vector, Matrix, Euler

AQUI = os.path.dirname(os.path.abspath(__file__))
R = 3.31


def lineal(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return tuple(np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)) + (1.0,)


def escena(ancho, alto, muestras, transparente=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = ancho, alto, 100
    s.render.film_transparent = transparente
    s.render.use_persistent_data = True
    s.view_settings.view_transform = "Khronos PBR Neutral"
    s.view_settings.look = "None"
    c = s.cycles
    c.device = "CPU"
    c.samples = muestras
    c.use_adaptive_sampling = True
    c.adaptive_threshold = 0.02
    c.use_denoising = True
    c.denoiser = "OPENIMAGEDENOISE"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces = 10, 2, 5, 9
    c.transparent_max_bounces = 8
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 5
    c.film_transparent_glass = transparente
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA" if transparente else "RGB"
    s.render.image_settings.compression = 40
    w = s.world = bpy.data.worlds.new("mundo")
    w.use_nodes = True
    return s


def mundo(arriba=0.55, abajo=0.10, tinte=(1, 1, 1)):
    """Ambiente en degradado: claro arriba y oscuro abajo, para que el metal tenga qué reflejar."""
    n = bpy.context.scene.world.node_tree
    n.nodes.clear()
    sal, bg = n.nodes.new("ShaderNodeOutputWorld"), n.nodes.new("ShaderNodeBackground")
    tc, sep, ram = n.nodes.new("ShaderNodeTexCoord"), n.nodes.new("ShaderNodeSeparateXYZ"), n.nodes.new("ShaderNodeValToRGB")
    n.links.new(tc.outputs["Generated"], sep.inputs[0])
    n.links.new(sep.outputs["Z"], ram.inputs[0])
    ram.color_ramp.elements[0].position, ram.color_ramp.elements[1].position = 0.30, 0.85
    ram.color_ramp.elements[0].color = (*(abajo * t for t in tinte), 1)
    ram.color_ramp.elements[1].color = (*(arriba * t for t in tinte), 1)
    n.links.new(ram.outputs[0], bg.inputs[0])
    n.links.new(bg.outputs[0], sal.inputs[0])


def mundo_color(color, arriba=0.7, abajo=0.2):
    mundo(arriba, abajo)
    n = bpy.context.scene.world.node_tree
    sal = next(x for x in n.nodes if x.type == "OUTPUT_WORLD")
    ref = next(x for x in n.nodes if x.type == "BACKGROUND")
    ve, lp, mx = n.nodes.new("ShaderNodeBackground"), n.nodes.new("ShaderNodeLightPath"), n.nodes.new("ShaderNodeMixShader")
    ma = n.nodes.new("ShaderNodeMath"); ma.operation = "MAXIMUM"
    ve.inputs[0].default_value = lineal(color)
    n.links.new(lp.outputs["Is Camera Ray"], ma.inputs[0]); n.links.new(lp.outputs["Is Transmission Ray"], ma.inputs[1])
    n.links.new(ma.outputs[0], mx.inputs[0]); n.links.new(ref.outputs[0], mx.inputs[1]); n.links.new(ve.outputs[0], mx.inputs[2])
    n.links.new(mx.outputs[0], sal.inputs[0])


def sombra(z=0.0, lado=60):
    """Piso que sólo recibe sombra."""
    bpy.ops.mesh.primitive_plane_add(size=lado, location=(0, 0, z))
    o = bpy.context.object
    m, _, _ = principled("piso", Base_Color=(0.8, 0.8, 0.8, 1), Roughness=1.0)
    o.data.materials.append(m)
    o.is_shadow_catcher = True
    return o


def cubos(lista):
    """(semilla, x, y, lado, giro en z, inclinación)"""
    for k, x, y, l, g, i in lista:
        hielo(k, l, (x, y, l * 0.5 + 0.02 + abs(math.sin(math.radians(i))) * l * 0.32), (math.radians(i), math.radians(i * 0.6), math.radians(g)))


def imagen_atras(ruta, y, z, ancho, fuerza=1.0):
    im = bpy.data.images.load(os.path.abspath(ruta))
    alto = ancho * im.size[1] / im.size[0]
    # hacia abajo sigue el último color de la foto, para que se vea detrás del canto del mesón
    v = [(-ancho / 2, y, z - alto * 1.5), (ancho / 2, y, z - alto * 1.5), (ancho / 2, y, z + alto / 2), (-ancho / 2, y, z + alto / 2)]
    m = bpy.data.materials.new("pared"); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    sal, em, te = n.new("ShaderNodeOutputMaterial"), n.new("ShaderNodeEmission"), n.new("ShaderNodeTexImage")
    te.image, te.extension = im, "EXTEND"
    em.inputs[1].default_value = fuerza
    l.new(te.outputs[0], em.inputs[0]); l.new(em.outputs[0], sal.inputs[0])
    return malla("pared", v, [(0, 1, 2, 3)], (m,), [(0, -1), (1, -1), (1, 1), (0, 1)], None, False)


def vaso(x, y):
    """Vaso de vidrio con bebida y hielo."""
    vid, nt, p = principled("vidrio", Base_Color=(1, 1, 1, 1), Roughness=0.0, IOR=1.46, Transmission_Weight=1.0); deja_pasar(nt, p, 0.9)
    beb, nt, p = principled("bebida", Base_Color=lineal("#5a1d08"), Roughness=0.0, IOR=1.34, Transmission_Weight=1.0); deja_pasar(nt, p, 0.35)
    pf = suavizar([(0.001, 0.0), (2.6, 0.0), (2.95, 0.12), (3.08, 0.5), (3.25, 4.0), (3.5, 9.0), (3.62, 11.4), (3.58, 11.55), (3.46, 11.5), (3.34, 9.0), (3.08, 4.0), (2.9, 0.95), (2.6, 0.72), (0.001, 0.7)], 8)
    li = suavizar([(0.001, 0.72), (2.58, 0.74), (2.88, 0.97), (3.06, 4.0), (3.29, 8.2), (3.30, 8.32), (3.18, 8.24), (2.6, 8.2), (0.001, 8.2)], 8)
    e = bpy.data.objects.new("vaso", None); bpy.context.collection.objects.link(e)
    for o in (torno("vidrio", pf, 128, (vid,), lambda z: 0, False), torno("bebida", li, 128, (beb,), lambda z: 0, False)):
        o.parent = e
    for k, dx, dy, dz, l, r in ((41, -1.25, -0.5, 8.1, 2.0, (0.3, 0.2, 0.5)), (42, 1.15, -0.8, 8.3, 1.9, (0.2, 0.5, 1.1)), (43, 0.1, 1.2, 8.35, 2.0, (0.5, 0.1, 0.2)), (44, 0.1, -1.0, 6.4, 1.9, (0.8, 0.3, 0.7))):
        h = hielo(k, l, (dx, dy, dz), r); h.parent = e
    bur, nt, p = principled("burbujas", Base_Color=(1, 1, 1, 1), Roughness=0.0, IOR=1.0, Transmission_Weight=1.0); deja_pasar(nt, p)
    az = np.random.default_rng(5)
    A, B = 10, 6
    pl = np.array([(math.sin(math.pi * j / B) * math.cos(2 * math.pi * i / A), math.sin(math.pi * j / B) * math.sin(2 * math.pi * i / A), math.cos(math.pi * j / B)) for j in range(B + 1) for i in range(A)])
    ca = [(j * A + i, (j + 1) * A + i, (j + 1) * A + (i + 1) % A, j * A + (i + 1) % A) for j in range(B) for i in range(A)]
    V, C = [], []
    for _ in range(420):
        z = 1.2 + 6.8 * az.random()
        th = az.random() * 2 * math.pi
        rad = np.interp(z, [0.97, 4.0, 8.2], [2.88, 3.06, 3.29]) - 0.06
        r = 0.018 + 0.045 * az.random() ** 2
        b0 = len(V); V.extend(np.array((rad * math.cos(th), rad * math.sin(th), z)) + pl * r); C.extend(tuple(b0 + k for k in f) for f in ca)
    for _ in range(260):
        th, r = az.random() * 2 * math.pi, 0.04 + 0.10 * az.random() ** 2
        rad = 3.26 - r - 0.35 * az.random() ** 3
        b0 = len(V); V.extend(np.array((rad * math.cos(th), rad * math.sin(th), 8.25)) + pl * r); C.extend(tuple(b0 + k for k in f) for f in ca)
    malla("burbujas", V, C, (bur,)).parent = e
    e.location = (x, y, 0)
    return e


def meson_acero():
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, -15, 0))  # el canto de atrás queda en y = 15
    o = bpy.context.object
    m, nt, p = principled("acero", Base_Color=lineal("#8f8a86"), Metallic=1.0, Roughness=0.34, Anisotropic=0.6)
    n, l = nt.nodes, nt.links
    tc, mp, ru, bu, ra = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping"), n.new("ShaderNodeTexNoise"), n.new("ShaderNodeBump"), n.new("ShaderNodeMapRange")
    mp.inputs["Scale"].default_value = (0.25, 26, 1)
    ru.inputs["Scale"].default_value, ru.inputs["Detail"].default_value = 3.0, 8
    bu.inputs["Strength"].default_value, bu.inputs["Distance"].default_value = 0.10, 0.02
    ra.inputs[3].default_value, ra.inputs[4].default_value = 0.22, 0.46
    l.new(tc.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], ru.inputs[0]); l.new(ru.outputs[0], bu.inputs["Height"])
    l.new(bu.outputs[0], p.inputs["Normal"]); l.new(ru.outputs[0], ra.inputs[0]); l.new(ra.outputs[0], p.inputs["Roughness"])
    o.data.materials.append(m)
    return o


def charco(mat, semilla, cuantas, zona, evita):
    """Gotitas de agua sobre el mesón."""
    az = np.random.default_rng(semilla)
    V, C = [], []
    A, B = 18, 5
    pl = [(0.0, 0.0, 1.0)] + [(math.sin(t) * math.cos(2 * math.pi * i / A), math.sin(t) * math.sin(2 * math.pi * i / A), math.cos(t)) for t in [j / B * math.pi / 2 for j in range(1, B + 1)] for i in range(A)]
    pl = np.array(pl)
    cc = [(0, 1 + i, 1 + (i + 1) % A) for i in range(A)] + [(1 + j * A + i, 1 + (j + 1) * A + i, 1 + (j + 1) * A + (i + 1) % A, 1 + j * A + (i + 1) % A) for j in range(B - 1) for i in range(A)]
    puestas = []
    while len(puestas) < cuantas:
        r = 0.05 + 0.42 * az.random() ** 4
        x, y = zona[0] + (zona[1] - zona[0]) * az.random(), zona[2] + (zona[3] - zona[2]) * az.random()
        if any((x - a) ** 2 + (y - b) ** 2 < (c + r) ** 2 for a, b, c in evita) or any((x - a) ** 2 + (y - b) ** 2 < (c + r) ** 2 for a, b, c in puestas):
            continue
        puestas.append((x, y, r))
        f, k = az.random() * 6.28, az.integers(2, 4)
        q = pl.copy()
        an = np.arctan2(q[:, 1], q[:, 0])
        q[:, :2] *= (1 + 0.16 * np.cos(k * an + f))[:, None]
        b0 = len(V); V.extend(q * (r, r * (0.8 + 0.4 * az.random()), 0.05 + r * 0.22) + (x, y, 0.0)); C.extend(tuple(b0 + i for i in fa) for fa in cc)
    return malla("charco", V, C, (mat,))


def luz(nombre, pos, hacia, ancho, alto, potencia, color=(1, 1, 1)):
    d = bpy.data.lights.new(nombre, "AREA")
    d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", ancho, alto, potencia, color
    o = bpy.data.objects.new(nombre, d)
    o.location = pos
    o.rotation_euler = (Vector(hacia) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = False
    bpy.context.collection.objects.link(o)
    return o


def camara(pos, hacia, lente, foco=None, diafragma=None):
    d = bpy.data.cameras.new("cam")
    d.lens, d.sensor_width = lente, 36
    d.sensor_fit = "VERTICAL"
    d.sensor_height = 36
    d.clip_end = 1000
    o = bpy.data.objects.new("cam", d)
    o.location = pos
    o.rotation_euler = (Vector(hacia) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    if foco is not None:
        d.dof.use_dof = True
        d.dof.focus_distance = foco
        d.dof.aperture_fstop = diafragma
    bpy.context.collection.objects.link(o)
    bpy.context.scene.camera = o
    return o


def malla(nombre, v, caras, mats=(), uv=None, indice=None, suave=True):
    m = bpy.data.meshes.new(nombre)
    m.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(map(int, c)) for c in caras])
    if uv is not None:
        capa = m.uv_layers.new(name="UV")
        capa.data.foreach_set("uv", np.asarray(uv, np.float32).ravel())
    for x in mats:
        m.materials.append(x)
    if indice is not None:
        m.polygons.foreach_set("material_index", np.asarray(indice, np.int32))
    if suave:
        m.polygons.foreach_set("use_smooth", np.ones(len(m.polygons), bool))
    m.update()
    o = bpy.data.objects.new(nombre, m)
    bpy.context.collection.objects.link(o)
    return o


def principled(nombre, **v):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    n = m.node_tree.nodes
    p = next(x for x in n if x.type == "BSDF_PRINCIPLED")
    for k, x in v.items():
        p.inputs[k.replace("_", " ")].default_value = x
    return m, m.node_tree, p


def suavizar(puntos, pasos=10):
    """Curva Catmull-Rom centrípeta por los puntos del perfil."""
    p = np.asarray(puntos, float)
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    sal = []
    for i in range(1, len(q) - 2):
        p0, p1, p2, p3 = q[i - 1:i + 3]
        t0 = 0.0
        t1 = t0 + max(np.linalg.norm(p1 - p0), 1e-6) ** 0.5
        t2 = t1 + max(np.linalg.norm(p2 - p1), 1e-6) ** 0.5
        t3 = t2 + max(np.linalg.norm(p3 - p2), 1e-6) ** 0.5
        for t in np.linspace(t1, t2, pasos, endpoint=False):
            a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
            a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
            a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
            b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
            b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
            sal.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    sal.append(p[-1])
    return np.array(sal)


# Perfiles en cm (radio, altura)
CUERPO = [(2.35, 0.02), (2.52, 0.10), (2.66, 0.30), (2.92, 0.62), (3.18, 0.98), (3.29, 1.32), (R, 1.75), (R, 4.0), (R, 7.0), (R, 9.6),
          (3.29, 9.98), (3.20, 10.35), (3.04, 10.75), (2.87, 11.12), (2.74, 11.42), (2.68, 11.62)]
BORDE = [(2.68, 11.62), (2.70, 11.70), (2.79, 11.76), (2.845, 11.86), (2.85, 12.02), (2.81, 12.15), (2.72, 12.20), (2.64, 12.15), (2.60, 12.0),
         (2.55, 11.72), (2.50, 11.56), (2.43, 11.50), (2.36, 11.56), (2.32, 11.70), (2.24, 11.76), (1.6, 11.77), (0.8, 11.78), (0.001, 11.78)]
CULO = [(0.001, 0.95), (0.9, 0.86), (1.6, 0.62), (2.05, 0.26), (2.22, 0.05), (2.35, 0.02)]
Z0, Z1 = 0.55, 11.25  # la franja pintada
E0, E1 = 0.35, 11.0   # lo que cubre la etiqueta


def torno(nombre, perfil, seg, mats, material_de, con_uv=True):
    n = len(perfil)
    ang = np.linspace(0, 2 * np.pi, seg + 1)
    v = np.array([(r * math.sin(a), -r * math.cos(a), z) for a in ang[:-1] for r, z in perfil])
    caras, uv, ind = [], [], []
    for j in range(seg):
        for i in range(n - 1):
            a, b = j * n + i, ((j + 1) % seg) * n + i
            caras.append((a, b, b + 1, a + 1))
            u0, u1 = j / seg, (j + 1) / seg
            w0, w1 = [(perfil[k][1] - E0) / (E1 - E0) for k in (i, i + 1)]
            uv += [(u0, w0), (u1, w0), (u1, w1), (u0, w1)]
            ind.append(material_de((perfil[i][1] + perfil[i + 1][1]) / 2))
    return malla(nombre, v, caras, mats, uv if con_uv else None, ind)


def deja_pasar(nt, p, cuanto=0.94):
    """El agua y el hielo no tapan la luz de lo que tienen debajo."""
    n, l = nt.nodes, nt.links
    sal = next(x for x in n if x.type == "OUTPUT_MATERIAL")
    lp, tr, mx = n.new("ShaderNodeLightPath"), n.new("ShaderNodeBsdfTransparent"), n.new("ShaderNodeMixShader")
    tr.inputs[0].default_value = (cuanto, cuanto, cuanto, 1)
    l.new(lp.outputs["Is Shadow Ray"], mx.inputs[0])
    l.new(p.outputs[0], mx.inputs[1]); l.new(tr.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], sal.inputs[0])


def materiales():
    pin, nt, p = principled("pintura", Roughness=0.30, Coat_Weight=1.0, Coat_Roughness=0.06, Coat_IOR=1.5)
    n, l = nt.nodes, nt.links
    et, ti = n.new("ShaderNodeTexImage"), n.new("ShaderNodeTexImage")
    et.image = bpy.data.images.load(os.path.join(AQUI, "etiqueta.png"))
    ti.image = bpy.data.images.load(os.path.join(AQUI, "tinta.png"))
    ti.image.colorspace_settings.name = "Non-Color"
    for t in (et, ti):
        t.interpolation, t.extension = "Cubic", "EXTEND"
    l.new(et.outputs[0], p.inputs["Base Color"])
    inv = n.new("ShaderNodeMapRange")  # tinta blanca = mate; rojo = metalizado
    inv.inputs[1].default_value, inv.inputs[2].default_value = 0, 1
    inv.inputs[3].default_value, inv.inputs[4].default_value = 0.62, 0.0
    l.new(ti.outputs[0], inv.inputs[0])
    l.new(inv.outputs[0], p.inputs["Metallic"])
    # Película de frío: una rugosidad que varía
    tc, ru, ra = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeTexNoise"), n.new("ShaderNodeMapRange")
    ru.inputs["Scale"].default_value = 1.6
    ru.inputs["Detail"].default_value = 4
    ra.inputs[3].default_value, ra.inputs[4].default_value = 0.20, 0.40
    l.new(tc.outputs["Object"], ru.inputs[0]); l.new(ru.outputs[0], ra.inputs[0]); l.new(ra.outputs[0], p.inputs["Roughness"])
    alu, _, _ = principled("aluminio", Base_Color=lineal("#d9dadd"), Metallic=1.0, Roughness=0.24)
    tapa, _, _ = principled("tapa", Base_Color=lineal("#d3d5d8"), Metallic=1.0, Roughness=0.33)
    agua, nt, p = principled("agua", Base_Color=(1, 1, 1, 1), Roughness=0.0, IOR=1.33, Transmission_Weight=1.0)
    deja_pasar(nt, p)
    return pin, alu, tapa, agua


def anillo_tapa(mat):
    """La argolla para abrir."""
    c = bpy.data.curves.new("argolla", "CURVE")
    c.dimensions, c.fill_mode = "2D", "BOTH"
    c.extrude, c.bevel_depth, c.bevel_resolution = 0.030, 0.040, 3

    def contorno(w, h, cy, punta, giro=1):
        s = c.splines.new("BEZIER")
        k = 0.5523
        pts = [(0, cy + h, w * k * punta, 0), (w, cy, 0, -h * k), (0, cy - h, -w * k, 0), (-w, cy, 0, h * k)]
        s.bezier_points.add(3)
        for b, (x, y, dx, dy) in zip(s.bezier_points, pts[::giro]):
            b.co = (x, y, 0)
            b.handle_left_type = b.handle_right_type = "FREE"
            b.handle_left, b.handle_right = (x - dx * giro, y - dy * giro, 0), (x + dx * giro, y + dy * giro, 0)
        s.use_cyclic_u = True
    contorno(0.80, 1.22, 0.0, 0.9)
    contorno(0.50, 0.50, -0.55, 1.0)
    o = bpy.data.objects.new("argolla", c)
    c.materials.append(mat)
    o.location = (0, 0.12, 11.93)
    o.rotation_euler = (math.radians(2.0), 0, 0)
    bpy.context.collection.objects.link(o)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.24, location=(0, 0.62, 11.90), segments=32, ring_count=16)
    r = bpy.context.object
    r.scale = (1, 1, 0.5)
    r.data.materials.append(mat)
    r.data.polygons.foreach_set("use_smooth", np.ones(len(r.data.polygons), bool))
    return [o, r]


def gotas(mat, perfil, semilla=7, repetir=2, n=(1700, 520, 95)):
    """Condensación: gotas de agua pegadas a la lata, sin encimarse. Se repite cada media vuelta."""
    az = np.random.default_rng(semilla)
    pz, pr = perfil[:, 1], perfil[:, 0]
    orden = np.argsort(pz)
    pz, pr = pz[orden], pr[orden]
    celdas, puestas = {}, []

    def libre(x, y, r):
        cx, cy = int(x / 0.45), int(y / 0.45)
        for i in range(cx - 1, cx + 2):
            for j in range(cy - 1, cy + 2):
                for (a, b, c) in celdas.get((i, j), ()):
                    if (a - x) ** 2 + (b - y) ** 2 < ((c + r) * 1.05) ** 2:
                        return False
        return True
    media = math.pi * R
    for cuantas, (a, b), estira in zip(n[::-1], ((0.105, 0.185), (0.05, 0.10), (0.018, 0.046)), (1.35, 1.15, 1.05)):
        hechas = intentos = 0
        while hechas < cuantas and intentos < cuantas * 30:
            intentos += 1
            r = a + (b - a) * az.random() ** 1.7
            x, y = az.random() * media, 0.55 + az.random() * 10.75
            if x < 0.2 or x > media - 0.2 or not libre(x, y, r):
                continue
            celdas.setdefault((int(x / 0.45), int(y / 0.45)), []).append((x, y, r))
            puestas.append((x, y, r, 1 + (estira - 1) * az.random() * 1.6, az.random()))
            hechas += 1
    A, B = 14, 5
    plantilla = [(0.0, 0.0, 1.0)]
    for j in range(1, B + 1):
        t = j / B * math.pi / 2
        plantilla += [(math.sin(t) * math.cos(2 * math.pi * i / A), math.sin(t) * math.sin(2 * math.pi * i / A), math.cos(t)) for i in range(A)]
    P = np.array(plantilla)
    cc = [(0, 1 + i, 1 + (i + 1) % A) for i in range(A)]
    for j in range(B - 1):
        for i in range(A):
            a0, b0 = 1 + j * A + i, 1 + j * A + (i + 1) % A
            cc.append((a0, a0 + A, b0 + A, b0))
    V, C = [], []
    for vuelta in range(repetir):
        for (x, y, r, e, q) in puestas:
            th = x / R + vuelta * math.pi
            rad = np.interp(y, pz, pr)
            dr = (np.interp(y + 0.05, pz, pr) - np.interp(y - 0.05, pz, pr)) / 0.1
            nor = Vector((math.sin(th), -math.cos(th), -dr)).normalized()
            tan = Vector((math.cos(th), math.sin(th), 0))
            sub = nor.cross(tan)
            if sub.z < 0:
                sub = -sub
            p = P.copy()
            # más ancha abajo, como cuelga una gota
            p[:, 0] *= 1 - 0.16 * p[:, 1] * (e - 1) * 3
            alto = r * (0.40 + 0.18 * q)
            c0 = np.array((rad * math.sin(th), -rad * math.cos(th), y))
            w = c0 + np.outer(p[:, 0] * r, tan) + np.outer(p[:, 1] * r * e, sub) + np.outer(p[:, 2] * alto - alto * 0.10, nor)
            b0 = len(V)
            V.extend(w)
            C.extend(tuple(b0 + k for k in f) for f in cc)
    o = malla("gotas", V, C, (mat,))
    return o


def lata(semilla=7, con_gotas=True):
    """Devuelve (lo que gira, lo que queda quieto): la tapa no gira, así la vuelta se cierra cada 180°."""
    pin, alu, tapa, agua = materiales()
    cu, bo, cl = suavizar(CUERPO, 12), suavizar(BORDE, 8), suavizar(CULO, 8)
    cuerpo = torno("cuerpo", cu, 288, (pin, alu), lambda z: 0 if Z0 < z < Z1 else 1)
    borde = torno("borde", bo, 200, (tapa,), lambda z: 0, False)
    culo = torno("culo", cl, 160, (alu,), lambda z: 0, False)
    giran, quietas = [cuerpo], [borde, culo] + anillo_tapa(tapa)
    if con_gotas:
        giran.append(gotas(agua, cu, semilla))
    eje, base = bpy.data.objects.new("eje", None), bpy.data.objects.new("base", None)
    for e in (eje, base):
        bpy.context.collection.objects.link(e)
    eje.parent = base
    for o in giran:
        o.parent = eje
    for o in quietas:
        o.parent = base
    # la cara con el logo (u = 0,25) mira a la cámara
    eje.rotation_euler.z = -math.pi / 2
    return eje, base


def hielo(semilla, lado=2.4, pos=(0, 0, 0), giro=(0, 0, 0)):
    az = np.random.default_rng(semilla)
    bpy.ops.mesh.primitive_cube_add(size=lado, location=pos)
    o = bpy.context.object
    o.scale = 1 + (az.random(3) - 0.5) * 0.22
    o.rotation_euler = giro
    b = o.modifiers.new("b", "BEVEL"); b.width, b.segments = lado * 0.13, 5
    s = o.modifiers.new("s", "SUBSURF"); s.levels = s.render_levels = 3
    t = bpy.data.textures.new("t%d" % semilla, "CLOUDS"); t.noise_scale = lado * 0.55
    d = o.modifiers.new("d", "DISPLACE"); d.texture, d.strength, d.texture_coords = t, lado * 0.10, "LOCAL"
    m, nt, p = principled("hielo%d" % semilla, Base_Color=(0.97, 0.99, 1, 1), Roughness=0.02, IOR=1.31, Transmission_Weight=1.0)
    n, l = nt.nodes, nt.links
    tc, r1, bu, rr = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeTexNoise"), n.new("ShaderNodeBump"), n.new("ShaderNodeMapRange")
    r1.inputs["Scale"].default_value, r1.inputs["Detail"].default_value = 1.5, 6
    bu.inputs["Strength"].default_value, bu.inputs["Distance"].default_value = 0.35, 0.10
    rr.inputs[1].default_value, rr.inputs[2].default_value, rr.inputs[3].default_value, rr.inputs[4].default_value = 0.45, 0.7, 0.0, 0.22
    l.new(tc.outputs["Object"], r1.inputs[0]); l.new(r1.outputs[0], bu.inputs["Height"]); l.new(bu.outputs[0], p.inputs["Normal"])
    l.new(r1.outputs[0], rr.inputs[0]); l.new(rr.outputs[0], p.inputs["Roughness"])
    deja_pasar(nt, p)
    o.data.materials.append(m)
    # Corazón blanquecino con burbujas, como el hielo de verdad
    bl, _, _ = principled("aire%d" % semilla, Base_Color=(1, 1, 1, 1), Roughness=0.0, IOR=1 / 1.31, Transmission_Weight=1.0)
    A, B = 10, 6
    pl = np.array([(math.sin(math.pi * j / B) * math.cos(2 * math.pi * i / A), math.sin(math.pi * j / B) * math.sin(2 * math.pi * i / A), math.cos(math.pi * j / B)) for j in range(B + 1) for i in range(A)])
    ca = [(j * A + i, (j + 1) * A + i, (j + 1) * A + (i + 1) % A, j * A + (i + 1) % A) for j in range(B) for i in range(A)]
    V, C = [], []
    for _ in range(150):
        c = np.clip(az.normal(0, 0.17, 3), -0.33, 0.33) * lado
        r = lado * (0.006 + 0.022 * az.random() ** 3)
        b0 = len(V)
        V.extend(c + pl * r * (1, 1, 1 + 2.4 * az.random()))
        C.extend(tuple(b0 + k for k in f) for f in ca)
    q = malla("aire", V, C, (bl,))
    q.parent = o
    return o


def estudio(tinte=(1, 1, 1)):
    mundo(0.62, 0.26, tinte)
    luz("grande", (-17, -13, 12), (0, 0, 6.5), 7, 24, 2600)
    luz("tira", (15, -9, 8), (0, 0, 6), 2.6, 24, 1700)
    luz("frente", (3, -34, 15), (0, 0, 6), 16, 16, 3600)
    luz("piso", (0, -13, -7), (0, 0, 2), 14, 6, 420)
    luz("arriba", (0, -4, 24), (0, 0, 8), 14, 10, 1000)
    luz("contra-i", (-13, 14, 9), (0, 0, 6), 5, 20, 1500, (1, 0.95, 0.88))
    luz("contra-d", (13, 13, 9), (0, 0, 6), 5, 20, 1700, (1, 0.95, 0.88))


def rango(t):
    a, _, b = t.partition("-")
    return range(int(a), int(b or a) + 1)


def principal():
    ap = argparse.ArgumentParser()
    ap.add_argument("toma"); ap.add_argument("salida")
    ap.add_argument("--ancho", type=int, default=480); ap.add_argument("--alto", type=int, default=860)
    ap.add_argument("--muestras", type=int, default=96); ap.add_argument("--cuadros", type=rango, default=range(0, 1))
    ap.add_argument("--total", type=int, default=30); ap.add_argument("--semilla", type=int, default=1)
    ap.add_argument("--color", default="#E4000F")
    ap.add_argument("--fondo"); ap.add_argument("--giro", type=float, default=0.0); ap.add_argument("--ladeo", type=float, default=0.0)
    a = ap.parse_args()
    s = escena(a.ancho, a.alto, a.muestras, a.toma != "meson")
    if a.toma in ("giro", "sola"):
        eje, base = lata()
        estudio()
        d = 62
        el = math.radians(9)
        camara((0, -d * math.cos(el), 6.1 + d * math.sin(el)), (0, 0, 6.1), 150)
        if a.toma == "giro":
            for k in a.cuadros:
                eje.rotation_euler.z = -math.pi / 2 - math.pi * k / a.total
                s.render.filepath = a.salida % k
                bpy.ops.render.render(write_still=True)
            return
        eje.rotation_euler.z = -math.pi / 2 + math.radians(a.giro)
        base.rotation_euler.y = math.radians(a.ladeo)
        base.location = (0, 0, 0)
    elif a.toma == "portada":
        s.cycles.film_transparent_glass = False
        eje, base = lata()
        eje.rotation_euler.z = -math.pi / 2 + math.radians(a.giro)
        base.rotation_euler = (math.radians(-1), math.radians(a.ladeo), 0)
        estudio(); mundo_color(a.color, 0.66, 0.24)
        cubos(((11, -3.9, -1.6, 2.7, 24, 0), (12, -1.2, -4.6, 2.5, -18, 0), (13, 2.3, -4.2, 2.8, 38, 0), (14, 4.7, -1.0, 2.6, 8, 0), (15, -5.9, 1.2, 2.4, 55, 0), (16, 0.7, -6.6, 1.9, 12, 0), (17, 4.9, -4.0, 1.8, -30, 0)))
        sombra()
        d, el = 66, math.radians(13)
        camara((0, -d * math.cos(el), 5.7 + d * math.sin(el)), (0, 0, 5.7), 142)
    elif a.toma == "meson":
        _, _, _, agua = materiales()
        eje, base = lata()
        eje.rotation_euler.z = -math.pi / 2 + math.radians(a.giro)
        base.location = (-2.5, 0, 0)
        vaso(4.6, 3.6)
        meson_acero()
        cubos(((21, -6.8, -1.2, 2.5, 20, 0), (22, -5.2, -4.2, 2.2, -24, 0), (23, 0.8, -3.9, 2.6, 36, 0), (24, 3.5, -2.8, 2.2, 5, 0), (25, -8.8, 1.8, 2.4, 50, 0)))
        charco(agua, 3, 150, (-13, 13, -10, 3), [(-2.5, 0, 3.0), (4.6, 3.6, 3.2), (-6.8, -1.2, 1.8), (-5.2, -4.2, 1.6), (0.8, -3.9, 1.9), (3.5, -2.8, 1.6), (-8.8, 1.8, 1.7)])
        imagen_atras(a.fondo, 30, 13.2, 37, 1.1)
        mundo(0.62, 0.20, (1.0, 0.97, 0.93))
        luz("ventana", (-20, -10, 17), (-1, 0, 5), 12, 20, 3300, (1, 0.96, 0.9))
        luz("tira", (16, -8, 10), (-1, 0, 6), 3, 22, 1500)
        luz("frente", (2, -34, 17), (-1, 0, 6), 16, 16, 2300)
        luz("contra", (10, 20, 18), (0, 0, 4), 12, 8, 2600, (1, 0.9, 0.75))
        d, el = 58, math.radians(12)
        camara((0, -d * math.cos(el), 7.6 + d * math.sin(el)), (0, 0, 7.6), 90, d - 3.2, 0.075)
    elif a.toma == "hielo":
        s.cycles.film_transparent_glass = False
        az = np.random.default_rng(a.semilla * 31)
        hielo(a.semilla, 2.4, (0, 0, 0), tuple(az.random(3) * 1.4))
        mundo_color(a.color, 0.9, 0.3)
        luz("grande", (-9, -8, 9), (0, 0, 0), 7, 7, 900)
        luz("contra", (6, 10, 6), (0, 0, 0), 6, 8, 900)
        luz("abajo", (4, -6, -8), (0, 0, 0), 5, 5, 260)
        camara((0, -40, 6), (0, 0, 0), 300)
    s.render.filepath = a.salida
    bpy.ops.render.render(write_still=True)


principal()
