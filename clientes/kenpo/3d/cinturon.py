"""El cinturón de Kenpo en 3D: cinta que se barre por una curva, con costuras de verdad.
Se dibuja en tela blanca, en dos pasadas (luz y brillo); el color de cada grado se pone después con tenir.py.

  python cinturon.py altura.npy salida/ --pieza todo|nudo|franja|sombra|puntas|colgante|rollo [--escala 60] [--muestras 64]
Unidad: 1 = 1 cm. El cinturón mide 4 cm de alto.
"""
import argparse, math, os, sys
import bpy
import numpy as np
from mathutils import Vector

GRUESO = 0.46


def suave(p, n):
    """Catmull-Rom centrípeta por los puntos p, con n muestras a paso parejo."""
    p = np.asarray(p, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    sal = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1], p[i], p[i + 1], p[i + 2]
        t0, t1 = 0.0, np.linalg.norm(b[:3] - a[:3]) ** 0.5 + 1e-6
        t2 = t1 + np.linalg.norm(c[:3] - b[:3]) ** 0.5 + 1e-6
        t3 = t2 + np.linalg.norm(d[:3] - c[:3]) ** 0.5 + 1e-6
        t = np.linspace(t1, t2, 60, endpoint=False)[:, None]
        A1 = (t1 - t) / (t1 - t0) * a + (t - t0) / (t1 - t0) * b
        A2 = (t2 - t) / (t2 - t1) * b + (t - t1) / (t2 - t1) * c
        A3 = (t3 - t) / (t3 - t2) * c + (t - t2) / (t3 - t2) * d
        B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2
        B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3
        sal.append((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2)
    sal = np.vstack(sal + [p[-2][None]])
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(sal[:, :3], axis=0), axis=1))])
    q = np.linspace(0, s[-1], n)
    return np.stack([np.interp(q, s, sal[:, k]) for k in range(sal.shape[1])], 1), q


def cinta(nombre, puntos, material, u0=0.0, n=420, m=36, grueso=GRUESO, punta=(False, False), comba=0.20):
    """puntos: filas (x, y, z, ax, ay, az, ancho): centro de la cinta, dirección a lo ancho y ancho en cm."""
    c, s = suave(puntos, n)
    P, W, ancho = c[:, :3], c[:, 3:6].copy(), c[:, 6]
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    W -= (W * T).sum(1, keepdims=True) * T; W /= np.linalg.norm(W, axis=1, keepdims=True)
    N = np.cross(T, W)                       # cara de la cinta
    # Sección: una cápsula acolchada, plana al medio y redonda en los bordes.
    a = np.linspace(-1, 1, m)
    perfil = np.power(np.clip(1 - np.abs(a) ** 9, 0, 1), 0.5)
    cara = [(x, h * grueso / 2, (x + 1) / 2) for x, h in zip(a, perfil)]
    dorso = [(x, -h * grueso / 2, (x + 1) / 2) for x, h in zip(a[::-1], perfil[::-1])]
    sec = cara + dorso[1:-1]
    k = len(sec)
    corta = np.ones(n)
    if punta[0]: corta = np.minimum(corta, np.clip(s / 0.22, 0, 1) ** 0.5)
    if punta[1]: corta = np.minimum(corta, np.clip((s[-1] - s) / 0.22, 0, 1) ** 0.5)
    ver, uv = [], []
    for i in range(n):
        for x, h, v in sec:
            ver.append(P[i] + W[i] * (x * ancho[i] / 2) + N[i] * (h * max(corta[i], 0.04) + comba * (1 - x * x)))
            uv.append(((s[i] + u0) / 8.0, v))
    car = []
    for i in range(n - 1):
        for j in range(k):
            j2 = (j + 1) % k
            car.append((i * k + j, i * k + j2, (i + 1) * k + j2, (i + 1) * k + j))
    car += [tuple(range(k))[::-1], tuple((n - 1) * k + j for j in range(k))]
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([tuple(p) for p in ver], [], car)
    capa = me.uv_layers.new(name="UV")
    idx = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", idx)
    capa.data.foreach_set("uv", np.asarray(uv, np.float32)[idx].ravel())
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    me.materials.append(material)
    me.update(); me.validate()
    o = bpy.data.objects.new(nombre, me)
    bpy.context.collection.objects.link(o)
    return o


def tela(altura, pasada):
    h = np.load(altura)
    al, an = h.shape
    im = bpy.data.images.new("altura", an, al, float_buffer=True, is_data=True)
    px = np.ones((al, an, 4), np.float32); px[..., :3] = h[::-1, :, None]
    im.pixels.foreach_set(px.ravel()); im.update()
    m = bpy.data.materials.new("tela"); m.use_nodes = True
    t = m.node_tree; t.nodes.clear()
    sal = t.nodes.new("ShaderNodeOutputMaterial")
    uv = t.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UV"
    tex = t.nodes.new("ShaderNodeTexImage"); tex.image = im; tex.interpolation = "Cubic"
    bul = t.nodes.new("ShaderNodeBump"); bul.inputs["Strength"].default_value = 1.0
    bul.inputs["Distance"].default_value = 0.1
    t.links.new(uv.outputs[0], tex.inputs["Vector"]); t.links.new(tex.outputs["Color"], bul.inputs["Height"])
    if pasada == "luz":
        b = t.nodes.new("ShaderNodeBsdfDiffuse"); b.inputs["Color"].default_value = (0.62, 0.62, 0.62, 1)
        b.inputs["Roughness"].default_value = 0.4
        t.links.new(bul.outputs[0], b.inputs["Normal"]); t.links.new(b.outputs[0], sal.inputs[0])
    else:                                     # brillo del algodón: rasante y suave
        b = t.nodes.new("ShaderNodeBsdfPrincipled")
        b.inputs["Base Color"].default_value = (0, 0, 0, 1)
        b.inputs["Roughness"].default_value = 0.52
        b.inputs["Specular IOR Level"].default_value = 0.55
        b.inputs["Sheen Weight"].default_value = 0.35
        b.inputs["Sheen Roughness"].default_value = 0.45
        t.links.new(bul.outputs[0], b.inputs["Normal"]); t.links.new(b.outputs[0], sal.inputs[0])
    return m


def luces(horizontal=True):
    def area(nombre, pos, hacia, tam, fuerza):
        d = bpy.data.lights.new(nombre, "AREA"); d.shape = "RECTANGLE"
        d.size, d.size_y, d.energy = tam[0], tam[1], fuerza
        o = bpy.data.objects.new(nombre, d); o.location = pos
        o.rotation_euler = (Vector(hacia) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(o)
    # Lejanas y muy anchas a lo largo del eje x: así la franja se puede repetir sin que se note.
    area("clave", (0, -70, 110), (0, 0, -3), (420, 30), 560000)
    area("lado", (0, -150, 8), (0, 0, -3), (420, 60), 46000)
    area("contra", (0, 60, 90), (0, 0, -3), (420, 40), 120000)
    s = bpy.data.lights.new("sol", "SUN"); s.energy = 2.3; s.angle = math.radians(7)
    o = bpy.data.objects.new("sol", s); o.rotation_euler = Vector((0.62, 0.95, -0.92)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)


def escena(muestras):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"; s.render.film_transparent = True; s.render.use_persistent_data = True
    s.view_settings.view_transform = "Raw"
    c = s.cycles
    c.device = "CPU"; c.samples = muestras; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.03
    c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"
    c.max_bounces = c.diffuse_bounces = 3
    s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_depth = "16"
    s.render.image_settings.color_mode = "RGBA"
    s.world = bpy.data.worlds.new("mundo"); s.world.use_nodes = True
    f = s.world.node_tree.nodes.get("Background") or s.world.node_tree.nodes.new("ShaderNodeBackground")
    f.inputs[0].default_value = (1, 1, 1, 1); f.inputs[1].default_value = 0.10
    return s


def camara(s, x0, x1, z0, z1, escala, elev=0.0):
    an, al = x1 - x0, z1 - z0
    d = bpy.data.cameras.new("cam"); d.type = "ORTHO"; d.ortho_scale = max(an, al)
    d.sensor_fit = "HORIZONTAL" if an >= al else "VERTICAL"; d.clip_end = 1000
    o = bpy.data.objects.new("cam", d); bpy.context.collection.objects.link(o)
    centro = Vector(((x0 + x1) / 2, 0, (z0 + z1) / 2))
    dir_ = Vector((0, -math.cos(elev), math.sin(elev)))
    o.location = centro + dir_ * 200
    o.rotation_euler = (-dir_).to_track_quat("-Z", "Y").to_euler()
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = round(an * escala), round(al * escala)
    s.render.resolution_percentage = 100


def fr(x, z, y, a, ancho=4.0, giro=0.0):
    """Punto de una cinta vista de frente: a = ángulo del ancho en el plano de la cámara; giro = cuánto se tuerce."""
    a, g = math.radians(a), math.radians(giro)
    return (x, y, z, math.cos(a) * math.cos(g), math.sin(g), math.sin(a) * math.cos(g), ancho)


def armar(mat):
    """El cinturón amarrado, visto de frente (la cámara mira hacia +y)."""
    o = {}
    # Dos vueltas a la cintura: la de atrás asoma apenas por arriba.
    o["franja"] = [cinta("vuelta1", [fr(-40, 0, 0, 90), fr(-10, 0, 0, 90), fr(10, 0, 0, 90), fr(40, 0, 0, 90)], mat, u0=0, n=600)]
    o["franja"].append(cinta("vuelta2", [fr(-40, 0.40, 0.55, 90), fr(0, 0.40, 0.55, 90), fr(40, 0.40, 0.55, 90)], mat, u0=3.1, n=600))
    # La vuelta que llega por la izquierda se levanta y cruza por debajo del nudo.
    cruce = [fr(-9.4, 0.0, 0.16, 90), fr(-7.0, 0.0, 0.02, 90), fr(-5.0, 0.08, -0.30, 87), fr(-3.2, 0.10, -0.80, 80, 3.95),
             fr(-1.3, -0.35, -1.10, 68, 3.7), fr(0.8, -1.05, -0.95, 60, 3.4), fr(2.0, -1.9, -0.3, 58, 3.0), fr(2.4, -2.1, 0.6, 58, 2.8)]
    o["nudo"] = [cinta("cruce", cruce, mat, u0=6.6, n=300)]
    # El lazo que aprieta: sube por atrás, pasa por delante y se mete por abajo.
    lazo = [fr(1.75, 1.6, 1.45, 8, 3.7), fr(1.62, 2.72, 0.85, 8, 3.8), fr(1.40, 3.02, -0.30, 7, 3.85), fr(1.12, 2.35, -1.50, 4, 3.8),
            fr(0.62, 0.6, -1.98, -4, 3.65), fr(0.0, -1.25, -1.92, -13, 3.3), fr(-0.40, -2.55, -1.32, -21, 2.9), fr(-0.55, -2.95, -0.2, -23, 2.6),
            fr(-0.45, -2.3, 0.9, -20, 2.6)]
    o["nudo"].append(cinta("lazo", lazo, mat, u0=5.2, n=360, comba=0.30))
    # Las dos puntas.
    izq = [fr(0.9, 0.3, 0.1, 28, 3.6), fr(-0.6, -1.0, -0.55, 34, 3.7), fr(-2.1, -2.9, -0.95, 35, 3.9), fr(-3.55, -5.5, -1.05, 25, 4.0, 6),
           fr(-4.55, -8.4, -0.95, 14, 4.0, 11), fr(-5.0, -11.3, -0.8, 6, 4.0, 5)]
    der = [fr(-0.6, 0.3, 0.2, -30, 3.6), fr(1.0, -1.2, -0.45, -36, 3.7), fr(2.6, -3.2, -0.72, -34, 3.9), fr(3.95, -5.5, -0.85, -24, 4.0, -7),
           fr(4.75, -8.0, -0.80, -12, 4.0, -11), fr(5.1, -10.4, -0.7, -5, 4.0, -5)]
    o["punta-i"] = [cinta("punta-i", izq, mat, u0=2.0, n=420, punta=(False, True))]
    o["punta-d"] = [cinta("punta-d", der, mat, u0=4.4, n=420, punta=(False, True))]
    return o


def colgante(mat):
    p = [fr(0, 2, 0, 0, 4.0), fr(0, -4, 0, 0, 4.0, 4), fr(0.10, -10, -0.2, 0, 4.0, 10), fr(-0.05, -17, -0.1, 0, 4.0, -8), fr(0.05, -24, -0.35, 0, 4.0, 6), fr(0, -30, -0.2, 0, 4.0, 0)]
    return [cinta("colgante", p, mat, n=700, punta=(False, True))]


def rollo(mat):
    """Cinturón enrollado y puesto de canto: se ve la espiral por arriba."""
    pts = []
    vueltas, r0, paso = 6.70, 0.55, 0.53
    for k in range(int(vueltas * 20) + 1):
        a = k / 20 * 2 * math.pi
        r = r0 + paso * a / (2 * math.pi)
        pts.append((r * math.cos(a), r * math.sin(a), 0, 0, 0, 1, 4.0))
    a = vueltas * 2 * math.pi; r = r0 + paso * vueltas
    t = Vector((-math.sin(a), math.cos(a), 0)); b = Vector((r * math.cos(a), r * math.sin(a), 0))
    for d, c in ((1.3, 0.04), (2.8, 0.30), (4.6, 1.0), (6.2, 1.3)):
        q = b + t * d - Vector((math.cos(a), math.sin(a), 0)) * c * -0.55
        pts.append((q.x, q.y, 0, 0, 0, 1, 4.0))
    return [cinta("rollo", pts, mat, n=1500, m=24, grueso=0.44, punta=(True, True))]


def dibuja(s, ruta):
    """Dibuja y guarda los valores lineales en .npy (RGBA, float16)."""
    s.render.filepath = ruta + ".exr"; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(ruta + ".exr", check_existing=False); im.colorspace_settings.name = "Non-Color"
    an, al = im.size; px = np.empty(an * al * 4, np.float32); im.pixels.foreach_get(px)
    np.save(ruta + ".npy", px.reshape(al, an, 4)[::-1].astype(np.float16)); bpy.data.images.remove(im); os.remove(ruta + ".exr")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("altura"); ap.add_argument("salida")
    ap.add_argument("--pieza", default="todo"); ap.add_argument("--escala", type=float, default=60); ap.add_argument("--muestras", type=int, default=64)
    a = ap.parse_args()
    os.makedirs(a.salida, exist_ok=True)
    for pasada in ("luz", "brillo"):
        s = escena(a.muestras); mat = tela(a.altura, pasada); luces()
        if a.pieza in ("todo", "nudo", "franja", "puntas", "sombra"):
            o = armar(mat); camara(s, -8, 8, -12, 4, a.escala)
            grupos = {"todo": [("todo", list(o))], "nudo": [("nudo", ["nudo"])], "franja": [("franja", ["franja"])],
                      "puntas": [("punta-i", ["punta-i"]), ("punta-d", ["punta-d"])], "sombra": [("sombra", ["franja"])]}[a.pieza]
            if a.pieza == "sombra" and pasada == "brillo": continue       # solo interesa la sombra del nudo sobre la franja
            for nombre, ver in grupos:
                for g, obs in o.items():
                    for ob in obs:
                        # En el nudo, lo que queda delante de él se recorta: así las capas calzan justo al apilarlas.
                        ob.is_holdout = a.pieza == "nudo" and g not in ver
                        ob.visible_camera = g in ver or a.pieza == "nudo"
                        ob.hide_render = a.pieza == "franja" and g != "franja"
                dibuja(s, os.path.join(a.salida, f"{nombre}-{pasada}"))
        elif a.pieza == "colgante":
            colgante(mat); camara(s, -2.6, 2.6, -30.6, 0, a.escala)
            dibuja(s, os.path.join(a.salida, f"colgante-{pasada}"))
        elif a.pieza == "rollo":
            rollo(mat); camara(s, -6.2, 11, -6.4, 6.4, a.escala, elev=math.radians(38))
            dibuja(s, os.path.join(a.salida, f"rollo-{pasada}"))


if __name__ == "__main__":
    main()
