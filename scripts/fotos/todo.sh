#!/usr/bin/env bash
# De los envases a las publicaciones, en orden.
#   PYTHON=…/bin/python LETRAS=… CUADROS=… bash scripts/fotos/todo.sh /tmp/fotos [foto…]
# Con SOLO_TEXTOS=1 no repite las fotos: cambia títulos, etiquetas y precios sobre las que ya están.
# La repisa lleva los precios impresos en la foto: si cambian, hay que repetirla (foto «grupo»).
set -euo pipefail
aqui=$(dirname "$0")
taller=${1:?carpeta de trabajo}
fotos=("${@:2}")
((${#fotos[@]})) || fotos=(web apps reels video bots medida grupo)
export PYTHONDONTWRITEBYTECODE=1
py=${PYTHON:-python3} letras=${LETRAS:?carpeta con anybody.ttf, rubik.ttf y marcador.ttf}
if [[ -z ${SOLO_TEXTOS:-} ]]; then
  node "$aqui/artes.mjs" "$letras" "${CUADROS:?carpeta con las imágenes de la película}" "$taller/artes"
  for f in "${fotos[@]}"; do
    "$py" "$aqui/fotos.py" --foto "$f" --artes "$taller/artes" --letras "$letras" --salida "$taller/fotos" --ancho "${ANCHO:-1440}" --muestras "${MUESTRAS:-48}" >"$taller/$f.log" 2>&1
    echo "$f $(date +%T)"
  done
fi
node "$aqui/carteles.mjs" "$letras" "$taller/carteles"
"$py" "$aqui/componer.py" "$taller/fotos" "$taller/carteles" "$taller/finales"
"$py" "$aqui/entrega.py" "$taller/finales" "$taller/entrega"
