#!/usr/bin/env bash
# Prepara Python con Blender (bpy) para fabricar decorados, objetos y personajes. Para hacer vídeos no hace falta.
# Uso: bash fabricas/preparar.sh [carpeta]   -> luego: <carpeta>/bin/python fabricas/escenarios/decorado.py ...
set -euo pipefail
carpeta="${1:-$(cd "$(dirname "$0")/.." && pwd)/.cache/blender}"
if [ ! -x "$carpeta/bin/python" ]; then
  if command -v uv >/dev/null; then uv venv -q --seed --python 3.13 "$carpeta"; else python3.13 -m venv "$carpeta"; fi
fi
"$carpeta/bin/python" -m pip install -q bpy==5.3.1 numpy==2.6.0 scikit-image==0.26.0
"$carpeta/bin/python" -c "import bpy; print('Blender', bpy.app.version_string, 'listo')"
echo "Python: $carpeta/bin/python"
