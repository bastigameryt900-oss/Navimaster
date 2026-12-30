#!/bin/bash
# Todas las tomas de la Coca-Cola. Necesita Blender como módulo de Python (pip install bpy) y etiqueta.mjs ya corrido.
#   PY=ruta/al/python bash clientes/al-paso/3d/tomas.sh  →  python guiones/tomas.py 3d medios/coca
cd "$(dirname "$0")" || exit 1; PY=${PY:-python3}; mkdir -p giro final
$PY lata.py giro giro/g%02d.png --cuadros 0-29 --ancho 640 --alto 1144
$PY lata.py portada final/portada.png --ancho 1040 --alto 1280 --muestras 128 --color "#FFC01F"
$PY lata.py meson final/meson.png --fondo pared.webp --ancho 1080 --alto 1350 --muestras 160
for k in 1 2 3 4; do $PY lata.py hielo final/hielo-$k.png --semilla $k --ancho 420 --alto 420 --muestras 128 --color "#E4000F"; done
