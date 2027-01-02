#!/bin/bash
# Todo lo que se dibuja en 3D para la serie «En caso de…» (scripts/video/casos.mjs): el muro, la caja de emergencia con cada
# servicio adentro, el martillo, el vidrio que se rompe, los envases que giran, el botón y el tornillo. Cerca de dos horas
# sin tarjeta gráfica.
#
#   PYTHON=…/bin/python LETRAS=carpeta CUADROS=carpeta scripts/fotos/casos.sh taller
#
# PYTHON tiene bpy, numpy, scipy y Pillow; LETRAS, los .ttf de Anybody y Rubik, y CUADROS, las imágenes que van en los envases:
# los mismos de todo.sh. Lo que ya está hecho no se repite: para rehacer algo, hay que borrarlo antes.
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
taller=$(realpath -m "$1")
artes=$taller/artes sale=$taller/3d
mkdir -p "$artes" "$sale"
python=${PYTHON:-python3}
caja() { "$python" "$aqui/gabinete.py" --artes "$artes" --salida "$sale" "$@"; }
falta() { [ ! -e "$sale/$1" ]; }

[ -e "$artes/iconos.json" ] || node --experimental-strip-types --no-warnings "$aqui/artes.mjs" "${LETRAS:?carpeta con las letras}" "${CUADROS:?carpeta con las imágenes}" "$artes"
if falta muro.webp; then "$python" "$aqui/muro.py" "$sale/muro.webp" --escala 1; fi
if falta tornillo.webp; then caja --que tornillo --muestras 48; fi
if falta boton-5.webp; then caja --que boton --ancho 900 --muestras 32; fi
for envase in web apps bots reels video medida rota fono vacia; do
  if falta "gabinete-$envase.webp"; then caja --que gabinete --envase "$envase" --ancho 1560 --muestras 24; fi
done
for color in amarillo azul; do
  if falta "martillo-$color-15.webp"; then caja --que martillo --color "$color" --ancho 1300 --muestras 20; fi
done
if falta astillas-21.webp; then caja --que astillas --ancho 1300 --muestras 20; fi
for envase in web apps bots reels video medida; do
  if falta "$envase-gira-23.webp"; then caja --que vueltas --envase "$envase" --ancho 1000 --muestras 16; fi
done
# Al final, con todo lo anterior listo: dónde queda cada envase dentro de su caja.
if falta envases.json; then caja --que medidas; fi
echo "Listo: $(ls "$sale" | wc -l) archivos en $sale"
