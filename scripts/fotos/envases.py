"""Los productos de la vitrina: cada servicio de Aurora Studios con su envase."""

from shapely import affinity
from shapely.geometry import LineString, Point, Polygon
from shapely.geometry import box as rect
from shapely.ops import unary_union

from taller import *


# ---------- Videos para YouTube: una cinta con su funda ----------
def video_funda(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """Funda de cartulina, 10,5 × 19 × 2,7 cm."""
    noche = cartulina(NOCHE, rugosidad=0.4, barniz=0.15)
    return caja(1.05, 0.27, 1.9, {"todas": noche, "frente": impreso("video-funda", 0.42, 0.25), "izq": impreso("video-lomo", 0.42, 0.25), "der": impreso("video-lomo", 0.42, 0.25), "arriba": impreso("video-tapa", 0.42, 0.25)}, 0.009, padre, pos, giro)


def video_cinta(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """La cinta, 18,7 × 10,3 × 2,5 cm, de pie sobre su canto largo y mirando a -y."""
    g = grupo(pos, padre)
    g.rotation_euler = giro
    c = grupo((0, 0, 0.515), g)
    negro = plastico("#131417", 0.40, subsup=0, poro=0.035, nombre="negro-cinta")
    oscuro = plastico("#08080a", 0.6, subsup=0, poro=0)
    # Carcasa: la tapa de adelante con sus dos ventanas, el cuerpo hueco y el fondo.
    z0, alto = -0.095, 0.84
    ventanas = [redondo(0.355, 0.5, 0.035, s * 0.705, z0) for s in (-1, 1)]
    cara = redondo(1.87, alto, 0.02, 0, z0)
    rebaje = redondo(1.02, 0.57, 0.012, 0, z0)
    extruir(cara.difference(unary_union(ventanas)).difference(rebaje), 0.03, 0.005, negro, c, (0, -0.110, 0))
    extruir(cara.difference(unary_union(ventanas)), 0.03, 0.002, negro, c, (0, -0.088, 0))
    extruir(cara.difference(redondo(1.8, 0.78, 0.02, 0, z0)), 0.1, 0.001, negro, c, (0, -0.024, 0))
    extruir(cara, 0.1, 0.008, negro, c, (0, 0.075, 0))
    extruir(redondo(1.8, 0.78, 0.01, 0, z0), 0.01, 0.001, oscuro, c, (0, 0.02, 0))
    # La puerta de la cinta, arriba, con sus estrías de agarre.
    puerta = redondo(1.87, 0.185, 0.018, 0, 0.4225)
    extruir(puerta, 0.25, 0.012, negro, c)
    for s in (-1, 1):
        for i in range(7):
            pieza(0.17, 0.007, 0.012, 0.003, negro, c, (s * 0.80, -0.126, 0.37 + i * 0.0165), 0.002)
    extruir(Polygon([(-0.03, 0.40), (0.03, 0.40), (0, 0.45)]), 0.008, 0.002, negro, c, (0, -0.126, 0))
    # Carretes: la cinta enrollada, el núcleo blanco con sus dientes.
    marron = material("marron", "#1d120d", 0.28)
    aro = nodo(marron, "TexWave", {"Vector": nodo(marron, "TexCoord").outputs["Object"], "Scale": 26, "Distortion": 0.6, "Detail": 2}, wave_type="RINGS", rings_direction="Y")
    pbr(marron, Normal=nodo(marron, "Bump", {"Height": aro.outputs[0], "Strength": 0.25, "Distance": 0.004}).outputs[0])
    blanco = plastico("#f2f0ea", 0.34, nombre="nucleo")
    for x, r in ((-0.625, 0.268), (0.625, 0.19)):
        disco = Point(0, 0).buffer(r, 64).difference(Point(0, 0).buffer(0.12, 48))
        extruir(disco, 0.06, 0.004, marron, c, (x, -0.030, z0))
        dientes = unary_union([affinity.rotate(rect(-0.017, 0.058, 0.017, 0.11), a, origin=(0, 0)) for a in range(0, 360, 60)])
        extruir(Point(0, 0).buffer(0.135, 64).difference(Point(0, 0).buffer(0.096, 48)).union(dientes), 0.07, 0.006, blanco, c, (x, -0.036, z0), (0, G(17 + 40 * x), 0))
    for s in (-1, 1):
        lamina(0.37, 0.515, 0.035, vidrio("ventana", 0.12), c, (s * 0.705, -0.1115, z0))
    calca("video-etiqueta", 1.0, 0.542, 0.012, c, (0, -0.1055, z0), rugosidad=0.62, barniz=0, relieve=0.08)
    return g


# ---------- Páginas web: una caja para abrir ----------
_iconos = {}


def icono(nombre, tam):
    """La silueta de un icono como polígono, a la medida pedida."""
    if not _iconos:
        import json

        _iconos.update(json.load(open(os.path.join(ARTES_(), "iconos.json"))))
    partes = [Polygon(lazos[0], lazos[1:]).buffer(0) for lazos in _iconos[nombre]]
    forma = affinity.scale(unary_union(partes), tam, tam, origin=(0, 0))
    r = 0.016 * tam  # Sin puntas vivas: el relieve las convertiría en astillas.
    return forma.buffer(-r, 6).buffer(2 * r, 6).buffer(-r, 6)


def ARTES_():
    import taller

    return taller.ARTES


def telefono(pantalla_png, padre=None, pos=(0, 0, 0), giro=(0, 0, 0), brillo=1.0):
    """Un celular acostado mirando hacia arriba, 7,8 × 16 cm."""
    g = grupo(pos, padre)
    g.rotation_euler = giro
    w, h, r = 0.78, 1.61, 0.125
    extruir(redondo(w, h, r), 0.08, 0.016, metal("#3b3f4a", 0.34, "marco"), g, (0, 0, 0.040), acostada=True)
    extruir(redondo(w - 0.016, h - 0.016, r - 0.008), 0.012, 0.005, material("vidrio-negro", "#020203", 0.07, barniz=1.0), g, (0, 0, 0.078), acostada=True)
    m, _ = pantalla("pantalla-celular", os.path.join(ARTES_(), pantalla_png + ".png"), brillo)
    pbr(m, Roughness=0.08, Coat_Weight=0.6, Coat_Roughness=0.03)
    p = lamina(w - 0.052, h - 0.052, r - 0.026, m, g, (0, 0, 0.0846))
    p.rotation_euler = (-math.pi / 2, 0, 0)
    for z, l in ((0.34, 0.17), (0.10, 0.11), (-0.04, 0.11)):
        pieza(0.012, l, 0.022, 0.005, metal("#3b3f4a", 0.3, "boton"), g, ((w / 2 + 0.002) * (1 if z == 0.34 else -1), z, 0.04), 0.002).rotation_euler = (-math.pi / 2, 0, 0)
    return g


def lupa(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """Una lupa acostada: el SEO."""
    g = grupo(pos, padre)
    g.rotation_euler = giro
    cromo = metal("#e9ebf0", 0.12, "cromo")
    toro(0.165, 0.024, cromo, g, (0, 0, 0.03))
    lente = esfera(1, vidrio("lente", 0.03, 0.01), lados=64)
    lente.scale, lente.parent, lente.location = (0.157, 0.157, 0.03), g, (0, 0, 0.03)
    cilindro(0.022, 0.08, cromo, g, (0, -0.215, 0.03), bisel=0.004)
    cilindro(0.040, 0.32, plastico(C["rojo"], 0.22, 0.4, nombre="mango"), g, (0, -0.405, 0.032), bisel=0.018)
    return g


def web_kit(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """La caja abierta, 24 × 19 × 5,5 cm: celular con la página, placa con el dominio, globo de chat y lupa, en su espuma."""
    g = grupo(pos, padre)
    g.rotation_euler = giro
    azul, forro = cartulina(C["azul"], "azul-caja", 0.42, 0.2), cartulina("#1a2a9e", "forro", 0.6)
    w, d, h = 2.4, 1.9, 0.5
    extruir(redondo(w, d, 0.03).difference(redondo(w - 0.05, d - 0.05, 0.012)), h, 0.008, azul, g, (0, 0, h / 2), acostada=True)
    extruir(redondo(w - 0.03, d - 0.03, 0.02), 0.03, 0.002, forro, g, (0, 0, 0.018), acostada=True)
    calca("web-borde", w - 0.022, h - 0.016, 0.004, g, (0, -d / 2 - 0.0008, h / 2), rugosidad=0.42, barniz=0.2)
    # Espuma: una plancha calada sobre otra lisa.
    xt, xp, yp, xb, yb, xl, yl = -0.69, 0.47, 0.555, 0.13, -0.235, 0.86, -0.07
    hueco = [redondo(0.805, 1.635, 0.135, xt, 0), Point(xt - 0.40, 0.02).buffer(0.13), Point(xt + 0.40, 0.02).buffer(0.13)]
    hueco += [redondo(1.225, 0.43, 0.055, xp, yp), Point(xp, yp + 0.20).buffer(0.10)]
    hueco += [affinity.translate(icono("chat", 0.66).buffer(0.022).simplify(0.002), xb, yb).union(Point(xb, yb).buffer(0.2))]
    mango = unary_union([Point(0, 0).buffer(0.205), rect(-0.054, -0.582, 0.054, 0), Point(0, -0.38).buffer(0.095)])
    hueco += [affinity.translate(mango, xl, yl)]
    hueco = [Polygon(f.exterior) if isinstance(f, Polygon) else f for f in hueco]
    espuma = material("espuma", "#10153f", 0.95)
    tex = nodo(espuma, "TexImage", image=arte("web-espuma"), extension="CLIP")
    arriba = nodo(espuma, "SeparateXYZ", {0: nodo(espuma, "NewGeometry").outputs["Normal"]}).outputs[2]
    tapa = nodo(espuma, "Math", {0: arriba, 1: 0.8}, operation="GREATER_THAN").outputs[0]
    letra = nodo(espuma, "Math", {0: tex.outputs["Alpha"], 1: tapa}, operation="MULTIPLY").outputs[0]
    mezcla = nodo(espuma, "Mix", {0: letra, 6: (*lineal("#10153f"), 1), 7: (0.9, 0.9, 0.9, 1)}, data_type="RGBA")
    pbr(espuma, Base_Color=mezcla.outputs[2], Specular_IOR_Level=0.15)
    rugoso(espuma, 46, 0.35, 4, 0.01, 0.75)
    plancha = extruir(redondo(w - 0.06, d - 0.06, 0.01).difference(unary_union(hueco)), 0.17, 0.006, espuma, g, (0, 0, 0.36), acostada=True)
    plano_uv(plancha, 2.34, 1.84, (0, 1))
    extruir(redondo(w - 0.06, d - 0.06, 0.01), 0.24, 0.004, material("espuma-fondo", "#0a0d2c", 0.97), g, (0, 0, 0.154), acostada=True)
    telefono("web-pantalla", g, (xt, 0, 0.385))
    placa = grupo((xp, yp, 0.40), g)
    extruir(redondo(1.18, 0.393, 0.045), 0.03, 0.01, material("esmalte", C["azulHondo"], 0.12, barniz=1.0), placa, acostada=True)
    calca("web-placa", 1.155, 0.385, 0.04, placa, (0, 0, 0.0158), giro=(-math.pi / 2, 0, 0), rugosidad=0.16, barniz=1.0, relieve=0.02, rgh_barniz=0.04)
    for s in (-1, 1):
        cilindro(0.017, 0.012, metal("#cfd3da", 0.3, "tornillo"), placa, (s * 0.545, 0, 0.018), (math.pi / 2, 0, 0), 0.003)
    verde = plastico(C["verde"], 0.2, 0.5, nombre="verde-chat")
    globo = Polygon(icono("chat", 0.66).exterior).buffer(-0.034, 12).buffer(0.064, 12).buffer(-0.030, 12)  # Ninguna curva más cerrada que el canto.
    extruir(globo, 0.15, 0.034, verde, g, (xb, yb, 0.385), acostada=True, resolucion=8)
    for dx in (-0.121, 0, 0.121):
        b = bola(0.036, plastico("#ffffff", 0.25, 0.4, nombre="punto"), g, (xb + dx, yb + 0.047, 0.462))
        b.scale = (1, 1, 0.45)
    lupa(g, (xl, yl, 0.385))
    return g


def web_tapa(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """La tapa de la caja, de pie y mirando a -y."""
    azul = cartulina(C["azul"], "azul-tapa", 0.42, 0.2)
    return caja(2.43, 0.30, 1.924, {"todas": azul, "frente": impreso("web-tapa", 0.42, 0.25)}, 0.012, padre, pos, giro)


# ---------- Aplicaciones móviles: una caja de bombones ----------
CHOCOLATES = {"negro": ("#2a120b", 0.26, 0.25), "leche": ("#6b3318", 0.28, 0.25), "crema": ("#f3e2b8", 0.3, 0.2)}
# Base y relieve de cada bombón, en el orden de la bandeja de artes.mjs.
SURTIDO = [("corazon", None, None), ("calendario", "leche", "crema"), ("pin", "rojo", "blanco"), ("bolsa", "negro", "amarillo"),
           ("sobre", "celeste", "blanco"), ("aurora", "amarillo", "noche"), ("barras", "negro", "crema"), ("play", "rojo", "blanco"),
           ("estrella", "leche", "amarillo"), ("campana", "verde", "blanco"), ("candado", "crema", "negro"), ("sol", "naranja", "amarilloClaro"),
           ("rayo", "azul", "amarillo"), ("nube", "crema", "celeste"), ("persona", "negro", "naranja"), ("sonrisa", "amarillo", "negro"),
           ("lupa", "leche", "blanco"), ("listo", "verde", "blanco"), ("billete", "celeste", "noche"), ("regalo", "leche", "rojo")]
MUELLE = [("chat", "verde", "blanco"), ("musica", "rojo", "blanco"), ("camara", "crema", "negro"), ("casa", "azul", "blanco")]


def dulce(color):
    """Chocolate o cobertura de color: brillo de manteca de cacao, con ondas apenas visibles."""
    m = bpy.data.materials.get(f"dulce-{color}")
    if not m:
        tono, rug, bar = CHOCOLATES.get(color, (C.get(color, color), 0.2, 0.5))
        m = material(f"dulce-{color}", tono, rug, barniz=bar, subsup=0.12)
        pbr(m, Subsurface_Scale=0.05, Coat_Roughness=0.1)
        rugoso(m, 7, 0.10, 3, 0.02)
    return m


def logo_a(tam):
    """La A del logo con su bola, para los relieves."""
    a = Polygon([(x, z) for x, z in silueta_a(1 / 100)])
    return affinity.translate(affinity.scale(a, tam, tam, origin=(0, 0)), 0, -0.37 * tam), (0, -0.30 * tam, 0.115 * tam)


def bombon(nombre, color, relieve, padre=None, pos=(0, 0, 0), giro=0.0, tam=0.25, alto=0.13):
    g = grupo(pos, padre)
    g.rotation_euler = (0, 0, giro)
    ob = extruir(redondo(tam, tam, tam * 0.27), alto, 0.042, dulce(color), g, (0, 0, alto / 2), acostada=True, resolucion=7)
    for v in ob.data.vertices:  # Salida de molde: más angosto arriba.
        k = 1 - 0.09 * (v.co.z / alto + 0.5)
        v.co.x, v.co.y = v.co.x * k, v.co.y * k
    if nombre == "aurora":
        a, (x, y, r) = logo_a(tam * 0.62)
        extruir(a, 0.03, 0.009, dulce(relieve), g, (0, 0, alto + 0.004), acostada=True)
        b = bola(r, dulce("rojo"), g, (x, y, alto + 0.004))
        b.scale = (1, 1, 0.6)
    else:
        extruir(icono(nombre, tam * 0.60), 0.03, 0.009, dulce(relieve), g, (0, 0, alto + 0.004), acostada=True)
    return g


def capsula(mat, padre=None, pos=(0, 0, 0), tam=0.262, alto=0.088, pliegues=64, semilla=0):
    """El papelito plisado del bombón."""
    azar = np.random.default_rng(semilla)
    borde = LineString(list(redondo(tam, tam, tam * 0.3).exterior.coords))
    n, verts = pliegues * 2, []
    for nivel, (z, sale, onda) in enumerate(((0.0, -0.014, 0.002), (alto * 0.5, 0.000, 0.0045), (alto, 0.0085, 0.006))):
        for i in range(n):
            p = borde.interpolate(i / n, normalized=True)
            r = math.hypot(p.x, p.y)
            k = 1 + (sale + (onda if i % 2 else -onda)) / r
            verts.append((p.x * k, p.y * k, z + (azar.uniform(-0.003, 0.003) if nivel == 2 else 0)))
    caras = [(v * n + i, v * n + (i + 1) % n, (v + 1) * n + (i + 1) % n, (v + 1) * n + i) for v in range(2) for i in range(n)]
    me = bpy.data.meshes.new("capsula")
    me.from_pydata(verts, [], caras + [tuple(range(n - 1, -1, -1))])
    me.materials.append(mat)
    ob = bpy.data.objects.new("capsula", me)
    bpy.context.scene.collection.objects.link(ob)
    ob.parent, ob.location = padre, pos
    return ob


def apps_caja(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """La caja con forma de celular, 13,8 × 27,6 cm, acostada y abierta. Falta el corazón: es el mordido."""
    g = grupo(pos, padre)
    g.rotation_euler = giro
    w, h = 1.31, 2.686
    borde = cartulina("#0e1452", "borde-apps", 0.3, 0.5)
    extruir(redondo(w + 0.07, h + 0.07, 0.235).difference(redondo(w, h, 0.2)), 0.25, 0.012, borde, g, (0, 0, 0.125), acostada=True, resolucion=5)
    papelito = cartulina("#dfa83f", "papelito", 0.35, 0.3)
    px = w / 1000
    sitios = [(500 + ((i % 4) - 1.5) * 226, 222 + (i // 4) * 290, *s) for i, s in enumerate(SURTIDO)]
    sitios += [(500 + (i - 1.5) * 218, 1792, *s) for i, s in enumerate(MUELLE)]
    azar = np.random.default_rng(4)
    huecos = [redondo(0.292, 0.292, 0.092, (x - 500) * px, (1025 - y) * px) for x, y, *_ in sitios]
    bandeja = extruir(redondo(w - 0.004, h - 0.004, 0.198).difference(unary_union(huecos)), 0.02, 0.006, impreso("apps-bandeja", 0.42, 0.25), g, (0, 0, 0.135), acostada=True)
    plano_uv(bandeja, w, h, (0, 1))
    extruir(redondo(w, h, 0.2), 0.02, 0.002, cartulina("#0a0d33", "fondo-apps"), g, (0, 0, 0.012), acostada=True)
    for k, (x, y, nombre, color, relieve) in enumerate(sitios):
        p = ((x - 500) * px, (1025 - y) * px, 0.05)
        capsula(papelito, g, p, semilla=k)
        if color:
            bombon(nombre, color, relieve, g, (p[0], p[1], 0.062), G(azar.uniform(-4, 4)))
    return g


def apps_tapa(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    g = grupo(pos, padre)
    g.rotation_euler = giro
    extruir(redondo(1.41, 2.79, 0.25), 0.25, 0.012, cartulina(C["rojo"], "rojo-tapa", 0.4, 0.25), g, (0, 0, 0.125), acostada=True, resolucion=5)
    calca("apps-tapa", 1.39, 2.77, 0.24, g, (0, 0, 0.2512), giro=(-math.pi / 2, 0, 0), rugosidad=0.4, barniz=0.3)
    return g


def mordido(nombre, color, relieve, relleno="#e09a45", padre=None, pos=(0, 0, 0), giro=(0, 0, 0), tam=0.25, alto=0.13, lado=180):
    """Un bombón con un mordisco: se ve la cáscara y el relleno."""
    g = grupo(pos, padre)
    g.rotation_euler = giro
    crema = material("relleno", relleno, 0.38, subsup=0.3)
    pbr(crema, Subsurface_Scale=0.05)
    rugoso(crema, 16, 0.5, 5, 0.012)
    azar = np.random.default_rng(12)
    for _ in range(26):  # Migas.
        a, r = G(lado + azar.uniform(-70, 75)), tam * azar.uniform(0.66, 1.2)
        m = esfera(tam * azar.uniform(0.008, 0.028), dulce("negro") if azar.random() < 0.7 else crema, lados=8)
        m.scale, m.rotation_euler = azar.uniform(0.6, 1.3, 3), azar.uniform(0, 3, 3)
        m.parent, m.location = g, (r * math.cos(a), r * math.sin(a), 0.004)
    afuera = extruir(redondo(tam, tam, tam * 0.27), alto, 0.17 * tam, dulce(color), g, (0, 0, alto / 2), acostada=True, resolucion=7)
    adentro = extruir(redondo(tam * 0.864, tam * 0.864, tam * 0.2), alto - 0.136 * tam, 0.12 * tam, dulce(color), g, (0, 0, alto / 2), acostada=True, resolucion=5)
    centro = extruir(redondo(tam * 0.86, tam * 0.86, tam * 0.2), alto - 0.14 * tam, 0.12 * tam, crema, g, (0, 0, alto / 2), acostada=True, resolucion=5)
    extra = extruir(icono(nombre, tam * 0.60), 0.03, 0.009, dulce(relieve), g, (0, 0, alto + 0.004), acostada=True)
    for ob in (afuera, adentro, centro):
        for v in ob.data.vertices:
            k = 1 - 0.09 * (v.co.z / alto + 0.5)
            v.co.x, v.co.y = v.co.x * k, v.co.y * k
    dientes = []
    eje = grupo((0, 0, alto * 0.5), g)
    eje.rotation_euler = (0, 0, G(lado))
    for x, y, r in ((0.66, 0.41, 0.235), (0.54, 0.19, 0.225), (0.475, -0.06, 0.225), (0.50, -0.31, 0.235), (0.77, -0.08, 0.34), (0.75, 0.24, 0.32), (0.73, -0.44, 0.30)):
        bpy.ops.mesh.primitive_cylinder_add(radius=r * tam, depth=5 * tam, vertices=48, location=(x * tam, y * tam, 0))
        o = bpy.context.object
        o.rotation_euler = (G(5 * math.sin(x * 23)), G(-36), 0)
        o.parent = eje
        dientes.append(o)
    bpy.context.view_layer.update()

    def restar(ob, otro):
        m = ob.modifiers.new("resta", "BOOLEAN")
        m.operation, m.object, m.solver = "DIFFERENCE", otro, "EXACT"

    restar(afuera, adentro)
    for o in dientes:
        for ob in (afuera, centro, extra):
            restar(ob, o)
        o.hide_render = True
    adentro.hide_render = True
    return g


# ---------- Reels: un rollo de película ----------
def pelicula():
    """Película revelada: se ve a trasluz y su sombra proyecta los cuadros en color."""
    m = bpy.data.materials.new("pelicula")
    m.use_nodes = True
    n = m.node_tree
    n.nodes.clear()
    sal = nodo(m, "OutputMaterial")
    tex = nodo(m, "TexImage", image=arte("reels-tira"), extension="REPEAT")
    tex.image.alpha_mode = "CHANNEL_PACKED"
    color = tex.outputs["Color"]
    vivo = nodo(m, "Gamma", {0: color, 1: 1.15}).outputs[0]
    detras = nodo(m, "BsdfTranslucent", {"Color": vivo})
    frente = nodo(m, "BsdfDiffuse", {"Color": vivo})
    cuerpo = nodo(m, "MixShader", {0: 0.38, 1: detras.outputs[0], 2: frente.outputs[0]})
    propia = nodo(m, "Emission", {"Color": vivo, "Strength": 0.32})
    suma = nodo(m, "AddShader", {0: cuerpo.outputs[0], 1: propia.outputs[0]})
    brillo = nodo(m, "BsdfGlossy", {"Color": (1, 1, 1, 1), "Roughness": 0.10})
    fres = nodo(m, "Fresnel", {"IOR": 1.5})
    film = nodo(m, "MixShader", {0: fres.outputs[0], 1: suma.outputs[0], 2: brillo.outputs[0]})
    # Para el sol, la película es un vitral.
    vitral = nodo(m, "BsdfTransparent", {"Color": nodo(m, "Gamma", {0: color, 1: 1.0}).outputs[0]})
    rayo = nodo(m, "LightPath")
    caso = nodo(m, "MixShader", {0: rayo.outputs["Is Shadow Ray"], 1: film.outputs[0], 2: vitral.outputs[0]})
    hoyo = nodo(m, "BsdfTransparent")
    todo = nodo(m, "MixShader", {0: tex.outputs["Alpha"], 1: hoyo.outputs[0], 2: caso.outputs[0]})
    n.links.new(todo.outputs[0], sal.inputs[0])
    return m


def reels_rollo(padre=None, pos=(0, 0, 0), giro=0.0):
    """El chasis metálico de 35 mm, de pie. La ranura mira a +x."""
    g = grupo(pos, padre)
    g.rotation_euler = (0, 0, giro)
    acero, negro = metal("#c9ccd2", 0.28, "acero"), plastico("#0c0c0e", 0.35, subsup=0, nombre="negro-rollo")
    me = bpy.data.meshes.new("lata")
    n, r, h = 96, 0.125, 0.42
    me.from_pydata([(r * math.cos(TAU * i / n), r * math.sin(TAU * i / n), z) for z in (0.025, 0.025 + h) for i in range(n + 1)], [], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)])
    capa = me.uv_layers.new()
    for c in me.loops:
        i, z = c.vertex_index % (n + 1), c.vertex_index // (n + 1)
        capa.data[c.index].uv = (i / n + 24 / 360, z)  # Con la ranura a 24°, «Reels» queda mirando a la cámara.
    for f in me.polygons:
        f.use_smooth = True
    me.materials.append(impreso("reels-etiqueta", 0.26, 0.6, relieve=0.0))
    lata = bpy.data.objects.new("lata", me)
    bpy.context.scene.collection.objects.link(lata)
    lata.parent = g
    for z in (0.014, 0.456):
        cilindro(0.133, 0.028, acero, g, (0, 0, z), (math.pi / 2, 0, 0), 0.008)
    cilindro(0.055, 0.07, negro, g, (0, 0, 0.49), (math.pi / 2, 0, 0), 0.008)
    pieza(0.075, h + 0.01, 0.034, 0.006, acero, g, (0.145, -0.010, 0.235), 0.008)
    pieza(0.012, h - 0.03, 0.02, 0.002, negro, g, (0.180, -0.010, 0.235), 0.004)
    return g


def reels_caja(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """La cajita del rollo, 3,5 × 3,5 × 5,4 cm."""
    return caja(0.35, 0.35, 0.54, {"todas": cartulina(NOCHE), "frente": impreso("reels-caja", 0.35, 0.35), "izq": impreso("reels-lado", 0.35, 0.35), "der": impreso("reels-lado", 0.35, 0.35), "atras": impreso("reels-caja"), "arriba": impreso("reels-tapa", 0.35, 0.35)}, 0.005, padre, pos, giro)


# ---------- Bots de Discord: un juguete con su caja ----------
def bot(padre=None, pos=(0, 0, 0), giro=(0, 0, 0), cartel=True):
    """El robot de juguete, unos 16 cm, con su llave de cuerda."""
    g = grupo(pos, padre)
    g.rotation_euler = giro
    blanco = plastico("#f6f6f3", 0.26, 0.35, 0.05, "blanco-bot")
    azul, naranja, noche = plastico(C["azul"], 0.28, 0.3, nombre="azul-bot"), plastico(C["naranja"], 0.28, 0.3, nombre="naranja-bot"), plastico("#0b1046", 0.3, 0.3, nombre="noche-bot")
    # Cabeza: la del logo de los bots, a escala.
    cabeza = grupo((0, 0, 1.235), g)
    cabeza.scale = (0.3, 0.3, 0.3)
    cabeza.rotation_euler = (G(-3), G(5), G(4))
    _, ojos, antena, chispa = robot(padre=cabeza, blanco=blanco)
    for o in list(cabeza.children_recursive):  # De juguete no lleva la cola del globo.
        if o.type == "MESH" and min(v.co.z for v in o.data.vertices) < -1.2:
            bpy.data.objects.remove(o)
    # Torso, cuello y cintura.
    cilindro(0.10, 0.10, noche, g, (0, 0, 0.92), (math.pi / 2, 0, 0), 0.012)
    pieza(0.66, 0.50, 0.40, 0.13, azul, g, (0, 0, 0.655), 0.07)
    cilindro(0.168, 0.03, blanco, g, (0, -0.197, 0.675), bisel=0.010)
    calca("bots-pecho", 0.27, 0.27, 0.134, g, (0, -0.2135, 0.675), rugosidad=0.35, barniz=0.5, base="#ffffff", relieve=0)
    pieza(0.50, 0.07, 0.34, 0.03, noche, g, (0, 0, 0.385), 0.02)
    # Piernas y pies.
    for s in (-1, 1):
        cilindro(0.085, 0.20, blanco, g, (s * 0.165, 0, 0.27), (math.pi / 2, 0, 0), 0.015)
        for z in (0.225, 0.275, 0.325):
            toro(0.087, 0.011, naranja, g, (s * 0.165, 0, z))
        pieza(0.27, 0.19, 0.44, 0.07, naranja, g, (s * 0.175, -0.045, 0.095), 0.045)
    # Brazos: uno abajo y otro arriba, con el cartel.
    for s in (-1, 1):
        b = grupo((s * 0.375, 0, 0.80), g)
        bola(0.088, naranja, b)
        b.rotation_euler = (G(-14), G(7), 0) if s < 0 else (G(-10), G(-152), 0)
        cilindro(0.056, 0.30, blanco, b, (s * 0.02, 0, -0.20), (math.pi / 2, 0, 0), 0.012)
        for z in (-0.13, -0.19, -0.25):
            toro(0.058, 0.009, noche, b, (s * 0.02, 0, z))
        mano = LineString([(0.075 * math.sin(G(t)), 0.075 * math.cos(G(t))) for t in range(-128, 129, 4)]).buffer(0.024, 16)  # Pinza con puntas redondas.
        extruir(mano, 0.11, 0.018, naranja, b, (s * 0.02, 0, -0.43))
        if s > 0 and cartel:
            p = grupo((0.02, 0, -0.43), b)
            p.rotation_euler = (0, G(152), 0)
            cilindro(0.02, 0.62, blanco, p, (0, 0, 0.16), (math.pi / 2, 0, 0), 0.006)
            globo = unary_union([redondo(0.70, 0.34, 0.11, 0, 0.60), Polygon([(-0.16, 0.45), (-0.02, 0.45), (-0.17, 0.33)]).buffer(0.008)])
            plano_uv(extruir(globo, 0.045, 0.012, impreso("bots-globo", 0.28, 0.4, base=C["amarillo"], relieve=0), p), 0.60, 0.276, (0, 2), (0, 0.60))
    # La llave de cuerda, en el costado.
    oro = metal("#e7b84a", 0.2, "laton")
    llave = grupo((0.33, 0.04, 0.56), g)
    llave.rotation_euler = (G(28), 0, 0)
    cilindro(0.024, 0.16, oro, llave, (0.07, 0, 0), (0, 0, math.pi / 2), 0.004)
    aros = unary_union([Point(0.215, s * 0.078).buffer(0.082, 32).difference(Point(0.215, s * 0.082).buffer(0.040, 24)) for s in (-1, 1)] + [rect(0.13, -0.022, 0.235, 0.022)])
    extruir(aros, 0.032, 0.010, oro, llave)
    return g


def bots_caja(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """La caja con ventana, 14 × 9 × 20 cm."""
    g = grupo(pos, padre)
    g.rotation_euler = giro
    w, d, h, t = 1.4, 0.9, 2.0, 0.02
    amarillo, adentro = cartulina(C["amarillo"], "amarillo-caja", 0.42, 0.2), cartulina("#f4f1ea", "adentro", 0.8)
    marco = redondo(w, h, 0.008, 0, h / 2).difference(redondo(1.12, 1.08, 0.12, 0, 1.0))
    frente = extruir(marco, t, 0.004, impreso("bots-caja", 0.42, 0.25), g, (0, -d / 2 + t / 2, 0))
    plano_uv(frente, w, h, (0, 2), (0, h / 2))
    lamina(1.16, 1.12, 0.12, vidrio("acetato", 0.0, 0.05), g, (0, -d / 2 + t + 0.004, 1.0))
    for s, n in ((-1, "izq"), (1, "der")):
        caja(t, d - t, h - 0.004, {"todas": adentro, n: impreso("bots-lado", 0.42, 0.25)}, 0.003, g, (s * (w / 2 - t / 2), t / 2, 0.002))
    caja(w - 2 * t, t, h - 0.004, {"todas": adentro, "frente": impreso("bots-fondo", 0.5, 0.1), "atras": amarillo}, 0.003, g, (0, d / 2 - t / 2, 0.002))
    caja(w, d, t, {"todas": amarillo, "arriba": impreso("bots-tapa", 0.42, 0.25), "abajo": adentro}, 0.004, g, (0, 0, h - t / 2))
    caja(w - 2 * t, d - 2 * t, t, {"todas": adentro, "arriba": cartulina(C["azul"])}, 0.003, g, (0, 0, 0.002))
    return g


# ---------- Proyecto a medida: un metro plegable que arma la A del logo ----------
def regla(largo, mat, canto, padre=None, pos=(0, 0, 0), giro=0.0, inicio=0.0, ancho=0.25, grosor=0.034):
    """Un tramo del metro: puntas redondas y graduación de verdad (cada raya es un milímetro). Cuelga desde su remache."""
    g = grupo(pos, padre)
    g.rotation_euler = (0, giro, 0)
    forma = LineString([(0, 0), (0, -largo)]).buffer(ancho / 2, 24)
    ob = extruir(forma, grosor, 0.005, canto, g)
    cara = contorno(list(forma.buffer(-0.006).exterior.coords)[:-1], 0.002, 0.0009, mat)
    cara.parent, cara.location = g, (0, -grosor / 2 - 0.0002, 0)
    me = cara.data
    capa = me.uv_layers.active or me.uv_layers.new()
    for c in me.loops:
        v = me.vertices[c.vertex_index].co
        capa.data[c.index].uv = (inicio + (-v.z) / 7.0, v.x / ancho + 0.5)
    return g, ob


def medida_tarjeta(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """El metro plegado en su tarjeta colgante, 13 × 18,4 cm."""
    g = grupo(pos, padre)
    g.rotation_euler = giro
    w, h = 1.30, 1.842
    forma = redondo(w, h, 0.06, 0, h / 2).difference(redondo(0.34, 0.075, 0.037, 0, h - 0.075))
    ob = extruir(forma, 0.016, 0.003, impreso("medida-tarjeta", 0.4, 0.3), g)
    plano_uv(ob, w, h, (0, 2), (0, h / 2))
    a, largo = math.atan2(33.5, 66.0), 0.80
    c = grupo((0, -0.03, 0.98), g)
    blanco, canto = impreso("medida-cinta", 0.3, 0.3, relieve=0), plastico("#f3efe4", 0.4, nombre="canto-regla")
    for s, y in ((1, -0.036), (-1, 0.0)):
        regla(largo, blanco, canto, c, (0, y, 0), s * a, 0.0 if s > 0 else 0.13, 0.155, 0.03)
    laton = metal("#d9a93f", 0.24, "remache")
    for d, k in ((0, 0), (1, 1), (1, -1)):
        cilindro(0.032, 0.10, laton, c, (-k * largo * math.sin(a), -0.01, -d * largo * math.cos(a)), bisel=0.009)
    bola(0.13, plastico(C["amarillo"], 0.2, 0.5, nombre="bola"), g, (0, -0.128, 0.34))  # Apoyada en la tarjeta, sin asomarse por atrás.
    return g


def reels_exhibidor(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """Una ruma de cajitas de película, como en la vitrina de una tienda de fotos."""
    g = grupo(pos, padre)
    g.rotation_euler = giro
    azar = np.random.default_rng(3)
    k = 1.55
    for piso, cuantas in enumerate((3, 2, 1)):
        for i in range(cuantas):
            c = reels_caja(g, ((i - (cuantas - 1) / 2) * 0.37 * k, azar.uniform(-0.02, 0.02), piso * 0.5405 * k), (0, 0, G(azar.uniform(-7, 7))))
            c.scale = (k, k, k)
    return g


def video_fila(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """Varias fundas de canto y una de frente."""
    g = grupo(pos, padre)
    g.rotation_euler = giro
    for i in range(3):
        video_funda(g, (-0.78 + i * 0.285, 0.10 + 0.02 * (i % 2), 0), (0, 0, G(90)))
    video_funda(g, (0.42, 0.0, 0), (0, 0, G(6)))
    return g


def apps_parada(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """La caja de bombones cerrada, de pie, con la tapa al frente."""
    g = grupo(pos, padre)
    g.rotation_euler = giro
    t = apps_tapa(g, (0, 0, 1.395), (math.pi / 2, 0, 0))
    return g, t


def etiqueta_precio(nombre, padre=None, pos=(0, 0, 0), giro=(0, 0, 0), ancho=1.24):
    """La etiqueta que va en el canto de la repisa."""
    g = grupo(pos, padre)
    g.rotation_euler = giro
    alto = ancho * 330 / 1240
    pieza(ancho + 0.02, alto + 0.02, 0.014, 0.02, plastico("#ffffff", 0.3, 0.3, nombre="porta"), g, (0, 0, 0), 0.004)
    calca(f"precio-{nombre}", ancho, alto, 0.014, g, (0, -0.0085, 0), rugosidad=0.5, barniz=0.0, relieve=0.02)
    return g


def web_cerrada(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    azul = cartulina(C["azul"], "azul-cerrada", 0.42, 0.2)
    return caja(2.43, 0.52, 1.924, {"todas": azul, "frente": impreso("web-tapa", 0.42, 0.25)}, 0.012, padre, pos, giro)


def bots_exhibido(padre=None, pos=(0, 0, 0), giro=(0, 0, 0)):
    """El robot adentro de su caja, mirando por la ventana."""
    g = bots_caja(padre, pos, giro)
    r = bot(g, (0, 0.05, 0.022), cartel=False)
    r.scale = (0.98, 0.98, 0.98)
    return g


def medida_colgada(padre=None, pos=(0, 0, 0), giro=(0, 0, 0), fondo=0.7):
    """La tarjeta en su gancho."""
    g = medida_tarjeta(padre, pos, giro)
    acero = metal("#d5d8de", 0.2, "gancho")
    for s in (-1, 1):
        cilindro(0.014, fondo + 0.25, acero, g, (s * 0.09, fondo / 2 - 0.08, 1.77), bisel=0.004)
    cilindro(0.014, 0.20, acero, g, (0, -0.20, 1.77), (0, 0, math.pi / 2), 0.004)
    return g


def vitrina(filas, fondo=1.15, tabla=0.10, frente=0.50, pos=(0, 0, 0)):
    """Una repisa blanca con un nicho de color por producto. `filas`, de abajo hacia arriba: (alto, [(ancho, color, id, función)…])."""
    g = grupo(pos)
    blanco = cartulina("#fbfaf6", "melamina", 0.35, 0.25)
    total = sum(n[0] for n in filas[0][1]) + tabla * (len(filas[0][1]) + 1)
    z = 0.0
    for alto, nichos in filas:
        caja(total, fondo, frente, {"todas": blanco}, 0.008, g, (0, fondo / 2, z))
        z += frente
        x = -total / 2
        caja(tabla, fondo, alto, {"todas": blanco}, 0.006, g, (x + tabla / 2, fondo / 2, z))
        for ancho, color, nombre, pone in nichos:
            x += tabla
            tinte = cartulina(C[color], f"nicho-{color}", 0.7)
            cx, e, b = x + ancho / 2, 0.006, 0.05
            # Forro de color: piso, cielo, costados y fondo.
            me = bpy.data.meshes.new("forro")
            x0, x1, y0, y1, z0, z1 = x + e, x + ancho - e, b, fondo - 0.02, z + e, z + alto - e
            v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
            me.from_pydata(v, [], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (1, 5, 6, 2), (3, 2, 6, 7)])
            me.materials.append(tinte)
            forro = bpy.data.objects.new("forro", me)
            bpy.context.scene.collection.objects.link(forro)
            forro.parent = g
            pone(g, (cx, 0.0, z + e))
            etiqueta_precio(nombre, g, (cx, -0.008, z - frente / 2), ancho=min(1.72, ancho - 0.06))
            x += ancho
            caja(tabla, fondo, alto, {"todas": blanco}, 0.006, g, (x + tabla / 2, fondo / 2, z))
        z += alto
    caja(total, fondo, 0.12, {"todas": blanco}, 0.008, g, (0, fondo / 2, z))
    return g, total, z + 0.12
