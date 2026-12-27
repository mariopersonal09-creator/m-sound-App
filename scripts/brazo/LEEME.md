# Brazo real

Genera `frontend/stage-plot-brazo-datos.ts`. La app no necesita estos archivos para funcionar.

Fuente: cuerpos realistas de hombre y mujer de `human-base-meshes-bundle v1.4.1` (Blender Studio, Dan Ulrich), CC0, de download.blender.org. No se guardan en el proyecto.

1. `blender -b <base>.blend --python saca.py -- <carpeta>`: saca las dos mallas.
2. `python datos.py <carpeta> ../../frontend/stage-plot-brazo-datos.ts`: mide el radio del brazo por altura y por ángulo, desde el pliegue del codo hacia el pulgar, y lo comprime (numpy, scipy).
