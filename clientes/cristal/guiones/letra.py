"""Recorta la letra Geologica (licencia SIL OFL) a lo que usa la página: peso y filo, con los signos del español.

  python -I letra.py geologica-latin-full-normal.woff2 geologica.woff2
"""

import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

f = TTFont(sys.argv[1])
o = subset.Options(flavor="woff2", layout_features=["kern", "liga", "calt", "ccmp", "locl", "mark", "tnum", "lnum", "case"], notdef_outline=True, name_IDs=[0, 1, 2, 13, 14])
s = subset.Subsetter(o)
s.populate(text="".join(map(chr, range(32, 127))) + "¡¿ÁÉÍÑÓÚÜáéíñóúüºª°·×–—‘’“”«»…•©→←↑↓↗²$½⅓\u00a0\u202f")
s.subset(f)
f = instantiateVariableFont(f, {"CRSV": 0, "slnt": 0, "wght": (300, 900)})
f.flavor = "woff2"
f.save(sys.argv[2])
falta = [c for c in "¡¿ÁÉÍÑÓÚáéíñóúü°·×–“”«»…©²→↗" if ord(c) not in f.getBestCmap()]
print("faltan:", falta)
