"""La portada del anuncio: el teléfono con la app sale del anillo como un sol, bajo un «Próximamente» en arco.

    python portada.py --pantalla app.png --salida portada.png
    python portada.py … --escala 0.4 --muestras 20          un boceto
    python portada.py … --zona 0,300,1080,760              un trozo a tamaño real

Todo lo que mira de frente se coloca en píxeles de la imagen final (ver `frente`).
La firma de abajo la pone scripts/video/portada.mjs.
"""

from functools import lru_cache

from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.varLib import instancer

from piezas import *
from bpy_extras.object_utils import world_to_camera_view  # Existe desde que se carga bpy.

a = argumentos(pantalla="", salida="", escala=1.0, muestras=96, zona="")
W, H = 1080, 1920
LENTE = 62


# ---------- De frente ----------
def frente(x, y, lejos, giro=0.0, vuelta=0.0, echado=0.0):
    """Un grupo que mira a la cámara, con su origen en el píxel (x, y). Devuelve también cuánto mide un píxel ahí.

    En grados: `giro` lo inclina como una foto en la pared, `vuelta` lo gira como una puerta y `echado` lo recuesta."""
    k = 36 / LENTE / W * lejos
    g = grupo(((x - W / 2) * k, (H / 2 - y) * k, -lejos), CAM)
    g.rotation_euler = Matrix.Rotation(-math.pi / 2, 4, "X").to_euler()
    dentro = grupo((0, 0, 0), g)
    dentro.rotation_euler = [math.radians(v) for v in (-echado, giro, vuelta)]
    return dentro, k


def limpio(p, cerca=0.004):
    """Sin puntos casi repetidos ni picos: ahí el canto redondeado no sabe hacia dónde ir y saca una púa."""
    q = [p[0]]
    for x in p[1:]:
        if np.hypot(*(x - q[-1])) > cerca:
            q.append(x)
    while np.hypot(*(q[0] - q[-1])) <= cerca:
        q.pop()
    romo = []
    for i, x in enumerate(q):
        ida, vuelta = q[i - 1] - x, q[(i + 1) % len(q)] - x
        a_, b_ = np.hypot(*ida), np.hypot(*vuelta)
        if ida @ vuelta / (a_ * b_) > 0.5:  # Menos de 60 grados: se despunta.
            romo += [x + ida / a_ * min(0.012, a_ / 3), x + vuelta / b_ * min(0.012, b_ / 3)]
        else:
            romo.append(x)
    return np.array(romo)


@lru_cache
def tipo(ancho, peso):
    """La letra de la marca en un ancho y un grosor, sin trazos cruzados."""
    f = instancer.instantiateVariableFont(TTFont(os.path.join(RAIZ, "app/fonts/anybody.woff2")), {"wdth": ancho, "wght": peso})
    removeOverlaps(f)
    return f


def contornos(letra, frase, aire=0.0):
    """Los trazos de una frase en unidades de la letra (1 = su cuerpo), ya repartidos a lo ancho."""
    f = tipo(*letra)
    u, cm, gs, x, salida = f["head"].unitsPerEm, f.getBestCmap(), f.getGlyphSet(), 0.0, []
    for signo in frase:
        g = gs[cm[ord(signo)]]
        pluma = DecomposingRecordingPen(gs)
        g.draw(pluma)
        lazos, lazo = [], []
        for orden, p in pluma.value:
            if orden == "moveTo":
                lazo = [p[0]]
            elif orden == "lineTo":
                ini, fin = np.array(lazo[-1]), np.array(p[0])
                n = max(1, int(np.linalg.norm(fin - ini) / u / 0.03))  # A trozos: así se puede curvar.
                lazo += [tuple(ini + (fin - ini) * i / n) for i in range(1, n + 1)]
            elif orden == "qCurveTo":
                for c, fin in decomposeQuadraticSegment(p):
                    p0, p1, p2 = np.array(lazo[-1]), np.array(c), np.array(fin)
                    lazo += [tuple((1 - t) ** 2 * p0 + 2 * t * (1 - t) * p1 + t * t * p2) for t in np.linspace(0, 1, 9)[1:]]
            elif orden in ("closePath", "endPath"):
                lazos.append(limpio(np.array(lazo) / u) + (x, 0))
        salida.append(lazos)
        x += g.width / u + aire
    return salida, x - aire


def area_de(p):
    x, y = p[:, 0], p[:, 1]
    return 0.5 * np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y)


def letrero(letra, frase, ancho, padre, k, fondo, frentes, cantos, bisel=3, doblez=None, aire=0.0, y=0.0):
    """Letras de bulto que miden `ancho` píxeles. `doblez(x, y)` las curva; devuelve dónde quedó cada una."""
    trazos, total = contornos(letra, frase, aire)
    cuerpo = ancho / total
    sitio = {}
    for i, lazos in enumerate(trazos):
        if not lazos:
            continue
        puestos = []
        for lazo in lazos:
            p = lazo * cuerpo - (total * cuerpo / 2, -y)
            puestos.append(np.array([doblez(*q) for q in p]) if doblez else p)
        # El sentido del trazo dice qué es borde y qué es hueco.
        signo = np.sign(area_de(max(puestos, key=lambda q: abs(area_de(q)))))
        bordes = [q for q in puestos if np.sign(area_de(q)) == signo]
        huecos = [q for q in puestos if np.sign(area_de(q)) != signo]
        for b in bordes:
            dentro = [h for h in huecos if b[:, 0].min() < h[:, 0].mean() < b[:, 0].max() and b[:, 1].min() < h[:, 1].mean() < b[:, 1].max()]
            ob = contorno([tuple(q * k) for q in b], fondo * k, bisel * k, None, agujeros=[[tuple(q * k) for q in h] for h in dentro], resolucion=4)
            ob.data.materials.append(frentes)
            ob.data.materials.append(cantos[i % len(cantos)])
            for cara in ob.data.polygons:
                cara.material_index = 0 if cara.normal.y < -0.5 else 1
            ob.parent = padre
            ob.location = (0, fondo * k / 2, 0)  # La cara queda en el plano del grupo y el bulto va hacia atrás.
        todo = np.concatenate(puestos)
        sitio[i] = ((todo[:, 0].min() + todo[:, 0].max()) / 2, todo[:, 1].max())
    return sitio


def ficha(frase, x, y, lejos, ancho, alto, color, largo, giro=0.0, vuelta=0.0, letra=(80, 900), fondo=46):
    """Un cartel de cantos redondos con su texto en relieve, que mide `largo` píxeles."""
    g, k = frente(x, y, lejos, giro, vuelta)
    pieza(ancho * k, alto * k, fondo * k, alto * 0.36 * k, color, g, (0, fondo * k / 2, 0), 9 * k)
    texto_ = grupo((0, -4 * k, 0), g)
    letrero(letra, frase, largo, texto_, k, 8, tinta, [tinta], 1, y=-0.3 * largo / contornos(letra, frase)[1])  # Centrada en la altura de la «x».
    return g


# ---------- Luz y fondo ----------
def rayos(arbol, claro, hondo, cuantos=13):
    """El color de un fondo con rayos que salen de SOL, contado en píxeles de la imagen: suelo y cielo se funden."""
    n = arbol.nodes

    def cuenta(op, x, y=None):
        m = n.new("ShaderNodeMath")
        m.operation = op
        for i, v in enumerate((x, y)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                m.inputs[i].default_value = v
            else:
                arbol.links.new(v, m.inputs[i])
        return m.outputs[0]

    coord, sep = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ")
    arbol.links.new(coord.outputs["Window"], sep.inputs[0])
    dx = cuenta("MULTIPLY", cuenta("SUBTRACT", sep.outputs[0], SOL[0] / W), W)
    dy = cuenta("MULTIPLY", cuenta("SUBTRACT", sep.outputs[1], 1 - SOL[1] / H), H)
    vuelta = cuenta("FRACT", cuenta("ADD", cuenta("MULTIPLY", cuenta("ARCTAN2", dy, dx), cuantos / TAU), 100.25))
    mezcla = n.new("ShaderNodeMix")
    mezcla.data_type = "RGBA"
    arbol.links.new(cuenta("LESS_THAN", vuelta, 0.5), mezcla.inputs[0])
    mezcla.inputs[6].default_value = (*claro, 1)
    mezcla.inputs[7].default_value = (*hondo, 1)
    return mezcla.outputs[2]


def ambiente(claro, hondo, boveda, sol, giro):
    """Como `luces`, pero con rayos: donde no hay sombra, el suelo se ve igual que el fondo."""
    luz = mundo("#ffffff", boveda, "#000000")
    w = bpy.context.scene.world.node_tree
    visto = next(n for n in w.nodes if n.type == "BACKGROUND" and n is not luz and n.inputs[0].default_value[0] == 0)
    w.links.new(rayos(w, claro, hondo), visto.inputs[0])
    d = bpy.data.lights.new("dia", "SUN")
    v = Vector(giro).normalized()
    d.energy, d.angle = sol * math.pi / -v.z, math.radians(16)
    ob = bpy.data.objects.new("dia", d)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = v.to_track_quat("-Z", "Y").to_euler()
    m = material("suelo", "#ffffff", 1.0)
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Specular IOR Level"].default_value = 0
    parte = boveda + sol
    m.node_tree.links.new(rayos(m.node_tree, claro / parte, hondo / parte), p.inputs["Base Color"])
    suelo(m)


# ---------- La escena ----------
s = escena(W, H, a.muestras)
s.render.resolution_percentage = round(100 * a.escala)
s.cycles.adaptive_threshold = 0.015
CAM = camara((0, -13.2, 7.0), (0, 0, 3.12), LENTE)
bpy.context.view_layer.update()
v = world_to_camera_view(s, CAM, Vector((0, 0, 0)))
SOL = (v.x * W, (1 - v.y) * H)  # El píxel del centro del anillo: de ahí salen los rayos.
azul, hondo = lineal(C["azul"]), lineal(C["azulHondo"])
ambiente(azul, azul * 0.62 + hondo * 0.38, 0.6, 0.6, (0.42, 0.7, -1.0))

noche, blanco = material("noche", NOCHE, 0.24, barniz=0.5), material("blanco", BLANCO, 0.38, barniz=0.3)
tono = {n: material(n, C[n], 0.4, barniz=0.35, emite=0.18) for n in ("amarillo", "rojo", "verde", "celeste", "naranja")}
vivo = {n: material(f"{n}-vivo", C[n], 0.45, barniz=0.2, emite=0.3) for n in ("amarillo", "verde", "blanco")}
tinta = material("tinta", NOCHE, 1.0)
tinta.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0

# El anillo: por detrás los gajos se levantan como rayos; por delante quedan tendidos.
ola = corona(C["azul"], 1.74, 3.5, (0, 0, 0))
for ob, r0, sitio, nivel in ola.piezas:
    atras = 0.5 + 0.5 * math.cos(TAU * sitio)  # 1 detrás del teléfono, 0 delante.
    vaiven = 0.5 + 0.5 * math.sin(TAU * sitio * 5 + nivel)
    ob.location = (0, r0, 0.02 + 0.16 * atras * vaiven)
    p = ob.data.materials[0].node_tree.nodes["Principled BSDF"].inputs
    p["Emission Color"].default_value, p["Emission Strength"].default_value = p["Base Color"].default_value, 0.18  # Parados reciben menos luz.
    ob.rotation_euler = (0.08 + 0.12 * nivel + atras**1.5 * (0.72 + 0.26 * vaiven + 0.12 * nivel), 0, 0)
cilindro(1.68, 0.06, encendido("sol", C["amarillo"]), None, (0, 0, 0.03), (math.pi / 2, 0, 0), 0.01)
punto((0, -0.9, 0.9), 0.5, 90, C["amarillo"])

# El teléfono, saliendo.
movil = grupo((0, 0, 2.03))
movil.rotation_euler = (-0.07, 0.05, 0.26)
movil.scale = [1.04] * 3
pieza(2.78, 5.86, 0.42, 0.46, blanco, movil, bisel=0.12)
pieza(2.6, 5.68, 0.1, 0.4, noche, movil, (0, -0.2, 0), 0.03)
vidrio, _ = pantalla("app", a.pantalla, 1.0)
vidrio.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.06
lamina(2.46, 2.46 * 2110 / 975, 0.33, vidrio, movil, (0, -0.2515, 0))

# «Próximamente»: la bola es el punto de la i, como al empezar el video.
titular, k = frente(540, 684, 9.6, echado=14)
cantos = [material(f"canto-{n}", C[n], 0.5, emite=0.5) for n in ("rojo", "naranja", "verde", "celeste")]


def alto_del_arco(x):
    c = 1 - (x / 485) ** 2
    return 50 * c, 1.12 + 0.62 * c


def arco(x, y):
    base, estira = alto_del_arco(x)
    return x, base + y * estira


sitio = letrero((50, 800), "Próxımamente", 970, titular, k, 105, blanco, cantos, 4, arco, 0.02)
x, y = sitio[4]
bola(44 * k, material("bola", C["amarillo"], 0.3, barniz=0.6, emite=0.25), titular, (x * k, 34 * k, (y + 58) * k))
CENTRO = 200  # «Nuestra app» sigue el arco, a la derecha de la bola.


def encima(x, y):
    """Sigue el arco, pero cae la mitad: a la derecha tienen que caber las colas de las «p»."""
    (base, estira), (medio, alto) = alto_del_arco(x + CENTRO), alto_del_arco(CENTRO)
    return x + CENTRO, 0.55 * (base + 139 * estira) + 0.45 * (medio + 139 * alto) + 62 + y


letrero((80, 900), "Nuestra app", 500, titular, k, 34, material("titulo", C["amarillo"], 0.45, emite=0.35), [material("bajo", C["rojo"], 0.5, emite=0.3)], 2, encima, 0.015)

# Dónde y para qué.
ficha("Android", 196, 866, 10.4, 312, 122, vivo["verde"], 246, -7, 12)
ficha("iPhone", 178, 1016, 10.6, 272, 122, vivo["blanco"], 206, 5, 12)
ficha("Atención al cliente y servicios", 540, 1563, 9.8, 1000, 124, vivo["amarillo"], 924, -1.5, 0, (60, 850))

# El robot atiende.
bot, ojos, antena, chispa = robot(blanco=vivo["blanco"])
g, k = frente(884, 1010, 12.2)
bot.scale = [0.64] * 3
bot.parent = g
bot.rotation_euler = (0.06, 0.12, -0.42)

# Gajos sueltos: vienen a armar el anillo.
SUELTOS = (  # píxel, distancia, tamaño, color y giros
    (92, 150, 8.6, 1.15, "rojo", (0.5, 0.7, 0.4)), (620, 86, 12, 1.0, "rojo", (1.1, -0.5, 0.2)), (965, 190, 9.4, 1.0, "celeste", (0.7, -0.6, -0.4)),
    (300, 250, 13, 0.9, "amarillo", (0.9, 0.2, 0.9)), (70, 400, 11, 0.85, "naranja", (0.4, -0.9, 0.3)), (1040, 420, 12, 0.8, "verde", (1.0, 0.7, 0.1)),
    (40, 1330, 9.6, 0.95, "celeste", (0.8, 0.5, -0.6)), (1046, 1330, 9.6, 0.95, "naranja", (0.6, -0.8, 0.5)),
    (34, 1822, 9, 1.05, "verde", (0.9, 0.9, 0.2)), (1052, 1842, 9, 1.05, "rojo", (0.7, -0.5, 0.9)),
)
for x, y, lejos, tam, color, giros in SUELTOS:
    g, k = frente(x, y, lejos)
    ob = gajo(1.3, 2.05, math.pi / 14, 0.26, tono[color])
    ob.data.transform(Matrix.Translation((0, -0.375, -0.13)))
    ob.scale = [tam * 0.9] * 3
    ob.parent = g
    ob.rotation_euler = giros
    ob.visible_shadow = False  # Pasan por delante del título: que no lo ensucien.

if a.zona:  # Un trozo a tamaño real, para revisar: x0,y0,x1,y1 en píxeles.
    x0, y0, x1, y1 = (float(v) for v in a.zona.split(","))
    b = s.render
    b.use_border = b.use_crop_to_border = True
    b.border_min_x, b.border_max_x, b.border_min_y, b.border_max_y = x0 / W, x1 / W, 1 - y1 / H, 1 - y0 / H
render(a.salida)
print("listo", a.salida)
