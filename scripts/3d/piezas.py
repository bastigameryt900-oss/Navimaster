"""Las piezas con que se arman las escenas: formas, letras, luces, el anillo de gajos y el robot."""

from estudio import *

TAU = math.tau
C = COLORES
FUENTES = ""  # Carpeta con anybody.ttf: la pone cada escena.
SUELTAS = False  # Solo el producto, sin fondo y sin anillo: el suelo le da su luz, pero no se ve.


def grupo(pos=(0, 0, 0), padre=None):
    g = bpy.data.objects.new("grupo", None)
    bpy.context.scene.collection.objects.link(g)
    g.location = pos
    g.parent = padre
    return g


def pieza(ancho, alto, fondo, r, mat, padre=None, pos=(0, 0, 0), bisel=0.05):
    ob = contorno(rect_redondo(ancho, alto, r), fondo, min(bisel, fondo / 2 - 0.002), mat)
    ob.parent = padre
    ob.location = pos
    return ob


def lamina(ancho, alto, r, mat, padre=None, pos=(0, 0, 0)):
    """Placa sin grosor con la imagen del material encajada."""
    pts = rect_redondo(ancho, alto, r)
    malla = bpy.data.meshes.new("lamina")
    malla.from_pydata([(x, 0, z) for x, z in pts], [], [list(range(len(pts)))])
    uv = malla.uv_layers.new()
    for lazo in malla.loops:
        x, z = pts[lazo.vertex_index]
        uv.data[lazo.index].uv = (x / ancho + 0.5, z / alto + 0.5)
    ob = bpy.data.objects.new("lamina", malla)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    if ob.data.polygons[0].normal.y > 0:
        ob.data.flip_normals()
    ob.parent = padre
    ob.location = pos
    return ob


def bola(r, mat, padre=None, pos=(0, 0, 0)):
    ob = esfera(r, mat, (0, 0, 0), 64)
    ob.parent = padre
    ob.location = pos
    return ob


def cilindro(r, alto, mat, padre=None, pos=(0, 0, 0), giro=(0, 0, 0), bisel=0.05):
    pts = [(r * math.cos(TAU * i / 96), r * math.sin(TAU * i / 96)) for i in range(96)]
    ob = contorno(pts, alto, bisel, mat)  # El eje queda en y.
    ob.parent = padre
    ob.location = pos
    ob.rotation_euler = giro
    return ob


def media_luna(r, fondo, mat, padre=None, pos=(0, 0, 0), bisel=0.05):
    """Media luna de canto redondo: los ojos contentos del bot."""
    pts = [(r * math.cos(math.pi * i / 48), r * math.sin(math.pi * i / 48)) for i in range(49)]
    ob = contorno(pts, fondo, min(bisel, fondo / 2 - 0.002), mat)
    ob.parent = padre
    ob.location = pos
    return ob


def triangulo(r, fondo, mat, padre=None, pos=(0, 0, 0), redondo=0.28, bisel=0.05):
    """Símbolo de reproducir, con las puntas redondeadas."""
    vert = [(r * math.cos(ang), r * math.sin(ang)) for ang in (0, TAU / 3, 2 * TAU / 3)]
    c, pts = redondo * r, []
    for i, ang in enumerate((0, TAU / 3, 2 * TAU / 3)):
        cx, cz = vert[i][0] * (1 - 2 * redondo), vert[i][1] * (1 - 2 * redondo)
        for k in range(17):
            b = ang - math.pi / 3 + 2 * math.pi / 3 * k / 16
            pts.append((cx + c * math.cos(b) * 1.0, cz + c * math.sin(b)))
    ob = contorno(pts, fondo, min(bisel, fondo / 2 - 0.002), mat)
    ob.parent = padre
    ob.location = pos
    return ob


def texto(frase, alto, mat, padre=None, pos=(0, 0, 0), fuente="anybody.ttf", grosor=0.012):
    c = bpy.data.curves.new("texto", "FONT")
    c.body = frase
    c.font = bpy.data.fonts.load(os.path.join(FUENTES, fuente), check_existing=True)
    c.size, c.extrude, c.align_x, c.align_y = alto, grosor, "CENTER", "CENTER"
    c.space_character = 0.97
    ob = bpy.data.objects.new("texto", c)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    ob.parent = padre
    ob.location = pos
    return ob


def luces(mundo_hex, boveda=0.5, sol=0.5, giro=(0.55, 0.62, -1.0)):
    """El suelo se ve del color pedido aunque la escena lleve más o menos luz: no hay fondo que casar."""
    mundo("#ffffff", boveda, mundo_hex)
    d = bpy.data.lights.new("dia", "SUN")
    v = Vector(giro).normalized()
    d.energy, d.angle = sol * math.pi / -v.z, math.radians(24)
    ob = bpy.data.objects.new("dia", d)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = v.to_track_quat("-Z", "Y").to_euler()
    m = material("suelo", tuple(lineal(mundo_hex) / (boveda + sol)), 1.0)
    m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0
    suelo(m).visible_camera = not SUELTAS


def gajo(r0, r1, medio, alto, mat, bisel=0.035, rendija=0.04, esquina=0.055):
    """Un trozo de corona tendido en el suelo, con el origen en su canto de dentro: de ahí se inclina."""

    def centro(r, lado):
        b = lado * (medio - math.asin((rendija / 2 + esquina) / r))
        return r * math.sin(b), r * math.cos(b), b

    def arco(c, ini, fin):
        return [(c[0] + esquina * math.cos(b), c[1] + esquina * math.sin(b)) for b in np.linspace(ini, fin, 6)]

    def borde(r, ini, fin):
        return [(r * math.sin(b), r * math.cos(b)) for b in np.linspace(ini, fin, 7)[1:-1]]

    fd, fi = centro(r1 - esquina, 1), centro(r1 - esquina, -1)
    di, dd = centro(r0 + esquina, -1), centro(r0 + esquina, 1)
    pts = arco(fd, -medio, math.pi / 2 - fd[2]) + borde(r1, fd[2], fi[2]) + arco(fi, math.pi / 2 - fi[2], math.pi + medio)
    pts += arco(di, math.pi + medio, 1.5 * math.pi - di[2]) + borde(r0, di[2], dd[2]) + arco(dd, 1.5 * math.pi - dd[2], TAU - medio)
    ob = contorno([(x, y - r0) for x, y in pts], alto, bisel, mat, resolucion=3)
    ob.data.transform(Euler((-math.pi / 2, 0, 0)).to_matrix().to_4x4())  # De pie a tendido…
    ob.data.transform(Matrix.Translation((0, 0, alto / 2)))  # …y apoyado en el suelo.
    return ob


def corona(fondo, dentro=1.36, fuera=2.86, centro=(0, 0.1, 0)):
    """El anillo de gajos de la app alrededor del producto. Devuelve la función que le hace dar la ola."""
    if SUELTAS:
        return lambda t, sube=0: None
    n = len(GAJOS)
    mats = {}

    def tinte(color):
        # Un gajo del color del suelo no se vería: va en blanco.
        color = "blanco" if C[color] == fondo else color
        return mats.setdefault(color, mats.get(color) or material(f"gajo-{color}", C[color], 0.36, barniz=0.35))

    piezas = []
    for i, (d, f, corte) in enumerate(GAJOS):
        r = dentro + (fuera - dentro) * corte
        for nivel, (r0, r1, color, alto) in enumerate(((dentro, r - 0.02, d, 0.2), (r + 0.02, fuera, f, 0.26))):
            g = grupo(centro)
            g.rotation_euler = (0, 0, -TAU * i / n)
            ob = gajo(r0, r1, math.pi / n, alto, tinte(color))
            ob.parent = g
            piezas.append((ob, r0, i / n, nivel))

    def ola(t, sube=0.55):
        for ob, r0, sitio, nivel in piezas:
            lejos = (sitio - t + 0.5) % 1 - 0.5  # Una vuelta entera por bucle.
            cresta = math.exp(-((lejos / 0.075) ** 2))
            ob.location = (0, r0, 0.02 + sube * cresta * (0.75 + 0.25 * nivel))
            ob.rotation_euler = (0.1 + 0.16 * nivel + 0.26 * cresta, 0, 0)

    ola.piezas = piezas
    return ola


def encendido(nombre, color):
    """Se ve exactamente de su color, esté donde esté: es una fuente de luz."""
    m = material(nombre, "#000000", 1.0, emite=1.0)
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Emission Color"].default_value = (*lineal(color), 1)
    p.inputs["Specular IOR Level"].default_value = 0
    return m


def corazon(r, fondo, mat, padre=None, bisel=0.05):
    """Dos lóbulos y una punta redonda unidos por sus tangentes."""
    cx, cz, rl, pz, rp = 0.47 * r, 0.3 * r, 0.52 * r, -0.72 * r, 0.16 * r
    dx, dz = cx, cz - pz
    d = math.hypot(dx, dz)
    base = math.atan2(dz, dx) - math.pi / 2 + math.asin((rl - rp) / d)  # Normal de la tangente derecha.
    base -= 2 * math.asin((rl - rp) / d)
    pts = [(rp * math.cos(b), pz + rp * math.sin(b)) for b in np.linspace(-math.pi - base, base, 14)]
    fin = math.pi - math.acos(cx / rl)
    pts += [(cx + rl * math.cos(b), cz + rl * math.sin(b)) for b in np.linspace(base, fin, 40)]
    pts += [(-x, z) for x, z in pts[:13:-1]]
    ob = contorno(pts, fondo, min(bisel, fondo / 2 - 0.002), mat)
    ob.parent = padre
    return ob


def robot(pos=(0, 0, 0), padre=None, blanco=None):
    """El bot: su cabeza es un globo de conversación. Devuelve el cuerpo, los ojos, la antena y su chispa."""
    blanco, noche = blanco or material("blanco", BLANCO, 0.42, barniz=0.25), material("noche", "#080b30", 0.16, barniz=0.6)
    naranja, luz = material("naranja", C["naranja"], 0.4, barniz=0.3), encendido("luz", C["amarillo"])
    cuerpo = grupo(pos, padre)
    pieza(2.7, 2.0, 1.25, 0.72, blanco, cuerpo, bisel=0.2)
    cola = contorno([(-0.95, -0.75), (-0.25, -0.75), (-0.98, -1.5), (-1.08, -1.46)], 0.62, 0.12, blanco)
    cola.parent = cuerpo
    pieza(2.06, 1.24, 0.3, 0.5, noche, cuerpo, (0, -0.56, 0.04), 0.1)
    ojos = [media_luna(0.27, 0.1, luz, cuerpo, (x, -0.73, -0.08), 0.03) for x in (-0.48, 0.48)]
    for x in (-1.45, 1.45):
        cilindro(0.34, 0.3, naranja, cuerpo, (x, 0, 0), (0, 0, math.pi / 2), 0.08)
    antena = grupo((0, 0, 0.98), cuerpo)
    cilindro(0.05, 0.5, blanco, antena, (0, 0, 0.22), (math.pi / 2, 0, 0), 0.02)
    return cuerpo, ojos, antena, bola(0.17, luz, antena, (0, 0, 0.55))
