"""
Convierte palabras en trazos, para que los logos no dependan de tener la letra instalada.

  python scripts/logos/letras.py <carpeta de fuentes> scripts/logos/letras.json

Las fuentes son de Google Fonts con licencia abierta (OFL): anybody, unbounded, outfit, syne...
Cada palabra sale con la línea de base en y = 0, a 1000 unidades por em, y con la caja de su dibujo.
Necesita fonttools, uharfbuzz y skia-pathops.
"""
import io
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import uharfbuzz as hb
from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.varLib.instancer import instantiateVariableFont

# id: fuente, ejes, texto, separación extra entre letras (milésimas de em)
PALABRAS = {
    "anillo-aurora": ("anybody", {"wght": 800, "wdth": 125}, "aurora", 0),
    "anillo-studios": ("anybody", {"wght": 400, "wdth": 125}, "studios", 0),
    "grada-aurora": ("anybody", {"wght": 900, "wdth": 150}, "aurora", -6),
    "grada-studios": ("anybody", {"wght": 500, "wdth": 150}, "studios", 0),
    "amanecer-aurora": ("unbounded", {"wght": 700}, "aurora", -10),
    "amanecer-studios": ("unbounded", {"wght": 400}, "studios", 60),
    "cortina-aurora": ("anybody", {"wght": 900, "wdth": 62}, "AURORA", 6),
    "cortina-studios": ("anybody", {"wght": 900, "wdth": 62}, "STUDIOS", 6),
    "play-aurora": ("syne", {"wght": 800}, "Aurora", -8),
    "play-studios": ("syne", {"wght": 800}, "Studios", -8),
    "ojo-aur": ("anybody", {"wght": 900, "wdth": 125}, "aur", 0),
    "ojo-ra": ("anybody", {"wght": 900, "wdth": 125}, "ra", 0),
    "ojo-o": ("anybody", {"wght": 900, "wdth": 125}, "o", 0),
    "ojo-studios": ("anybody", {"wght": 500, "wdth": 125}, "studios", 0),
    "mosaico-aurora": ("outfit", {"wght": 800}, "aurora", -14),
    "mosaico-studios": ("outfit", {"wght": 500}, "studios", 0),
}


def trazar(carpeta: Path, archivo: str, ejes: dict, texto: str, aire: float):
    fuente = instantiateVariableFont(TTFont(carpeta / f"{archivo}.ttf"), ejes)
    removeOverlaps(fuente, ignoreErrors=True)
    datos = io.BytesIO()
    fuente.save(datos)
    letra = hb.Font(hb.Face(datos.getvalue()))
    linea = hb.Buffer()
    linea.add_str(texto)
    linea.guess_segment_properties()
    hb.shape(letra, linea, {"kern": True, "liga": False})
    dibujos, orden, k = fuente.getGlyphSet(), fuente.getGlyphOrder(), 1000 / fuente["head"].unitsPerEm
    caja, trazos, x = BoundsPen(dibujos), [], 0
    for info, lugar in zip(linea.glyph_infos, linea.glyph_positions):
        t = Transform(k, 0, 0, -k, (x + lugar.x_offset) * k, 0)
        camino = SVGPathPen(dibujos, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
        for lapiz in (camino, caja):
            dibujos[orden[info.codepoint]].draw(TransformPen(lapiz, t))
        trazos.append(camino.getCommands())
        x += lugar.x_advance + aire / k
    os2 = fuente["OS/2"]
    return {"letras": trazos, "caja": [round(v, 1) for v in caja.bounds], "ancho": round(x * k, 1), "equis": round(os2.sxHeight * k, 1), "mayus": round(os2.sCapHeight * k, 1)}


if __name__ == "__main__":
    carpeta, salida = Path(sys.argv[1]), Path(sys.argv[2])
    with ProcessPoolExecutor() as obreros:
        trazos = list(obreros.map(trazar, [carpeta] * len(PALABRAS), *zip(*PALABRAS.values())))
    salida.write_text(json.dumps(dict(zip(PALABRAS, trazos)), ensure_ascii=False, indent=0) + "\n")
    print(len(PALABRAS), "palabras en", salida)
