# Rostros esculpidos

Generan `frontend/stage-plot-cabeza-datos.ts`. La app no los necesita para funcionar.

Fuente: `human-base-meshes-bundle v1.4.1` de Blender Studio (Dan Ulrich), CC0, de download.blender.org. No se guarda en el proyecto.

1. `blender -b --factory-startup --disable-autoexec human_base_meshes_bundle.blend --python saca.py -- <carpeta>`: saca las dos cabezas.
2. `blender -b --factory-startup --python esculpe.py -- <carpeta> x muestra`: las ajusta y esculpe, y mide la piel desde el centro del cráneo.
3. `python datos.py <carpeta> ../../frontend/stage-plot-cabeza-datos.ts`: borra la oreja, une el cuello, suaviza y comprime (numpy, scipy, Pillow).
