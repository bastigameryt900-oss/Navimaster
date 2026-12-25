"""La puerta de la portada: el arco del logo con el sol dentro.

Se calcula la luz por separado (ambiente de noche, ambiente de día y el sol a
varias alturas) y se guarda todo en una sola imagen gris. El sombreador de la app
(lib/escena/sombreador.ts) la mezcla en directo, así el sol se puede arrastrar.

    python portada.py --salida /tmp/pasadas            calcula las pasadas
    python portada.py --salida /tmp/pasadas --montar 1 solo vuelve a montar la lámina
"""

import json

from PIL import Image

from estudio import *

a = argumentos(salida="", montar=0, ancho=720, alto=800, muestras=160)
RADIO, Y_SOL = 0.66, 0.1
ALTURAS = [-0.66, -0.55, -0.44, -0.33, -0.22, -0.11, 0.0, 0.16, 0.32, 0.48, 0.64, 0.79]
CAMARA, MIRA, LENTE = (0, -10.2, 3.0), (0, 0, 1.12), 66
BLANCO, HONDO = 0.8, 0.95  # Reflexión del suelo y grosor del arco.


def montar_escena(arco):
    s = escena(a.ancho, a.alto, a.muestras, transparente=True)
    s.cycles.adaptive_threshold = 0.012
    suelo(material("suelo", (BLANCO,) * 3, 0.5))
    contorno(silueta_a(), HONDO, 0.08, arco())
    camara(CAMARA, MIRA, LENTE)
    return s


def clara():
    return material("clara", (BLANCO,) * 3, 0.55)


def oscura():
    return material("oscura", TINTA, 0.34, barniz=0.35)


def lampara_de_dia():
    d = bpy.data.lights.new("dia", "SUN")
    d.energy, d.angle = 2.0, math.radians(32)
    ob = bpy.data.objects.new("dia", d)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = Vector((0.55, 0.5, -1.0)).to_track_quat("-Z", "Y").to_euler()


def calcular():
    os.makedirs(a.salida, exist_ok=True)
    r = lambda n: render(os.path.join(a.salida, f"{n}.exr"), True)
    # Ambiente de noche: arco claro bajo una bóveda uniforme.
    montar_escena(clara)
    mundo("#ffffff", 1.0)
    r("noche")
    # Ambiente de día: arco de tinta satinado, bóveda más una luz alta que da sombra.
    montar_escena(oscura)
    mundo("#ffffff", 0.55)
    lampara_de_dia()
    area((-5, -7, 6), (0, 0, 1.4), 4, 260, "#ffffff")
    r("dia_arco")
    montar_escena(oscura)
    mundo("#ffffff", 0.55)
    lampara_de_dia()
    r("dia")
    # Máscara del arco y profundidad (y) de lo que se ve, para saber qué tapa al sol.
    s = montar_escena(clara)
    mundo("#000000", 0)
    s.cycles.use_denoising = False
    s.cycles.samples = 64
    for ob in bpy.data.objects:
        if ob.type != "MESH":
            continue
        m = bpy.data.materials.new("dato")
        m.use_nodes = True
        n = m.node_tree
        n.nodes.clear()
        sal, em = n.nodes.new("ShaderNodeOutputMaterial"), n.nodes.new("ShaderNodeEmission")
        n.links.new(em.outputs[0], sal.inputs[0])
        if ob.name.startswith("forma"):
            g, sep, map_ = n.nodes.new("ShaderNodeNewGeometry"), n.nodes.new("ShaderNodeSeparateXYZ"), n.nodes.new("ShaderNodeMapRange")
            n.links.new(g.outputs["Position"], sep.inputs[0])
            n.links.new(sep.outputs["Y"], map_.inputs[0])
            map_.inputs[1].default_value, map_.inputs[2].default_value = -HONDO / 2, HONDO / 2
            comb = n.nodes.new("ShaderNodeCombineColor")
            comb.inputs[0].default_value = 1
            n.links.new(map_.outputs[0], comb.inputs[1])
            n.links.new(comb.outputs[0], em.inputs[0])
        else:
            em.inputs[0].default_value = (0, 0, 0, 1)
        ob.data.materials.clear()
        ob.data.materials.append(m)
    r("datos")
    # El sol a cada altura.
    montar_escena(clara)
    mundo("#000000", 0)
    luz = punto((0, Y_SOL, 0), RADIO, 900, "#ffffff")
    for i, z in enumerate(ALTURAS[1:], 1):
        luz.location.z = z
        r(f"sol{i:02}")


def montar():
    lee = lambda n: leer_exr(os.path.join(a.salida, f"{n}.exr"))
    noche, dia, arco, datos = lee("noche"), lee("dia"), lee("dia_arco"), lee("datos")
    m = np.clip(datos[..., 0], 0, 1)
    gris = lambda x: x[..., :3].mean(-1)
    # El suelo lejano vale 1: el color de la página lo pone el sombreador.
    borde = lambda x: float(np.median(gris(x)[int(a.alto * 0.9) :, : a.ancho // 12]))
    n = gris(noche) / borde(noche) + (1 - noche[..., 3])
    d_suelo = gris(dia) / borde(dia) + (1 - dia[..., 3])
    d = d_suelo * (1 - m) + gris(arco) * m * 4  # El arco es muy oscuro: se guarda ampliado.
    prof = np.where(m > 0.02, datos[..., 1] / np.maximum(m, 0.02), 0)
    soles = [np.zeros((a.alto, a.ancho))]
    for i in range(1, len(ALTURAS)):
        soles.append(np.sqrt(1 - np.exp(-gris(lee(f"sol{i:02}")) * 0.6)))
    casillas = [*soles, np.clip(n, 0, 1.25) / 1.25, np.clip(d, 0, 1.25) / 1.25, m, np.clip(prof, 0, 1)]
    filas = [np.concatenate(casillas[f * 4 : f * 4 + 4], 1) for f in range(4)]
    lamina = (np.clip(np.concatenate(filas, 0), 0, 1) * 255 + 0.5).astype(np.uint8)
    fuera = os.path.join(RAIZ, "public", "media")
    os.makedirs(fuera, exist_ok=True)
    Image.fromarray(lamina, "L").convert("RGB").save(os.path.join(fuera, "puerta.webp"), quality=92, method=6)
    np.save(os.path.join(a.salida, "lamina.npy"), np.stack(casillas))
    # Base de la cámara para que el sombreador dibuje el sol justo donde está su luz.
    f = (Vector(MIRA) - Vector(CAMARA)).normalized()
    der = f.cross(Vector((0, 0, 1))).normalized()
    arr = der.cross(f)
    json.dump(
        {
            "ancho": a.ancho,
            "alto": a.alto,
            "ojo": CAMARA,
            "frente": [round(v, 6) for v in f],
            "derecha": [round(v, 6) for v in der],
            "arriba": [round(v, 6) for v in arr],
            "medioAncho": round(18 / LENTE, 6),
            "radio": RADIO,
            "ySol": Y_SOL,
            "hondo": HONDO,
            "alturas": ALTURAS,
        },
        open(os.path.join(RAIZ, "lib", "escena", "puerta.json"), "w"),
        indent=2,
    )
    print("lámina", lamina.shape, os.path.getsize(os.path.join(fuera, "puerta.webp")) // 1024, "KB")


if not a.montar:
    calcular()
montar()
