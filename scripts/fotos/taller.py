"""El estudio de fotos: papel de fondo, sol duro, cartulina impresa, plásticos y cámara. Una unidad son 10 cm.

Reutiliza las piezas de scripts/3d. Necesita Blender como módulo de Python (bpy), shapely y scipy.
"""

import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "3d"))

from piezas import *  # noqa: E402,F403
import bmesh  # noqa: E402  (existe recién cuando bpy está cargado)
from shapely.geometry import MultiPolygon, Polygon  # noqa: E402

ARTES = ""  # Carpeta con el arte impreso que deja artes.mjs.
PAPELES = {}  # El papel rebota su propio color: estos tintes compensan para que en la foto se vea el de la marca.
G = math.radians


# ---------- materiales ----------
def lineal_de(x):
    """De sRGB (0 a 1) a lineal."""
    x = np.asarray(x, float)
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def nodo(mat, tipo, entradas=None, **atributos):
    """Un nodo de sombreado; las entradas pueden ser valores o salidas de otros nodos."""
    n = mat.node_tree.nodes.new("ShaderNode" + tipo)
    for k, v in atributos.items():
        setattr(n, k, v)
    for k, v in (entradas or {}).items():
        if isinstance(v, bpy.types.NodeSocket):
            mat.node_tree.links.new(v, n.inputs[k])
        else:
            n.inputs[k].default_value = v
    return n


def pbr(mat, **entradas):
    """Cambia entradas del Principled; los guiones bajos son espacios."""
    p = mat.node_tree.nodes["Principled BSDF"]
    for k, v in entradas.items():
        k = k.replace("_", " ")
        if isinstance(v, bpy.types.NodeSocket):
            mat.node_tree.links.new(v, p.inputs[k])
        else:
            p.inputs[k].default_value = v
    return p


def _tinte(color):
    return (*lineal(color), 1) if isinstance(color, str) else (*color, 1)


def rugoso(mat, escala, fuerza, detalle=4, distancia=0.01, aspereza=0.6):
    """Relieve fino de la superficie: fibra de papel, poro de espuma, molde de plástico."""
    donde = nodo(mat, "TexCoord").outputs["Object"]
    ruido = nodo(mat, "TexNoise", {"Vector": donde, "Scale": escala, "Detail": detalle, "Roughness": aspereza})
    pbr(mat, Normal=nodo(mat, "Bump", {"Height": ruido.outputs[0], "Strength": fuerza, "Distance": distancia}).outputs[0])
    return ruido


def papel(color, nombre="papel"):
    m = material(nombre, color, 0.82)
    pbr(m, Specular_IOR_Level=0.22)
    rugoso(m, 42, 0.10, 7, 0.006)
    return m


def cartulina(color, nombre="cartulina", rugosidad=0.5, barniz=0.0):
    m = material(nombre, color, rugosidad, barniz=barniz)
    pbr(m, Specular_IOR_Level=0.35)
    rugoso(m, 30, 0.05, 5, 0.004)
    return m


def plastico(color, rugosidad=0.3, barniz=0.0, subsup=0.06, nombre="plastico", poro=0.03):
    m = material(nombre, color, rugosidad, barniz=barniz, subsup=subsup)
    pbr(m, Subsurface_Scale=0.06) if subsup else None
    if poro:
        r = rugoso(m, 26, poro, 3, 0.004)
        pbr(m, Roughness=nodo(m, "MapRange", {"Value": r.outputs[0], "From Min": 0.3, "From Max": 0.7, "To Min": rugosidad * 0.86, "To Max": rugosidad * 1.16}).outputs[0])
    return m


def metal(color="#d9dce2", rugosidad=0.24, nombre="metal"):
    m = material(nombre, color, rugosidad, metal=1.0)
    rugoso(m, 60, 0.02, 3, 0.002)
    return m


def arte(nombre):
    return bpy.data.images.load(os.path.join(ARTES, nombre + ".png"), check_existing=True)


def impreso(nombre, rugosidad=0.4, barniz=0.2, base=None, relieve=0.04, imagen=None, rgh_barniz=0.16):
    """Papel o plástico con su arte impreso. Si el arte es transparente, `base` es lo que se ve debajo."""
    m = material(f"impreso-{nombre}", "#ffffff", rugosidad, barniz=barniz)
    tex = nodo(m, "TexImage", image=imagen or arte(nombre), extension="EXTEND", interpolation="Cubic")
    color = tex.outputs["Color"]
    if base:
        mezcla = nodo(m, "Mix", data_type="RGBA")
        m.node_tree.links.new(tex.outputs["Alpha"], mezcla.inputs[0])
        mezcla.inputs[6].default_value = _tinte(base)
        m.node_tree.links.new(color, mezcla.inputs[7])
        color = mezcla.outputs[2]
    pbr(m, Base_Color=color, Coat_Roughness=rgh_barniz, Specular_IOR_Level=0.4)
    if relieve:
        rugoso(m, 34, relieve, 5, 0.004)
    return m


def vidrio(nombre="vidrio", humo=0.0, rugosidad=0.03, reflejo=1.0):
    """Lámina transparente con reflejo: ventana de una caja, de una cinta o de una lupa. Al sol lo deja pasar."""
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    pasa = nodo(m, "BsdfTransparent", {"Color": (*(np.ones(3) * (1 - humo)), 1)})
    brillo = nodo(m, "BsdfGlossy", {"Color": (1, 1, 1, 1), "Roughness": rugosidad})
    canto = nodo(m, "LayerWeight", {"Blend": 0.5}).outputs["Facing"]
    quinta = nodo(m, "Math", {0: canto, 1: 5.0}, operation="POWER").outputs[0]
    cuanto = nodo(m, "Math", {0: quinta, 1: 0.9 * reflejo, 2: 0.05 * reflejo}, operation="MULTIPLY_ADD").outputs[0]
    luz = nodo(m, "Math", {0: 1.0, 1: nodo(m, "LightPath").outputs["Is Shadow Ray"]}, operation="SUBTRACT").outputs[0]
    mezcla = nodo(m, "MixShader", {0: nodo(m, "Math", {0: cuanto, 1: luz}, operation="MULTIPLY").outputs[0], 1: pasa.outputs[0], 2: brillo.outputs[0]})
    m.node_tree.links.new(mezcla.outputs[0], nodo(m, "OutputMaterial").inputs[0])
    return m


# ---------- formas ----------
def redondo(w, h, r, cx=0.0, cz=0.0):
    """Rectángulo redondeado como polígono, para sumar y restar."""
    return Polygon(rect_redondo(w, h, r, 10, cx, cz))


def extruir(forma, fondo, bisel, mat, padre=None, pos=(0, 0, 0), giro=(0, 0, 0), resolucion=4, acostada=False, nombre="forma"):
    """Extruye un polígono con sus agujeros. De pie mira a -y; acostada, mira hacia arriba."""
    partes = list(forma.geoms) if isinstance(forma, MultiPolygon) else [forma]
    obs = []
    for f in partes:
        f = f.simplify(0.0004)
        ob = contorno(list(f.exterior.coords)[:-1], fondo, min(bisel, fondo / 2 - 0.0005), mat, nombre, [list(h.coords)[:-1] for h in f.interiors], resolucion)
        if acostada:
            ob.data.transform(Euler((-math.pi / 2, 0, 0)).to_matrix().to_4x4())
        ob.parent, ob.location, ob.rotation_euler = padre, pos, giro
        obs.append(ob)
    return obs[0] if len(obs) == 1 else obs


def plano_uv(ob, w, h, ejes=(0, 2), centro=(0, 0)):
    """UV por proyección: la imagen cubre un rectángulo de w × h centrado."""
    me = ob.data
    capa = me.uv_layers.active or me.uv_layers.new()
    co = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    idx = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", idx)
    uv = np.stack([(co[idx, ejes[0]] - centro[0]) / w + 0.5, (co[idx, ejes[1]] - centro[1]) / h + 0.5], 1)
    capa.data.foreach_set("uv", uv.astype(np.float32).ravel())
    return ob


def caja(w, d, h, caras, canto=0.01, padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """Una caja cerrada apoyada en su base, con un material por cara: frente, atras, izq, der, arriba y abajo."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = (v.co.x * w, v.co.y * d, (v.co.z + 0.5) * h)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=canto, segments=4, profile=0.5, affect="EDGES")
    nombres = ("frente", "atras", "izq", "der", "arriba", "abajo")
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        n = f.normal
        k = max(range(3), key=lambda i: abs(n[i]))
        cara = {0: "der" if n.x > 0 else "izq", 1: "atras" if n.y > 0 else "frente", 2: "arriba" if n.z > 0 else "abajo"}[k]
        f.material_index = nombres.index(cara)
        f.smooth = True
        for c in f.loops:
            x, y, z = c.vert.co.x / w + 0.5, c.vert.co.y / d + 0.5, c.vert.co.z / h
            c[uv].uv = {"frente": (x, z), "atras": (1 - x, z), "izq": (1 - y, z), "der": (y, z), "arriba": (x, y), "abajo": (x, 1 - y)}[cara]
    me = bpy.data.meshes.new("caja")
    bm.to_mesh(me)
    bm.free()
    defecto = caras.get("todas")
    for n in nombres:
        me.materials.append(caras.get(n, defecto))
    ob = bpy.data.objects.new("caja", me)
    bpy.context.scene.collection.objects.link(ob)
    mod = ob.modifiers.new("normales", "WEIGHTED_NORMAL")
    mod.keep_sharp = True
    ob.parent, ob.location, ob.rotation_euler = padre, pos, giro
    return ob


def calca(nombre, w, h, r, padre, pos, mat=None, giro=(0, 0, 0), **k):
    """Una etiqueta o pegatina: lámina con arte, apenas despegada de lo que hay detrás."""
    ob = lamina(w, h, r, mat or impreso(nombre, **k), padre, pos)
    ob.rotation_euler = giro
    return ob


def toro(radio, grosor, mat, padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=radio, minor_radius=grosor, major_segments=96, minor_segments=24)
    ob = bpy.context.object
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.data.materials.append(mat)
    ob.parent, ob.location, ob.rotation_euler = padre, pos, giro
    return ob


def cinta(camino, ancho, mat, padre=None, largo_imagen=1.0, sube=(0, 0, 1), concavo=0.0, pasos=1, inicio=0.0):
    """Una tira flexible que sigue un camino. La u avanza con el largo real, así el arte nunca se estira."""
    p = [Vector(c) for c in camino]
    n = len(p)
    s = [0.0]
    for a, b in zip(p, p[1:]):
        s.append(s[-1] + (b - a).length)
    verts, uvs = [], []
    lados = pasos + 1
    for i in range(n):
        t = (p[min(i + 1, n - 1)] - p[max(i - 1, 0)]).normalized()
        arriba = Vector(sube(i / (n - 1)) if callable(sube) else sube)
        lado = (arriba - t * arriba.dot(t)).normalized()  # A lo ancho de la tira.
        normal = t.cross(lado)
        for j in range(lados):
            v = j / pasos
            verts.append(p[i] + lado * ancho * (v - 0.5) + normal * concavo * (1 - (2 * v - 1) ** 2))
            uvs.append((inicio + s[i] / largo_imagen, v))
    caras = [(i * lados + j, (i + 1) * lados + j, (i + 1) * lados + j + 1, i * lados + j + 1) for i in range(n - 1) for j in range(pasos)]
    me = bpy.data.meshes.new("cinta")
    me.from_pydata(verts, [], caras)
    capa = me.uv_layers.new()
    for c in me.loops:
        capa.data[c.index].uv = uvs[c.vertex_index]
    me.materials.append(mat)
    for f in me.polygons:
        f.use_smooth = True
    ob = bpy.data.objects.new("cinta", me)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent = padre
    return ob


def suave(ob, niveles=2):
    m = ob.modifiers.new("suave", "SUBSURF")
    m.levels = m.render_levels = niveles
    return ob


# ---------- el set ----------
def set_papel(nombre, y=6.0, radio=3.0, ancho=60, techo=40, mat=None):
    """Papel sin fin: suelo, curva y pared en una sola pieza."""
    perfil = [(-40.0, 0.0), (y - radio, 0.0)]
    perfil += [(y - radio + radio * math.sin(a), radio - radio * math.cos(a)) for a in np.linspace(0, math.pi / 2, 40)[1:]]
    perfil += [(y, techo)]
    verts = [(x, py, pz) for py, pz in perfil for x in (-ancho / 2, ancho / 2)]
    caras = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(perfil) - 1)]
    me = bpy.data.meshes.new("papel")
    me.from_pydata(verts, [], caras)
    for f in me.polygons:
        f.use_smooth = True
    me.materials.append(mat or papel(tuple(PAPELES[nombre]) if nombre in PAPELES else C[nombre]))
    ob = bpy.data.objects.new("papel", me)
    bpy.context.scene.collection.objects.link(ob)
    ob["set"] = True
    ob.visible_shadow = False  # La pared no le tapa el sol a nadie.
    return ob


def sol(desde, fuerza=1.0, angulo=1.1, color="#fffaf3"):
    """El sol: `fuerza` 1 deja el papel que le da de frente en su color exacto."""
    d = bpy.data.lights.new("sol", "SUN")
    d.energy, d.angle, d.color = fuerza * math.pi, G(angulo), tuple(lineal(color))
    ob = bpy.data.objects.new("sol", d)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = (-Vector(desde)).to_track_quat("-Z", "Y").to_euler()
    return ob


def lavado(ob, desde, fuerza, angulo=30):
    """Luz que solo le llega al papel y no hace sombras: empareja la pared cuando el sol viene de atrás."""
    luz = sol(desde, fuerza, angulo)
    solo, nada = bpy.data.collections.new("solo-papel"), bpy.data.collections.new("sin-sombras")
    solo.objects.link(ob)
    luz.light_linking.receiver_collection, luz.light_linking.blocker_collection = solo, nada
    return luz


def cielo(relleno=0.25, brillo=0.5, tono="#eef3ff"):
    """Relleno parejo de la sala. Los objetos brillantes ven, además, los cartones de `carton`."""
    s = bpy.context.scene
    n = s.world.node_tree
    n.nodes.clear()
    sal, luz, reflejo, rayo, mezcla = (n.nodes.new("ShaderNode" + t) for t in ("OutputWorld", "Background", "Background", "LightPath", "MixShader"))
    luz.inputs[0].default_value = reflejo.inputs[0].default_value = (*lineal(tono), 1)
    luz.inputs[1].default_value, reflejo.inputs[1].default_value = relleno, brillo
    n.links.new(rayo.outputs["Is Glossy Ray"], mezcla.inputs[0])
    n.links.new(luz.outputs[0], mezcla.inputs[1])
    n.links.new(reflejo.outputs[0], mezcla.inputs[2])
    n.links.new(mezcla.outputs[0], sal.inputs[0])


def carton(pos, mira, ancho, alto, brillo=3.0, color="#ffffff"):
    """Cartón iluminado que solo se ve en los reflejos: dibuja el brillo de plásticos y barnices."""
    m = material("carton", "#000000", 1, emite=brillo)
    pbr(m, Emission_Color=_tinte(color), Specular_IOR_Level=0)
    bpy.ops.mesh.primitive_plane_add(size=1, location=pos)
    ob = bpy.context.object
    ob.scale = (ancho, alto, 1)
    ob.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat("Z", "Y").to_euler()
    ob.data.materials.append(m)
    ob.visible_camera = ob.visible_diffuse = ob.visible_shadow = ob.visible_transmission = ob.visible_volume_scatter = False
    ob["set"] = True
    return ob


def camara_foto(mira, distancia, altura, giro=0.0, lente=85, foco=None, f=11.0, sube=0.0, lado=0.0):
    """Cámara de producto. `altura` y `giro` en grados alrededor de lo que mira; `f`, el diafragma real."""
    a, g = G(altura), G(giro)
    mira = Vector(mira)
    pos = mira + Vector((math.sin(g) * math.cos(a), -math.cos(g) * math.cos(a), math.sin(a))) * distancia
    ob = camara(pos, mira, lente, (lado, sube))
    ob.data.clip_end = 400
    ob.data.dof.use_dof = f > 0
    ob.data.dof.focus_distance = (Vector(foco) - pos).length if foco is not None else distancia
    ob.data.dof.aperture_fstop = max(f, 0.1) / 10  # Una unidad son 10 cm.
    ob.data.dof.aperture_blades = 9
    return ob


def sala(ancho, muestras, alto=None):
    """Escena vacía en vertical 9:16, lista para foto."""
    s = escena(ancho, alto or round(ancho * 16 / 9), muestras)
    c = s.cycles
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 8, 4, 4, 6, 24
    c.adaptive_threshold = 0.015
    c.sample_clamp_indirect = 4
    s.view_layers[0].cycles.denoising_store_passes = False
    return s


def disparar(ruta, muestras_mascara=48):
    """La foto en lineal (EXR) y la silueta de los productos, para poner el título por detrás de ellos."""
    s = bpy.context.scene
    render(ruta + ".exr", exr=True)
    del_set = [o for o in s.objects if o.get("set")]
    visto = [(o, o.visible_camera) for o in del_set]
    for o in del_set:
        o.visible_camera = False
    c = s.cycles
    guarda = (c.samples, c.use_denoising, c.max_bounces, c.use_adaptive_sampling)
    c.samples, c.use_denoising, c.max_bounces, c.use_adaptive_sampling = muestras_mascara, False, 0, False
    s.render.film_transparent = True
    render(ruta + "-mascara.png")
    s.render.film_transparent = False
    c.samples, c.use_denoising, c.max_bounces, c.use_adaptive_sampling = guarda
    for o, v in visto:
        o.visible_camera = v
