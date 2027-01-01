#!/usr/bin/env bash
# Todas las tomas en 3D del reel: los cuatro teléfonos (quietos, llegando y yéndose) y los papeles de fondo.
#   PYTHON=…/bin/python ARTES=… TELA=altura.npy bash scripts/fotos/telefonos.sh "$TALLER/3d" [traje…]
# ARTES es la carpeta que dejó artes.mjs y TELA la que dibuja clientes/kenpo/3d/tela.py. Demora cerca de media hora.
set -euo pipefail
aqui=$(dirname "$0")
salida=${1:?carpeta de salida}
trajes=("${@:2}")
((${#trajes[@]})) || trajes=(papeles toldo cinto casco nada)
export PYTHONDONTWRITEBYTECODE=1
tomar() { "${PYTHON:-python3}" "$aqui/telefonos.py" --artes "${ARTES:?carpeta con las láminas}" --tela "${TELA:?altura.npy}" --salida "$salida" "$@" >>"$salida/tomas.log" 2>&1; echo "$* · $(date +%T)"; }
mkdir -p "$salida"
for t in "${trajes[@]}"; do
  [[ $t == papeles ]] && { tomar --traje papeles --cuadros rojo,amarillo,azul,naranja; continue; }
  colores=(); [[ $t == cinto ]] && colores=(--colores 1)
  tomar --traje "$t" --toma quieto --ancho 2200 "${colores[@]}"  # Quieto se ve de cerca: sale más grande.
  tomar --traje "$t" --toma entra
  tomar --traje "$t" --toma sale
done
