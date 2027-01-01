"""Los teléfonos disfrazados del reel: el food truck con su toldo, la academia con su cinturón y el estudio con su casco.

  python scripts/fotos/telefonos.py --traje toldo --toma entra --artes <carpeta> --tela altura.npy --salida <carpeta> [--ancho 1300] [--muestras 20] [--cuadros 0,5]

Cada cuadro sale recortado y con la pantalla calada: la página de verdad va por detrás y se asoma por el hueco.
Las sombras van en la misma imagen, así que se puede poner sobre un papel de cualquier color.
Tomas: «quieto» (un cuadro), «entra» (llega girando y se acomoda) y «sale» (toma impulso y se va).
Deja además <traje>-<toma>.json: dónde cae la pantalla en cada cuadro. «--traje papeles» hace los fondos.
Con «--colores 1» el cinturón sale en todos los grados.
"""

import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import taller  # noqa: E402
from taller import *  # noqa: E402,F403
from PIL import Image, ImageDraw  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402
from scipy.ndimage import binary_closing, binary_fill_holes, distance_transform_edt, gaussian_filter, uniform_filter  # noqa: E402

from revelar import lineal as a_lineal, neutral, revelar, srgb  # noqa: E402

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../clientes/kenpo/3d"))
import cinturon  # noqa: E402

PW, PH = 0.728, 0.728 * 844 / 390  # La pantalla, con la proporción de un teléfono de 390 × 844.
W, H, R = PW + 0.052, PH + 0.052, 0.125
ANCHO, ALTO = 1300, 1920  # El cuadro del reel y 110 píxeles más a cada lado, para que no se corten las sombras.
QUIETO = -7.0  # Grados: la cara mira un poco hacia el sol.
CUADROS = {"quieto": 1, "entra": 15, "sale": 8}
SOMBRA = {"quieto": 50, "entra": 36, "sale": 36}  # La sombra es suave: se calcula más chica, en porcentaje.
TELA = ""


# ---------- el teléfono ----------
def telefono_de_pie(padre):
    """De pie en el suelo y mirando a la cámara, con la pantalla calada."""
    gris = metal("#3b3f4a", 0.34, "marco")
    extruir(redondo(W, H, R), 0.08, 0.016, gris, padre, (0, 0, H / 2))
    extruir(redondo(W - 0.016, H - 0.016, R - 0.008), 0.012, 0.005, material("vidrio-negro", "#020203", 0.07, barniz=1.0), padre, (0, -0.038, H / 2))
    calado = bpy.data.materials.new("calado")
    calado.use_nodes = True
    calado.node_tree.nodes.clear()
    calado.node_tree.links.new(nodo(calado, "Holdout").outputs[0], nodo(calado, "OutputMaterial").inputs[0])
    lamina(PW, PH, R - 0.026, calado, padre, (0, -0.0446, H / 2))
    for lado, z, l in ((1, 1.14, 0.17), (-1, 0.90, 0.11), (-1, 0.76, 0.11)):
        pieza(0.012, l, 0.022, 0.005, metal("#3b3f4a", 0.3, "boton"), padre, (lado * (W / 2 + 0.002), 0, z), 0.002)


def varilla(a, b, r, mat, padre):
    a, b = Vector(a), Vector(b)
    ob = cilindro(r, (b - a).length, mat, padre, (a + b) / 2, bisel=r * 0.3)
    ob.rotation_euler = (b - a).to_track_quat("Y", "Z").to_euler()
    return ob


def torno(perfil, mat, padre, pos, lados=72):
    """Gira un perfil (radio, altura) alrededor de su eje."""
    v = [(r * math.cos(TAU * j / lados), r * math.sin(TAU * j / lados), z) for r, z in perfil for j in range(lados)]
    f = [(i * lados + j, i * lados + (j + 1) % lados, (i + 1) * lados + (j + 1) % lados, (i + 1) * lados + j) for i in range(len(perfil) - 1) for j in range(lados)]
    return malla("torno", v, f, mat, padre, pos)


def malla(nombre, verts, caras, mat, padre, pos=(0, 0, 0), angulo=40):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([tuple(p) for p in verts], [], caras)
    me.materials.append(mat)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.set_sharp_from_angle(angle=G(angulo))
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent, ob.location = padre, pos
    return ob


def grosor(ob, cuanto):
    m = ob.modifiers.new("grosor", "SOLIDIFY")
    m.thickness, m.offset = cuanto, 0
    return ob


# ---------- los trajes: cada uno devuelve qué se mueve al llegar ----------
def toldo(padre):
    """El carro de comida: toldo a rayas con faldón de ondas, dos salseras y un churrasco de cartón."""
    tintas = [cartulina("#f8f5ec", "toldo-blanco", 0.8), cartulina("#121215", "toldo-negro", 0.8)]
    fierro = metal("#c9ccd3", 0.28, "fierro")
    n, ancho = 9, 1.10
    a = ancho / n
    techo = grupo((0, -0.03, H + 0.27), padre)  # El eje de arriba, de donde cuelga todo.
    p0, p1, p2 = np.array([0.0, 0.0]), np.array([-0.235, -0.005]), np.array([-0.345, -0.185])
    t = np.linspace(0, 1, 26)[:, None]
    perfil = (1 - t) ** 2 * p0 + 2 * t * (1 - t) * p1 + t**2 * p2
    tang = np.gradient(perfil, axis=0)
    tang /= np.linalg.norm(tang, axis=1, keepdims=True)
    normal = np.stack([tang[:, 1], -tang[:, 0]], 1)
    normal *= np.sign(normal[:, 1:2] + 1e-9)
    faldon = grupo((0, p2[0], p2[1]), techo)
    for i in range(n):
        x0, k = -ancho / 2 + a * i, 7
        verts, caras = [], []
        for (y, z), (ny, nz) in zip(perfil, normal):
            for j in range(k):
                v = j / (k - 1)
                g = 0.011 * math.sin(math.pi * v)  # La tela se infla entre costura y costura.
                verts.append((x0 + a * v, y + ny * g, z + nz * g))
        caras = [(r * k + c, r * k + c + 1, (r + 1) * k + c + 1, (r + 1) * k + c) for r in range(len(perfil) - 1) for c in range(k - 1)]
        grosor(malla("lona", verts, caras, tintas[i % 2], techo), 0.005)
        cae, r = 0.045, a / 2
        onda = [(0, 0.002), (a, 0.002), (a, -cae)] + [(r + r * math.cos(b), -cae - r * math.sin(b)) for b in np.linspace(0, math.pi, 24)[1:-1]] + [(0, -cae)]
        extruir(Polygon(onda), 0.009, 0.003, tintas[i % 2], faldon, (x0, 0, 0))
    varilla((-ancho / 2 - 0.01, 0, 0.0), (ancho / 2 + 0.01, 0, 0.0), 0.016, fierro, techo)
    varilla((-ancho / 2, p2[0], p2[1]), (ancho / 2, p2[0], p2[1]), 0.008, fierro, techo)
    for s in (-1, 1):
        varilla((s * 0.24, 0.0, -0.01), (s * 0.24, 0.0, -0.29), 0.014, fierro, techo)
        varilla((s * (ancho / 2 - 0.012), p2[0], p2[1]), (s * (W / 2 + 0.004), 0.02, -0.50), 0.0075, fierro, techo)
    cuerpo = [(0, 0), (0.112, 0), (0.122, 0.010), (0.124, 0.03), (0.124, 0.33), (0.121, 0.365), (0.108, 0.40), (0.092, 0.422), (0.086, 0.43), (0.086, 0.444)]
    tapa = [(0.086, 0.442), (0.094, 0.444), (0.097, 0.452), (0.097, 0.488), (0.092, 0.498), (0.060, 0.508), (0.036, 0.53), (0.026, 0.57), (0.016, 0.655), (0.012, 0.664), (0, 0.666)]
    for color, x, y, tam in (("#ffc211", -0.74, -0.06, 0.95), ("#d3122c", -0.545, -0.36, 0.90)):
        g = grupo((x, y, 0), padre)
        g.scale = (tam,) * 3
        salsa = plastico(color, 0.30, 0.35, 0.10, "salsera")
        torno(cuerpo, salsa, g, (0, 0, 0))
        torno(tapa, salsa, g, (0, 0, 0))
    de_carton("persona-churrasco", 0.60, padre, (0.66, -0.24, 0.0), (0, G(-3), G(4)))
    return [(faldon, "flamea", 26.0)]


def de_carton(nombre, ancho, padre, pos, giro):
    """Una foto recortada en cartón pluma, con su borde blanco y su grosor."""
    im = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f"../../clientes/al-paso/medios/recortes/{nombre}.webp")).convert("RGBA")
    k, b = 900 / im.width, 26
    im = im.resize((900, round(im.height * k)), Image.LANCZOS)
    lienzo = Image.new("RGBA", (im.width + 2 * b + 8, im.height + 2 * b + 8))
    lienzo.paste(im, (b + 4, b + 4))
    alfa = np.asarray(lienzo.split()[-1], np.float32) / 255
    dentro = binary_fill_holes(binary_closing(alfa > 0.5, iterations=16))
    borde = np.clip(b - distance_transform_edt(~dentro) + 0.5, 0, 1)
    borde = np.clip((gaussian_filter(borde, 3.5) - 0.5) * 5 + 0.5, 0, 1)
    c = np.asarray(lienzo, np.float32)[..., :3] / 255 * alfa[..., None] + (1 - alfa[..., None]) * 0.985
    hoja = np.dstack([c, borde])
    ruta = os.path.join(SALIDA, f"carton-{nombre}-{os.getpid()}.png")  # Uno por proceso: las tomas se hacen en paralelo.
    Image.fromarray((hoja * 255 + 0.5).astype(np.uint8)).save(ruta)
    alto = ancho * hoja.shape[0] / hoja.shape[1]
    g = grupo(pos, padre)
    g.rotation_euler = giro

    def cara(color):
        m = material("carton-pluma", "#fdfcf8", 0.55)
        t = nodo(m, "TexImage", image=bpy.data.images.load(ruta, check_existing=True), extension="CLIP")
        pbr(m, Alpha=t.outputs["Alpha"], **({"Base_Color": t.outputs["Color"]} if color else {}))
        return m

    frente, canto = cara(True), cara(False)
    for i in range(10):  # El grosor: la misma silueta, una detrás de otra.
        lamina(ancho, alto, 0.01, canto if i else frente, g, (0, i * 0.0032, alto / 2 - 0.012))
    return g


def tela(color):
    """Algodón cosido: el relieve viene de clientes/kenpo/3d/tela.py."""
    h = np.load(TELA)[::2, ::2]
    im = bpy.data.images.get("altura") or bpy.data.images.new("altura", h.shape[1], h.shape[0], float_buffer=True, is_data=True)
    if not im.get("lista"):
        px = np.ones((*h.shape, 4), np.float32)
        px[..., :3] = h[::-1, :, None]
        im.pixels.foreach_set(px.ravel())
        im.update()
        im["lista"] = True
    m = material("tela", color, 0.75)
    if color == GRADOS["blanco"]:
        pbr(m, Base_Color=(*(CLARO * x for x in lineal(color)[:3]), 1))
    t = nodo(m, "TexImage", {"Vector": nodo(m, "UVMap", uv_map="UV").outputs[0]}, image=im, interpolation="Cubic")
    relieve = nodo(m, "Bump", {"Height": t.outputs["Color"], "Strength": 1.0, "Distance": 0.1})
    pelusa = 0.15 if color == GRADOS["negro"] else 0.25  # En el negro, más pelusa lo deja gris.
    pbr(m, Normal=relieve.outputs[0], Specular_IOR_Level=0.3, Sheen_Weight=pelusa, Sheen_Roughness=0.5)
    return m


CLARO = 1.5  # El blanco queda de frente a la cámara y de lado al sol: sin esto se ve gris.
GRADOS = {"blanco": "#fffdf6", "amarillo": "#ffcf00", "naranjo": "#ff760e", "purpura": "#842cc4", "azul": "#1458e8", "verde": "#009648", "cafe": "#7e421c", "negro": "#17171b"}


def cinto(padre):
    """La academia: el teléfono lleva el cinturón amarrado, y en el suelo esperan otros grados enrollados."""
    k, alto = 0.0375, 0.455
    mat = tela(GRADOS[COLOR])
    faja = grupo((0, -0.0735, alto), padre)
    faja.scale = (k,) * 3
    partes = cinturon.armar(mat)
    for ob in partes.pop("franja"):
        bpy.data.objects.remove(ob)
    for nombre, obs in partes.items():
        for ob in obs:
            ob.parent = faja
            ob["cinto"] = True
    # Dos vueltas alrededor del teléfono, que se cierran por detrás.
    for holgura, sube, u0 in ((0.0, 0.0, 0.0), (-0.42, 0.55, 3.1)):
        hx, hy, r = (W / 2 + 0.014) / k + holgura, 0.0735 / k + holgura, 1.25
        pts = [(x, -hy) for x in np.linspace(-hx + r, hx - r, 9)]
        pts += [(hx - r + r * math.sin(b), -hy + r - r * math.cos(b)) for b in np.linspace(0, math.pi / 2, 7)[1:]]
        pts += [(hx - r + r * math.cos(b), hy - r + r * math.sin(b)) for b in np.linspace(0, math.pi / 2, 7)]
        pts += [(x, hy) for x in np.linspace(hx - r, -hx + r, 9)[1:]]
        pts += [(-hx + r - r * math.sin(b), hy - r + r * math.cos(b)) for b in np.linspace(0, math.pi / 2, 7)[1:]]
        pts += [(-hx + r - r * math.cos(b), -hy + r - r * math.sin(b)) for b in np.linspace(0, math.pi / 2, 7)]
        pts = [(x, y + 0.0735 / k, sube, 0, 0, 1, 4.0) for x, y in pts] + [(-hx + r, -hy + 0.0735 / k, sube, 0, 0, 1, 4.0)]
        ob = cinturon.cinta("vuelta", pts, mat, u0=u0, n=1100, m=30, comba=0.12)
        ob.parent = faja
        ob["cinto"] = True
    for color, x, y, giro, tam in (("azul", -0.66, -0.22, 108, 0.050), ("verde", 0.70, -0.04, 70, 0.050), ("purpura", 0.60, -0.50, 150, 0.044)):
        g = grupo((x, y, 2.0 * tam), padre)
        g.scale, g.rotation_euler = (tam,) * 3, (0, 0, G(giro))
        for ob in cinturon.rollo(tela(GRADOS[color])):
            ob.parent = g
    # Las puntas quedan bailando: cada una gira desde el nudo.
    bailan = []
    for nombre, s in (("punta-i", 1), ("punta-d", -1)):
        for ob in partes[nombre]:
            bailan.append((ob, "pendulo", 15.0 * s))
    return bailan


def casco(padre):
    """El estudio: casco de obra, con el anillo del logo por delante."""
    a, b, c = 0.475, 0.57, 0.40  # Medio ancho, medio fondo y alto de la copa.
    g = grupo((0, 0.02, H - 0.095), padre)
    g.rotation_euler = (G(-4), G(-5), G(3))
    amarillo = plastico("#ffc414", 0.24, 0.55, 0.05, "casco", 0.0)

    def copa(az, el, extra=0.0):
        x, y, z = math.cos(el) * math.sin(az), -math.cos(el) * math.cos(az), math.sin(el)
        nervio = 0.020 * math.exp(-((x / 0.085) ** 4)) + 0.012 * (math.exp(-(((x - 0.30) / 0.05) ** 4)) + math.exp(-(((x + 0.30) / 0.05) ** 4)))
        s = 1 + (nervio * min(1, max(0, (el - 0.16) / 0.25))) / 0.45 + extra
        return (a * x * s, b * y * s, c * z * s)

    n, m = 160, 48
    verts = [copa(TAU * j / n, math.pi / 2 * i / m) for i in range(m) for j in range(n)] + [copa(0, math.pi / 2)]
    caras = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)]
    caras += [((m - 1) * n + j, (m - 1) * n + (j + 1) % n, m * n) for j in range(n)]
    grosor(malla("copa", verts, caras, amarillo, g, angulo=80), 0.014)
    # El ala: un reborde parejo que se alarga en visera.
    anillos, ala = 9, []
    for i in range(anillos):
        t = i / (anillos - 1)
        for j in range(n):
            az = TAU * j / n
            visera = max(0.0, math.cos(az)) ** 2.2
            sale = t * (0.050 + 0.150 * visera)
            x, y = math.sin(az), -math.cos(az)
            ala.append(((a + sale) * x, (b + sale) * y, 0.012 - 0.020 * t**1.5 - 0.055 * visera * t**1.3 - 0.010 * (t > 0.99)))
    caras = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(anillos - 1) for j in range(n)]
    ob = grosor(malla("ala", ala, caras, amarillo, g, angulo=80), 0.016)
    ob.modifiers.new("canto", "BEVEL").width = 0.005
    # El logo, en un redondel pegado a la curva de la copa.
    radio, vueltas, k = 0.145, 12, 64
    pega, uv = [], []
    for i in range(vueltas + 1):
        for j in range(k):
            dx, dz = i / vueltas * math.cos(TAU * j / k), i / vueltas * math.sin(TAU * j / k)
            x, z = dx * radio, 0.19 + dz * radio
            pega.append(copa(math.atan2(x / a, math.sqrt(max(1e-6, 1 - (x / a) ** 2 - (z / c) ** 2))), math.asin(z / c), 0.020))
            uv.append((0.5 + dx / 2, 0.5 + dz / 2))
    ob = malla("logo", pega, [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(vueltas) for j in range(k)], impreso("bots-pecho", 0.35, 0.3, base="#ffffff", relieve=0), g, angulo=180)
    capa = ob.data.uv_layers.new()
    for l in ob.data.loops:
        capa.data[l.index].uv = uv[l.vertex_index]
    return [(g, "brinca", 0.16)]


TRAJES = {"toldo": toldo, "cinto": cinto, "casco": casco, "nada": lambda padre: []}


# ---------- el movimiento ----------
def giro(toma, n):
    if toma == "entra":
        return QUIETO - 83 * math.exp(-n / 2.3) * math.cos(TAU * n / 12.5)
    if toma == "sale":
        return QUIETO + (-7 * math.sin(math.pi * min(n, 3.4) / 3.4) if n < 3.4 else 97 * ((n - 3.4) / 4.1) ** 2.1)
    return QUIETO


def salto(toma, n):
    """Cuánto está en el aire, en unidades."""
    if toma == "entra":
        return 0.17 * max(0.0, 1 - ((n + 0.4) / 4.4) ** 2) + (0.022 * max(0.0, math.sin(math.pi * (n - 4.0) / 3.2)) if 4.0 < n < 7.2 else 0.0)
    if toma == "sale":
        return 0.13 * max(0.0, (n - 3.0) / 4.5) ** 1.5
    return 0.0


def resorte(n, parte=3.6, vida=4.2, ciclo=7.5):
    """Se apaga del todo antes del último cuadro, para empalmar con la foto quieta."""
    t = min(1.0, max(0.0, (n - 9) / 5.2))
    return math.exp(-(n - parte) / vida) * math.sin(TAU * (n - parte) / ciclo) * (1 - t * t * (3 - 2 * t)) if n > parte else 0.0


def animar(todo, mueven, toma):
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    for n in range(-1, CUADROS[toma] + 1):
        todo.rotation_euler[2], todo.location[2] = G(giro(toma, n)), salto(toma, n)
        todo.keyframe_insert("rotation_euler", frame=n)
        todo.keyframe_insert("location", frame=n)
        for ob, como, cuanto in mueven:
            base = ob.get("base")
            if base is None:
                ob["base"] = base = [*ob.rotation_euler, *ob.location]
            fuera = {"entra": 1.0, "sale": 0.0, "quieto": 0.0}[toma]
            if como == "flamea":  # Arrastra al girar y después ondea.
                ob.rotation_euler[0] = base[0] - G(cuanto) * (fuera * (0.9 * math.exp(-n / 2.4) + resorte(n, 2.5, 4.5, 7)) + (0.8 * max(0, n - 3) / 5 if toma == "sale" else 0))
                ob.keyframe_insert("rotation_euler", frame=n)
            elif como == "pendulo":
                ob.rotation_euler[1] = base[1] + G(cuanto) * (fuera * (1.5 * math.exp(-max(0, n) / 2.6) + resorte(n, 2.5, 4.5, 8)) + (1.4 * max(0, n - 3) / 5 if toma == "sale" else 0))
                ob.keyframe_insert("rotation_euler", frame=n)
            elif como == "brinca":  # El casco se queda en el aire cuando el teléfono cae, y rebota.
                aire = cuanto * (abs(resorte(n, 2.6, 3.4, 10.0)) if toma == "entra" else 0.0) + (0.05 * max(0, n - 3) / 5 if toma == "sale" else 0)
                ob.location[2] = base[5] + aire
                ob.rotation_euler[1] = base[1] + fuera * G(9) * resorte(n, 2.6, 4.0, 9.0)
                ob.keyframe_insert("location", frame=n)
                ob.keyframe_insert("rotation_euler", frame=n)


def esquinas(s, cam, todo, n):
    """Dónde cae la pantalla en el cuadro: arriba a la izquierda, arriba a la derecha, abajo a la derecha y abajo a la izquierda."""
    entero = math.floor(n)
    s.frame_set(entero, subframe=n - entero)
    dg = bpy.context.evaluated_depsgraph_get()
    m = todo.evaluated_get(dg).matrix_world
    sal = []
    for x, z in ((-PW / 2, H / 2 + PH / 2), (PW / 2, H / 2 + PH / 2), (PW / 2, H / 2 - PH / 2), (-PW / 2, H / 2 - PH / 2)):
        v = world_to_camera_view(s, cam, m @ Vector((x, -0.0446, z)))
        sal.append([round(v.x, 6), round(1 - v.y, 6)])
    return sal


# ---------- las fotos ----------
def set_():
    p = set_papel("blanco", 1.35, 0.75, mat=papel("#f2f2f2", "papel-base"))
    sol((-3.0, -4.4, 4.9), 1.22)
    cielo(0.27, 0.42)
    carton((-4, -3, 3.5), (0, 0, 1), 2.2, 4, 2.4)
    carton((4.5, -2, 2), (0, 0, 1), 1.0, 4, 1.0)
    return p, camara_foto((0.0, 0, 1.06), 4.55, 4, 0, 63.5, f=0)


def tirar(ruta, muestras, limpio=True, talla=100, zona=None):
    """Una pasada. Con `zona` solo se calcula ese pedazo del cuadro, y el resto queda vacío."""
    s = bpy.context.scene
    r = s.render
    s.cycles.samples, s.cycles.use_denoising, r.resolution_percentage, r.use_border = muestras, limpio, talla, bool(zona)
    if zona:
        r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = zona
    render(ruta, exr=True)
    r.resolution_percentage, r.use_border = 100, False
    return np.array(leer_exr(ruta), np.float32)


def agrandar(x, alto, ancho):
    return np.asarray(Image.fromarray(x.astype(np.float32), "F").resize((ancho, alto), Image.BICUBIC))


def ocupan(s, cam, obs, n):
    """El rectángulo del cuadro donde caen los objetos, también mientras se mueven."""
    p = []
    for d in (-0.3, 0.0, 0.3):
        s.frame_set(math.floor(n + d), subframe=(n + d) % 1)
        dg = bpy.context.evaluated_depsgraph_get()
        for o in obs:
            e = o.evaluated_get(dg)
            p += [world_to_camera_view(s, cam, e.matrix_world @ Vector(c)) for c in e.bound_box]
    s.frame_set(n)
    x, y = [v.x for v in p], [v.y for v in p]
    return max(0, min(x) - 0.012), min(1, max(x) + 0.012), max(0, min(y) - 0.008), min(1, max(y) + 0.008)


def ver(obs, si):
    for o in obs:
        o.visible_camera = si


def cuadro(ruta, papel_, productos, vacio, muestras, toma, n, zona, faja=()):
    """Un cuadro en dos pasadas: los objetos recortados y la sombra que le hacen al papel. Con `faja`, otra para saber dónde está el cinturón."""
    s = bpy.context.scene
    c = s.cycles
    alto, ancho = s.render.resolution_y, s.render.resolution_x
    # Lo que pasa muy movido no tiene detalle: se calcula más chico.
    talla = 72 if (toma == "entra" and n < 5) or (toma == "sale" and n > 3) else 100
    s.render.film_transparent = True
    papel_.visible_camera = False
    color = tirar(ruta + "-t.exr", muestras, talla=talla, zona=zona)
    if talla < 100:
        color = np.dstack([agrandar(color[..., i], alto, ancho) for i in range(4)])
    color, alfa = np.maximum(color[..., :3], 0), np.clip(color[..., 3], 0, 1)
    guarda = (c.max_bounces, c.use_adaptive_sampling)
    c.max_bounces, c.use_adaptive_sampling = 0, False
    cinta_ = None
    if toma == "quieto":  # Se mira de cerca: el borde va con más muestras.
        alfa = np.clip(tirar(ruta + "-t.exr", 40, False, zona=zona)[..., 3], 0, 1)
    if faja:  # Dónde está el cinturón: aparte, para teñirlo después.
        otros = [o for o in productos if o not in faja]
        for o in otros:
            o.is_holdout = True
        cinta_ = tirar(ruta + "-t.exr", 40, False, zona=zona)[..., 3]
        for o in otros:
            o.is_holdout = False
    c.max_bounces, c.use_adaptive_sampling = guarda
    papel_.visible_camera = True
    s.render.film_transparent = False
    ver(productos, False)
    sombra = tirar(ruta + "-t.exr", 12, talla=SOMBRA[toma])[..., :3]
    ver(productos, True)
    queda = np.clip(agrandar(sombra.mean(-1) / np.maximum(vacio, 1e-4), alto, ancho), 0, 1)
    os.remove(ruta + "-t.exr")
    return color, alfa, queda, cinta_


def alisar(color, alfa):
    """Lo movido queda con grano en la silueta: se suaviza solo ahí, sin tocar los bordes nítidos."""
    medio = ((alfa > 0.04) & (alfa < 0.96)).astype(np.float32)
    k = np.clip((uniform_filter(medio, 21) - 0.22) / 0.25, 0, 1)
    k = gaussian_filter(k * k * (3 - 2 * k), 4)
    suave = lambda x: x * (1 - k) + gaussian_filter(x, 3.6) * k  # noqa: E731
    return np.dstack([suave(color[..., i]) for i in range(3)]), suave(alfa)


def redonda(esquinas_, r=0.11):
    """El contorno de la pantalla con sus esquinas redondas, en perspectiva: `r` es el radio, en anchos de pantalla."""
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = esquinas_
    dx1, dx2, sx, dy1, dy2, sy = x1 - x2, x3 - x2, x0 - x1 + x2 - x3, y1 - y2, y3 - y2, y0 - y1 + y2 - y3
    d = dx1 * dy2 - dx2 * dy1
    if abs(d) < 1e-9:  # Justo de canto.
        return esquinas_
    g, h = (sx * dy2 - dx2 * sy) / d, (dx1 * sy - sx * dy1) / d
    rx, ry, sal = r, r * PW / PH, []
    for cx, cy, desde in ((rx, ry, 180), (1 - rx, ry, 270), (1 - rx, 1 - ry, 0), (rx, 1 - ry, 90)):
        for k in range(0, 91, 9):
            a = math.radians(desde + k)
            u, v = cx + rx * math.cos(a), cy + ry * math.sin(a)
            w = g * u + h * v + 1
            sal.append((((x1 - x0 + g * x1) * u + (x3 - x0 + h * x3) * v + x0) / w, ((y1 - y0 + g * y1) * u + (y3 - y0 + h * y3) * v + y0) / w))
    return sal


def hueco(lugares, alto, ancho):
    """Dónde está la pantalla: por ahí se ve la página, así que no lleva la sombra que cae detrás del teléfono."""
    suma = np.zeros((alto, ancho), np.float32)
    for esquinas_ in lugares:
        im = Image.new("L", (ancho * 2, alto * 2))
        ImageDraw.Draw(im).polygon([(x * ancho * 2, y * alto * 2) for x, y in redonda(esquinas_)], fill=255)
        suma += np.asarray(im.resize((ancho, alto), Image.BOX), np.float32) / 255
    return suma / len(lugares)


def juntar(color, alfa, queda, ruta):
    """Objetos y sombra en una sola imagen con transparencia, ya revelada."""
    c = np.clip(srgb(neutral(color / np.maximum(alfa, 1e-3)[..., None] * 1.12)), 0, 1)
    c = c * 0.9 + 0.1 * (c * c * (3 - 2 * c))
    sombra = np.clip(1 - np.maximum(queda, 1e-4) ** (1 / 2.2) - 0.012, 0, 1) / 0.988
    sombra = sombra * np.clip((np.linspace(0, 1, len(sombra))[:, None] - 0.2) / 0.1, 0, 1)  # Arriba no llega ninguna.
    total = alfa + (1 - alfa) * sombra
    c = c * (alfa / np.maximum(total, 1e-4))[..., None]  # Lo que es solo sombra queda negro.
    im = np.dstack([c, total])
    Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8)).save(ruta, quality=92, method=3, exact=False)


def tenir(color, alfa, faja, tono):
    """El cinturón se dibuja blanco: aquí toma el color de su grado."""
    blanco, nuevo = (np.array(lineal(x), np.float32) for x in (GRADOS["blanco"], tono))
    luz = color / (blanco * 1.12)
    brillo = np.clip(color.min(-1, keepdims=True) - 0.75, 0, 1) * 0.08
    otro = luz * nuevo + brillo + 0.020 * luz.mean(-1, keepdims=True)
    k = np.clip(faja / np.maximum(alfa, 1e-3), 0, 1)[..., None]
    if tono == GRADOS["negro"]:
        otro = tela_negra(color, alfa)
    return color * (1 - k) + otro * k


def tela_negra(color, alfa):
    """Negro de algodón al sol: con relieve, sin llegar a gris. Se decide en la foto y de ahí vuelve a luz, porque el revelado se come lo más oscuro."""
    a = np.maximum(alfa, 1e-3)[..., None]
    luz = np.clip(srgb(neutral(color / a * 1.12)), 0, 1) @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    x = a_lineal((12 + 60 * luz[..., None] ** 3) / 255 * np.array([1.03, 0.99, 0.95], np.float32))
    menor = x.min(-1, keepdims=True)
    return (x + np.where(menor < 0.04, 0.4 * np.sqrt(menor) - menor, 0.04)) / 1.12 * a


if __name__ == "__main__":
    a = argumentos(traje="toldo", toma="quieto", ancho=1300, muestras=20, artes="", tela="", salida=".", cuadros="", color="", colores=0)
    taller.ARTES, TELA, SALIDA, COLOR = a.artes, a.tela, os.path.abspath(a.salida), a.color or ("negro" if a.toma == "sale" else "blanco")
    os.makedirs(SALIDA, exist_ok=True)
    if a.traje == "papeles":  # El mismo set, vacío, en cada color de la marca.
        for nombre in a.cuadros.split(",") if a.cuadros else ("rojo", "amarillo", "azul", "verde", "naranja", "celeste"):
            sala(a.ancho, a.muestras, round(a.ancho * ALTO / ANCHO))
            p, _ = set_()
            p.data.materials[0] = papel(C[nombre], "papel-" + nombre)
            luz = tirar(os.path.join(SALIDA, "t.exr"), a.muestras)[..., :3]
            os.remove(os.path.join(SALIDA, "t.exr"))
            h, w, _ = luz.shape
            meta = lineal(C[nombre])
            luz *= np.array(meta) / np.median(luz[: h // 2].reshape(-1, 3), 0)
            revelar(luz, 1.0, halo=0, vineta=0.06, grano=0.006).save(os.path.join(SALIDA, f"papel-{nombre}.jpg"), quality=94, subsampling=0)
            print("papel", nombre, flush=True)
        sys.exit()
    s = sala(a.ancho, a.muestras, round(a.ancho * ALTO / ANCHO))
    papel_, cam = set_()
    suelta = os.path.join(SALIDA, f"vacio-{a.traje}-{a.toma}-{os.getpid()}.exr")
    vacio = tirar(suelta, a.muestras, talla=SOMBRA[a.toma])[..., :3].mean(-1)
    os.remove(suelta)
    antes = set(s.objects)
    todo = grupo()
    telefono_de_pie(todo)
    mueven = TRAJES[a.traje](todo)
    productos = [o for o in s.objects if o not in antes and o.type == "MESH"]
    faja = [o for o in productos if o.get("cinto")] if a.colores else []
    animar(todo, mueven, a.toma)
    s.render.use_motion_blur, s.render.motion_blur_shutter = a.toma != "quieto", 0.5
    donde = []
    for n in range(CUADROS[a.toma]):
        donde.append([esquinas(s, cam, todo, n + d) for d in ((0,) if a.toma == "quieto" else (-0.2, -0.1, 0, 0.1, 0.2))])
    json.dump(donde, open(os.path.join(SALIDA, f"{a.traje}-{a.toma}.json"), "w"))
    for n in map(int, a.cuadros.split(",")) if a.cuadros else range(CUADROS[a.toma]):
        s.frame_set(n)
        ruta = os.path.join(SALIDA, f"{a.traje}-{a.toma}-{n:02d}")
        color, alfa, queda, cinta_ = cuadro(ruta, papel_, productos, vacio, a.muestras, a.toma, n, ocupan(s, cam, productos, n), faja)
        if a.toma != "quieto":
            color, alfa = alisar(color, alfa)
        queda = 1 - (1 - queda) * (1 - hueco(donde[n], *alfa.shape))
        juntar(color, alfa, queda, ruta + ".webp")
        if a.colores:
            for grado, tono in GRADOS.items():
                juntar(tenir(color, alfa, cinta_, tono) if grado != "blanco" else color, alfa, queda, f"{ruta}-{grado}.webp")
        print("cuadro", a.traje, a.toma, n, flush=True)
