# M Sound · núcleo y herramientas

Software gratuito de simulación acústica en 3D M Sound. Es una app web local para Windows,
sin conexión, construida por etapas que se pueden comprobar con pruebas.

## Comandos (PowerShell, dentro de esta carpeta)

| Comando | Qué hace |
|---|---|
| `npm test` | Ejecuta todas las pruebas |
| `npx tsc --noEmit` | Comprueba los tipos de TypeScript |
| `npm run app` | Compila la interfaz y la abre en <http://127.0.0.1:5173> (Ctrl+C para detener) |
| `npm run extraer` · `npm run golden` | Regeneran la copia del prototipo y los archivos patrón (ver `tests/golden/LEEME.md`) |

Si PowerShell bloquea `npm`, usa `npm.cmd` en su lugar.

## Estructura

| Carpeta | Contenido |
|---|---|
| `core/` | Cálculos deterministas: WAV, FFT, espectro, barrido, longitud de onda, retardo, fase, SPL, cobertura, polar, mapa, números complejos, interferencia, bandas, mapa de varias cajas, comparación, arreglo vertical, corte, uniformidad, perfil comercial, escenario versionado, asistente de retardos, WAV multicanal, captura con lazo y sesión de medición |
| `perfiles/` | Plantilla del perfil comercial de un arreglo (vacía: faltan los datos del fabricante) |
| `escenarios/` | Escenarios de ejemplo (`.msound.json`) con geometría inventada |
| `app/` | Calculadoras, simulaciones y diseñador de planos de escenario |
| `tests/unit/`, `tests/aceptacion/` | Pruebas (Vitest) |
| `tests/golden/` | WAV y CSV patrón del prototipo |
| `docs/` | Convenciones, fórmulas y caso de aceptación |
| `tools/` | Extracción del prototipo, generación de patrones, servidor local y `reproducir_ab.mjs` (cifras A/B desde la terminal) |

## Etapas

- **Etapa 0:** base, archivos patrón y núcleo portado del prototipo con comportamiento idéntico.
- **Etapa 1:** cuatro calculadoras (longitud de onda, retardo, fase y SPL), el caso de
  10 m frente a 13,43 m y una interfaz local.
- **Etapa 2 (P1):** recuperación del impulso con referencia temporal común, cobertura
  geométrica, polar sintética y mapa en planta de una caja. Ver `docs/caso_aceptacion_p1.md`.
- **Etapa 3 (P2):** suma coherente e incoherente de varias cajas, curva por frecuencia,
  bandas de tercio de octava, mapa de dos cajas y comparación de la predicción con una
  medición. Página `app/interferencias.html`. Ver `docs/caso_aceptacion_p2.md` y, para el
  ensayo real pendiente, `docs/ensayo_dbr12_p2.md`.
- **Etapa 4 (P3):** arreglo vertical genérico con elementos sintéticos: geometría con
  ángulos acumulados, directividad que cambia con la frecuencia, corte vertical, perfil del
  frente al fondo, uniformidad P90 − P10 ponderada por área y comparación A/B. Formato de
  perfil comercial con plantilla vacía en `perfiles/`. Página `app/arreglo.html`. Ver
  `docs/caso_aceptacion_p3.md` y, para los datos que faltan, `docs/perfil_comercial_faltantes.md`.
- **Etapa 5A:** escenario versionado `.msound.json` (versión 1) para guardar una escena y
  reproducir sin IA sus cifras A/B de retardos, interferencias y arreglos. Página
  `app/escenario.html` y ejemplos en `escenarios/`. Ver `docs/escenarios.md` y
  `docs/caso_aceptacion_escenario.md`.
- **Etapa 5B (P4):** asistente de retardos sin IA en la versión base. Entiende preguntas como
  «¿qué pasa al frente y al fondo si alineo las cajas en el centro?» con reglas fijas, calcula con
  el motor, explica supuestos, sensibilidad y mediciones sugeridas, y verifica sin IA que las
  cifras se reproducen. Página `app/asistente.html` y `node tools/reproducir_ab.mjs <archivo>`.
  Ver `docs/asistente.md` y `docs/caso_aceptacion_p4.md`.
- **Etapa 6:** grabar tomas en la app. Barrido y micrófono con un segundo canal de lazo que
  cancela la latencia de la interfaz y del navegador; WAV de dos canales, sesión
  `.msound-medicion.json` y comparación de llegadas con un escenario. Página `app/medicion.html`,
  con modo simulado. Ver `docs/medicion.md` y `docs/caso_aceptacion_p6.md` (falta la prueba
  piloto con equipo real).

## Stage Plot Designer

Abre **Stage Plot Designer** desde la página principal. Define el ancho, el fondo y la altura
de la tarima en metros y añade equipos de audio, backline o estructuras desde la biblioteca.
**Perspectiva 3D**, **Frente** y **Planta 2D** muestran el mismo montaje. Arrastra un espacio
libre para orbitar en perspectiva. Arrastra los equipos para moverlos, o edita sus coordenadas,
giro y dimensiones desde el inspector. **Cargar ejemplo** abre el montaje de banda de demostración.
La biblioteca se puede filtrar por categoría o por nombre. Incluye baterías electrónicas,
instrumentos vallenatos, micrófonos y luminarias. En la vista 3D, **Haces** permite revisar
de manera esquemática la dirección de las luces que están en el montaje. El inventario bajo
el escenario agrupa los modelos añadidos y cuenta sus unidades. Puedes asociar varias señales
y números de canal a cada elemento para armar la lista de canales.

El panel **Asistente** trabaja sin IA y tiene dos modos. **Escribir o pegar** agrega equipos
a partir de un pedido en texto. **Revisar el plano** aplica controles con reglas fijas y
lista los avisos por gravedad: canales repetidos o sin señal, micrófonos sin canal, músicos
sin monitor, monitores que no apuntan a su músico, equipos encimados o fuera de la tarima,
PA asimétrico, voces delante del PA, cables largos y circuitos cargados. Cada aviso tiene
**Ir al equipo**, y algunos tienen una corrección que no puede empeorar nada (se deshace
con **Deshacer**). La lista se actualiza sola con cada cambio. Los límites están en
`app/stage-plot-revision.ts` y son provisionales hasta que se verifiquen con fuentes.

El navegador conserva el borrador local. **Guardar plano** descarga un archivo editable
`.msound-stage.json` que puedes recuperar con **Abrir plano**. La app abre los planos de la
versión 1 y completa sus medidas 3D al importarlos. **Exportar PNG** descarga la vista activa.
**Imprimir / PDF** prepara la planta 2D, el inventario, la lista de canales y las notas para el rider técnico.

Dependencias: solo de desarrollo (TypeScript y Vitest). La app no usa ninguna dependencia
en ejecución.
