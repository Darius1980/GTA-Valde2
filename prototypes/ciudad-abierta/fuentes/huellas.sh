#!/bin/bash
# Lo usa .github/workflows/publicar-web.yml: pone en index.html la huella de cada archivo y escribe version.txt.
# Así, al publicar, el navegador vuelve a bajar lo que ha cambiado y solo eso.  Uso: huellas.sh carpeta
set -euo pipefail
cd "$1"; mapa=""
while read -r f; do n=${f#./}; n=${n%.js}; mapa+="'$n':'$(md5sum "$f" | cut -c1-8)',"; done < <(find . -name '*.js' -not -path './fuentes/*' -not -path './evidence/*' | sort)
todo=$( (echo "$mapa"; cat index.html) | md5sum | cut -c1-12)
grep -q 'const VERSIONES = {};' index.html || { echo "No encuentro VERSIONES en index.html"; exit 1; }
sed -i "s|const VERSIONES = {};|const VERSIONES = {${mapa}'todo':'$todo'};|" index.html
echo "$todo" > version.txt
