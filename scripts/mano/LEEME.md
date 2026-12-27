# Mano real

Genera `frontend/stage-plot-mano-datos.ts`. La app no necesita estos archivos para funcionar.

Fuente: «Hand - Realistic» de `human-base-meshes-bundle v1.4.1` (Blender Studio, Dan Ulrich), CC0, de download.blender.org. No se guarda en el proyecto.

1. `blender -b <base>.blend --python saca.py -- <carpeta>/mano.json`: saca dos niveles de malla y la luz ambiente por vértice.
2. `python datos.py <carpeta>/mano.json ../../frontend/stage-plot-mano-datos.ts`: ubica las articulaciones, reparte los pesos, modela las uñas y comprime (numpy, scipy).
