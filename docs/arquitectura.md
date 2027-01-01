# M Sound · arranque y arquitectura

Consulta la [guía de integración y pruebas](integracion.md) para comparar los dos modos de servidor, el [motor acústico en Python](motor_acustico.md) y el [contraste con la arquitectura propuesta](contraste_arquitectura.md).

**Plan de evolución del 29 de diciembre de 2026** · [Flujo actual](interno/levantamiento-stage-plot.md) · [Arquitectura objetivo, pruebas y tareas](interno/plan-msound.md) · [Diagramas en PDF](interno/MSound-secuencias.pdf)

## Abrir en campo

- **Portátil.** Extrae el ZIP completo y abre `portatil/index.html`. Conserva juntos los archivos. Puedes copiar la carpeta a una memoria USB. Los ejemplos están incluidos y la captura depende de los permisos y capacidades del navegador.
- **Web.** Con el servidor activo una vez, abre la portada y espera el aviso «Lista para abrir sin conexión». Guarda la dirección como favorito. Puedes cerrar todas las pestañas y detener el servidor. Vuelve desde el mismo perfil, protocolo, dirección y puerto. Al borrar los datos del sitio tendrás que repetir la preparación. Para actualizar, inicia el servidor actualizado, abre la portada, cierra todas las pestañas de la app y vuelve a entrar.
- **Proyectos.** Usa Guardar escenario o Guardar plano para llevar los archivos de un perfil o equipo a otro. Los borradores del navegador dependen del origen. El micrófono, el lazo, los WAV y los borradores de medición se procesan localmente.

## Ejecución en Windows

El paquete portátil ya compilado funciona por separado. Para desarrollar usa Node 24 o posterior y Python 3.13. Node compila la interfaz. El servidor FastAPI ya compilado solo necesita Python. Desde la raíz del repositorio, la preparación de un equipo nuevo es

```powershell
npm ci
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm run app:api
```

La dirección es <http://127.0.0.1:5173/>. El modo `npm run app` mantiene el servidor Node con retardos y cálculo de cobertura en el navegador. `npm run build:offline` genera la carpeta portátil y el inventario que usa el navegador. El manifiesto web permite la ejecución independiente en navegadores compatibles. El sistema de caché usa una versión del contenido y solo guarda los archivos del programa.

## Probar el backend a mano

Abre `backend/main.py` en Visual Studio Code y pulsa ▷. La terminal muestra el mismo menú que la web. Cada opción llama a la ruta real de la API e imprime la ruta, el código de respuesta y el resultado. No hace falta abrir el servidor ni compilar la interfaz.

Usa la misma base local que la aplicación: las cuentas y los documentos que crees quedan guardados. La medición con micrófono, el visor 3D y el dibujo del Stage Plot solo existen en la web.

## Flujo de cálculo

1. En **Escenario guardado**, elige **Ejemplo de retardos** y **Proponer B**. FastAPI recibe el escenario. El motor Python lo valida y calcula los tiempos y ajustes en todos los receptores. Node y el navegador mantienen el cálculo TypeScript independiente. La llegada incluye distancia dividida por velocidad, retardo DSP y latencia propia. Se añade a cada vía la diferencia con la última llegada. El usuario acepta o descarta la nueva B.
2. Elige **Ejemplo de ocho cajas** y **Calcular cobertura**. Puedes cambiar frecuencia y suma. Para variar posiciones, orientaciones, nivel, fase, retardo o directividad, abre una copia editada de `escenarios/ocho-cajas.msound.json`. El visor 3D admite el mismo archivo.
3. En **Ejemplo de arreglo vertical**, compara **Recta** y **En J**. FastAPI recibe el escenario en `POST /api/v1/mapas?variante=A` o con variante B. El motor Python valida, prepara la geometría y evalúa interferencias y arreglos por frecuencia o banda, también con perfiles comerciales. Los límites son 64 fuentes, 40.000 puntos, 250.000 pares fuente-punto y 60 millones de evaluaciones en banda. El navegador retoma el cálculo con sus propios límites si el servidor responde 413.
4. Cada contribución tiene amplitud `10^((nivelEje + Gh + Gv)/20) × r0/r` y fase `fasePropia + inversión × π − 2πf(r/c + retardo)`. Las ganancias se interpolan linealmente en dB en los ejes locales. Se suman presiones complejas para fuentes coherentes y cuadrados de amplitud para independientes. El nivel es diez veces el logaritmo decimal del cuadrado resultante. Ver [fórmulas de interferencias](formulas_etapa3.md).
5. Los vectores se ordenan por filas con X como índice rápido. Las coordenadas están en metros. El servidor devuelve niveles en dB, escala, fase en radianes y presión cuadrática en las unidades de referencia de la escena. La fase es indefinida en la suma incoherente o en un nulo. Un nivel `null` señala coincidencia con la fuente y `"nulo"` indica cancelación total. El mapa es de campo directo, sin reflexiones ni absorción atmosférica. La directividad del ejemplo es sintética.
6. Sin backend, TypeScript calcula las mismas magnitudes de nivel para la vista. La interfaz muestra el origen del cálculo. Los errores de validación llegan al usuario. El paquete portátil incluye la lógica local y los recursos de Stage Plot.

En las columnas de línea continua, la respuesta vertical multiplica la presión por sen(x)/x con x = π × altura × frecuencia × sen(elevación) / velocidad. Se conserva el signo. Cada banda usa entre 16 y 8192 muestras logarítmicas según la dispersión de llegadas y el tamaño del elemento. Se promedia la energía antes de convertirla a dB, con peso uniforme para ruido rosa y proporcional a la frecuencia para blanco. La banda carece de fase única.

## Proyectos y permisos

Para instalar el almacén privado en otro Windows x64 con Python 3.13, ejecuta una vez antes de iniciar la API

```powershell
npm install --prefix (Join-Path $env:LOCALAPPDATA 'MSound/postgres18') --ignore-scripts --no-audit --no-fund --save-exact '@embedded-postgres/windows-x64@18.7.0-beta.19'
```

`npm run app:api` inicia PostgreSQL 18 en 127.0.0.1, puerto 55438. Al cerrar con Ctrl+C detiene la instancia que inició. Los datos permanecen en `%LOCALAPPDATA%\MSound\privado\datos18`. La clave del propietario local está en `%LOCALAPPDATA%\MSound\privado\acceso.txt` y permanece vigente sin vencimiento. Consérvala en privado. En **Escenario guardado → Sincronizar proyectos**, usa tu sesión de Mi cuenta o introduce la clave para el espacio del equipo y pulsa **Mis proyectos**. Selecciona el ID y abre el proyecto. Antes del evento, exporta los escenarios a archivos para abrirlos con la edición portátil sin depender de PostgreSQL. El ZIP solo contiene el programa y sus ejemplos.

Una conexión externa definida en el entorno tiene prioridad sobre la base local.

Configura `MSOUND_DATABASE_URL` en el entorno del proceso con una base PostgreSQL dedicada. El administrador puede ejecutar `.venv\Scripts\python.exe -m backend.cuenta --dias 30 --editar` para inicializar las tablas y emitir una clave aleatoria. La base guarda su huella SHA-256 y la vigencia. El plazo es un ejemplo configurable. La opción de lectura se aplica al omitir `--editar`. La vigencia controla el acceso a la sincronización y se administra manualmente.

Con la base configurada, arranca FastAPI y abre **Sincronizar proyectos**. Para compartir usa claves individuales vinculadas al titular. La sincronización es manual. Para actualizar un proyecto existente, ábrelo desde el servidor antes de editarlo. Cada escritura verifica la revisión. Si aparece un conflicto, guarda una copia local antes de abrir la revisión remota. Consulta la [guía de respaldos, restauración y alojamiento](operacion.md).

| Operación | Contrato |
|---|---|
| GET /api/v1/capacidades | Indica si se configuró el almacén |
| GET /api/v1/proyectos | Lista ID, nombre y revisión de la cuenta por actualización reciente |
| GET /api/v1/proyectos?id=… | Devuelve el escenario de la cuenta y su revisión |
| PUT /api/v1/proyectos?revision=0 | Crea un escenario del propietario |
| PUT /api/v1/proyectos?revision=N | Actualiza si la revisión actual es N |

Las operaciones de proyecto requieren `Authorization: Bearer <clave>`. El estado 401 indica credenciales pendientes, 403 una restricción de escritura o de vigencia y 409 una revisión en conflicto o el máximo de 500 escenarios. Los servicios locales de cálculo permanecen disponibles sin cuenta. El piloto escucha exclusivamente en la interfaz local. Compartir entre equipos mediante un servicio alojado requiere definir y configurar ese destino.

## Verificación y alcance

- `npm run typecheck`, `npm test -- --maxWorkers=3` y `npm run test:api` cubren TypeScript y el servidor Node.
- `.venv\Scripts\python.exe -m unittest -v backend.test_api` compara ambas sumas en los 1.599 puntos de interferencia y prueba arreglos de 2.255 puntos, bandas, casos especiales, retardos y calculadoras, y comprueba que la API no lance otros procesos. Para incluir persistencia usa `MSOUND_TEST_DATABASE_URL` con una base desechable. Las pruebas crean registros sintéticos.
- `.venv\Scripts\python.exe -X utf8 -m unittest tests.motor.test_motor` prueba el motor por separado y lo compara con TypeScript.
- La validación física requiere el [ensayo con las DBR12](caso_aceptacion_p6.md). La prueba numérica verifica el modelo ideal. Quedan pendientes la distribución nativa móvil y de escritorio, la operación en infraestructura compartida y la facturación comercial.
