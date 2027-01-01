"""Los envases que se dan vuelta y muestran su etiqueta: las tomas en 3D de «Con todas sus letras».

  python scripts/fotos/giros.py --que web --toma entra --artes <carpeta> --salida <carpeta> [--ancho 1300] [--muestras 20] [--cuadros 0,5]

«--que» es un envase (web, apps, bots, reels, video o medida), «imanes» (los íconos que se pegan en la etiqueta) o «lupa».
Tomas de un envase, siempre girando hacia el mismo lado:
  entra    llega de canto y se acomoda de frente
  vuelta   toma impulso y se da vuelta; el cuadro que sigue es «atras»
  atras    la espalda, quieta y más grande, con la etiqueta en blanco: encima va la de verdad, que se escribe sola
  sale     se va de canto: ahí mismo entra el siguiente
Todo sale recortado y con su sombra, como los teléfonos de telefonos.py. En la carpeta de artes tienen que estar las
láminas de artes.mjs y las etiquetas que imprime scripts/video/etiquetas.mjs (etiqueta-<servicio>-antes, -despues y -blanca).
"""

import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import taller  # noqa: E402
import telefonos  # noqa: E402
from envases import *  # noqa: E402,F403
from telefonos import ALTO, ANCHO, Image, alisar, cuadro, juntar, neutral, ocupan, set_, srgb, tirar, world_to_camera_view  # noqa: E402

ETIQUETA = 960 / 1480  # Ancho por alto, como en scripts/video/etiquetas.css.
DE_FRENTE = -14.0  # Grados: se ve un poco el costado.
CUADROS = {"entra": 10, "vuelta": 10, "atras": 1, "sale": 5}
# Cómo se arma cada uno (con el grosor centrado en su eje), cuánto se agranda para que todos se vean del mismo porte,
# el ancho de la etiqueta y la altura de su centro, dónde queda la espalda y cuánto mide.
ENVASES = {
    "web": (web_cerrada, 0.70, 1.19, 0.962, 0.26, (2.43, 1.924, 0.02)),
    "apps": (lambda g: apps_parada(g, (0, 0.125, 0))[0], 0.645, 1.24, 1.38, 0.125, (1.41, 2.79, 0.25)),
    "bots": (bots_exhibido, 0.90, 1.20, 1.0, 0.45, (1.4, 2.0, 0.008)),
    "reels": (reels_caja, 3.33, 0.31, 0.27, 0.175, (0.35, 0.54, 0.006)),
    "video": (video_funda, 0.947, 0.95, 0.95, 0.135, (1.05, 1.9, 0.012)),
    "medida": (medida_tarjeta, 0.977, 1.05, 0.87, 0.008, (1.30, 1.842, 0.06)),
}


def angulo(toma, n):
    """Hacia dónde mira el envase: 0 es de frente y 180, de espaldas."""
    if toma == "entra":
        return DE_FRENTE - (90 + DE_FRENTE) * math.exp(-n / 2.0) * math.cos(TAU * n / 12)
    if toma == "vuelta":
        if n < 2.6:
            return DE_FRENTE - 9 * math.sin(math.pi / 2 * max(n, 0) / 2.6)
        u = (n - 2.6) / 7.4
        return DE_FRENTE - 9 + (180 + 9 - DE_FRENTE) * u * u * (3 - 2 * u) ** 0.86
    if toma == "sale":
        return 180 + 90 * (max(n, 0) / 5) ** 2
    return 180.0


def salto(toma, n):
    if toma == "entra":
        return 0.15 * max(0.0, 1 - ((n + 0.3) / 4) ** 2) + (0.018 * math.sin(math.pi * (n - 3.7) / 2.8) if 3.7 < n < 6.5 else 0.0)
    if toma == "vuelta":
        return 0.13 * max(0.0, math.sin(math.pi * (n - 2.4) / 7.6)) if n > 2.4 else 0.0
    if toma == "sale":
        return 0.15 * (max(n, 0) / 5) ** 1.6
    return 0.0


def armar(que, lamina_):
    """El envase en su eje de giro, con la espalda impresa y su etiqueta pegada. Devuelve el eje y la etiqueta."""
    hace, k, ancho, centro, y, (w, h, r) = ENVASES[que]
    eje = grupo()
    todo = grupo((0, 0, 0), eje)
    todo.scale = (k, k, k)
    hace(todo)
    forma = redondo(w - 0.006, h - 0.006, r, 0, h / 2)
    if que == "medida":
        forma = forma.difference(redondo(0.34, 0.075, 0.037, 0, h - 0.075))
    espalda = extruir(forma, 0.0024 / k, 0.0004, impreso(f"{que}-atras", 0.42, 0.25), todo, (0, y + 0.0014 / k, 0))
    plano_uv(espalda, -w, h, (0, 2), (0, h / 2))  # Se lee desde atrás.
    etiqueta = calca(lamina_, ancho, ancho / ETIQUETA, 0.014 * ancho, todo, (0, y + 0.0042 / k, centro), giro=(0, 0, math.pi), rugosidad=0.5, barniz=0.12, relieve=0.03)
    return eje, etiqueta


def esquinas(s, cam, etiqueta, que):
    """Dónde cae la etiqueta en el cuadro: arriba a la izquierda, arriba a la derecha, abajo a la derecha y abajo a la izquierda."""
    _, _, ancho, *_ = ENVASES[que]
    dg = bpy.context.evaluated_depsgraph_get()
    m, w, h = etiqueta.evaluated_get(dg).matrix_world, ancho / 2, ancho / ETIQUETA / 2
    return [[round(v.x, 6), round(1 - v.y, 6)] for v in (world_to_camera_view(s, cam, m @ Vector((x, 0, z))) for x, z in ((-w, h), (w, h), (w, -h), (-w, -h)))]


def envase(a):
    s = sala(a.ancho, a.muestras, round(a.ancho * ALTO / ANCHO))
    papel_, cam = set_()
    como = "quieto" if a.toma == "atras" else "entra"  # Con qué cuidado se calcula.
    suelta = os.path.join(SALIDA, f"vacio-{a.que}-{a.toma}-{os.getpid()}.exr")
    vacio = tirar(suelta, a.muestras, talla=telefonos.SOMBRA[como])[..., :3].mean(-1)
    os.remove(suelta)
    antes = set(s.objects)
    eje, etiqueta = armar(a.que, "etiqueta-blanca" if a.toma == "atras" else f"etiqueta-{a.que}-{'despues' if a.toma == 'sale' else 'antes'}")
    productos = [o for o in s.objects if o not in antes and o.type == "MESH"]
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    for n in range(-1, CUADROS[a.toma] + 1):
        eje.rotation_euler[2], eje.location[2] = G(angulo(a.toma, n)), salto(a.toma, n)
        eje.keyframe_insert("rotation_euler", frame=n)
        eje.keyframe_insert("location", frame=n)
    s.render.use_motion_blur, s.render.motion_blur_shutter = a.toma != "atras", 0.5
    for n in map(int, a.cuadros.split(",")) if a.cuadros else range(CUADROS[a.toma]):
        s.frame_set(n)
        ruta = os.path.join(SALIDA, f"{a.que}-{a.toma}-{n:02d}")
        gira = abs(angulo(a.toma, n + 0.25) - angulo(a.toma, n - 0.25)) * 2  # Grados por cuadro: lo que pasa rápido se calcula más chico.
        color, alfa, queda, _ = cuadro(ruta, papel_, productos, vacio, a.muestras, como, 0 if gira > 12 else 9, ocupan(s, cam, productos, n))
        if como == "entra":
            color, alfa = alisar(color, alfa)
        else:
            json.dump({"etiqueta": esquinas(s, cam, etiqueta, a.que)}, open(os.path.join(SALIDA, f"{a.que}-atras.json"), "w"))
        juntar(color, alfa, queda, ruta + ".webp")
        print("cuadro", a.que, a.toma, n, flush=True)


def suelto(ruta, ancho, alto, muestras, mira, distancia, lente=85):
    """Algo visto desde arriba, recortado y sin sombra: esa se la pone el video."""
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y, s.render.film_transparent = ancho, alto, True
    for o in [o for o in s.objects if o.type == "CAMERA"]:
        bpy.data.objects.remove(o)
    camara_foto(mira, distancia, 89.9, 0, lente, f=0)
    x = tirar(ruta + "-t.exr", muestras)
    os.remove(ruta + "-t.exr")
    color, alfa = np.maximum(x[..., :3], 0), np.clip(x[..., 3], 0, 1)
    c = np.clip(srgb(neutral(color / np.maximum(alfa, 1e-3)[..., None] * 1.05)), 0, 1)
    Image.fromarray((np.dstack([c, alfa]) * 255 + 0.5).astype(np.uint8)).save(ruta + ".webp", quality=94, method=4, exact=False)


def luz_de_mesa():
    sol((-3.2, 3.4, 6.0), 1.05, 4)
    cielo(0.42, 0.55)
    carton((-1.6, 2.4, 4.2), (0, 0, 0), 1.5, 2.6, 5.0)
    carton((3.2, -1.2, 3.4), (0, 0, 0), 0.7, 2.6, 1.6)


def reflejos(hacia):
    """El cromo necesita un mundo con claros y oscuros que reflejar: franjas, desde el lado de la luz hasta el contrario."""
    n = bpy.context.scene.world.node_tree
    n.nodes.clear()
    nuevo = lambda t: n.nodes.new("ShaderNode" + t)  # noqa: E731
    sal, luz, brillo, rayo, mezcla, donde, punto_, rampa = map(nuevo, ("OutputWorld", "Background", "Background", "LightPath", "MixShader", "TexCoord", "VectorMath", "ValToRGB"))
    luz.inputs[1].default_value = 0.42
    punto_.operation = "DOT_PRODUCT"
    punto_.inputs[1].default_value = Vector(hacia).normalized()
    e = rampa.color_ramp.elements
    for k, (x, v) in enumerate(((0.0, 0.16), (0.34, 0.05), (0.47, 0.42), (0.56, 0.95), (0.63, 0.30), (0.78, 0.72), (0.93, 1.0))):
        (e[k] if k < 2 else e.new(x)).position = x
        e[k].color = (v * 0.97, v * 0.985, v, 1)
    centra = nodo_suelto(n, "Math", 0.5, 0.5)
    n.links.new(donde.outputs["Generated"], punto_.inputs[0])
    n.links.new(punto_.outputs["Value"], centra.inputs[0])
    n.links.new(centra.outputs[0], rampa.inputs[0])
    n.links.new(rampa.outputs[0], brillo.inputs[0])
    n.links.new(rayo.outputs["Is Glossy Ray"], mezcla.inputs[0])
    n.links.new(luz.outputs[0], mezcla.inputs[1])
    n.links.new(brillo.outputs[0], mezcla.inputs[2])
    n.links.new(mezcla.outputs[0], sal.inputs[0])


def nodo_suelto(arbol, tipo, por, mas):
    m = arbol.nodes.new("ShaderNode" + tipo)
    m.operation = "MULTIPLY_ADD"
    m.inputs[1].default_value, m.inputs[2].default_value = por, mas
    return m


def imanes(a):
    """Los íconos de las etiquetas, brillantes y con relieve, como imanes de refrigerador."""
    guion = json.load(open(os.path.join(RAIZ, "data/guion-letras.json")))
    cuales = sorted({tuple(x[:2]) for e in guion["etiquetas"].values() for x in e.get("trae", e.get("hacemos"))})
    for nombre, color in cuales:
        sala(420, a.muestras, 420)
        luz_de_mesa()
        g = grupo()
        cuerpo = plastico(C[color], 0.17, 0.75, 0.05, f"iman-{color}", poro=0)
        pbr(cuerpo, Coat_Roughness=0.03)
        extruir(redondo(1, 1, 0.27), 0.30, 0.11, cuerpo, g, (0, 0, 0.15), acostada=True, resolucion=8)
        relieve = plastico(NOCHE if color in ("amarillo", "celeste") else BLANCO, 0.24, 0.5, 0.0, "relieve", poro=0)
        r = 0.024  # Sin puntas más finas que el canto.
        extruir(icono(nombre, 0.72).buffer(-r, 8).buffer(2 * r, 8).buffer(-r, 8), 0.075, 0.018, relieve, g, (0, 0, 0.318), acostada=True, resolucion=4)
        suelto(os.path.join(SALIDA, f"iman-{nombre}-{color}"), 420, 420, a.muestras, (0, 0, 0.2), 4.4, 142)
        print("iman", nombre, color, flush=True)


def la_lupa(a):
    """La lupa vista desde arriba. El vidrio sale casi transparente: por ahí se agranda la letra chica."""
    sala(1000, a.muestras, 2000)
    luz_de_mesa()
    reflejos((-0.55, 0.62, 0.56))
    cromo, mango = metal("#f1f3f7", 0.07, "cromo"), plastico(C["amarillo"], 0.20, 0.6, 0.05, "mango", poro=0)
    toro(0.1755, 0.0155, cromo)
    toro(0.1605, 0.0045, metal("#8d93a3", 0.2, "labio"))
    lente = esfera(1, vidrio("lente", 0.02, 0.01, 1.5), lados=96)
    lente.scale = (0.160, 0.160, 0.022)
    cilindro(0.0185, 0.075, cromo, None, (0, -0.222, 0), bisel=0.004)
    cilindro(0.0285, 0.018, plastico(C["azul"], 0.2, 0.6, 0, "anillo", poro=0), None, (0, -0.262, 0), bisel=0.005)
    cilindro(0.0345, 0.40, mango, None, (0, -0.470, 0), bisel=0.024)
    toro(0.0352, 0.0035, plastico(C["azul"], 0.2, 0.6, 0, "anillo-2", poro=0), None, (0, -0.628, 0), (math.pi / 2, 0, 0))
    suelto(os.path.join(SALIDA, "lupa"), 1000, 2000, a.muestras, (0, -0.242, 0), 3.2, 258)
    print("lupa", flush=True)


if __name__ == "__main__":
    a = argumentos(que="web", toma="entra", ancho=1300, muestras=20, artes="", salida=".", cuadros="")
    taller.ARTES, SALIDA = a.artes, os.path.abspath(a.salida)
    os.makedirs(SALIDA, exist_ok=True)
    {"imanes": imanes, "lupa": la_lupa}.get(a.que, envase)(a)
