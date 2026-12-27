# Escenarios (`.msound.json`), versión 1

Un escenario guarda una escena completa en un solo archivo JSON para volver a abrirla sin
conexión y reproducir sus cifras con el motor, sin IA. Lo usará también el asistente (Etapa 5B).

- **Código:** [`compartido/core/escenario.ts`](../compartido/core/escenario.ts) (contrato, lectura, validación y
  escritura), [`compartido/core/escenario_migracion.ts`](../compartido/core/escenario_migracion.ts) (versiones) y
  [`compartido/core/escenario_motor.ts`](../compartido/core/escenario_motor.ts) (del archivo al motor).
- **Página:** `frontend/escenario.html` (abrir, revisar, reproducir A/B, proponer B y guardar).
- **Ejemplos** en [`escenarios/`](../escenarios/): el caso de 10 m frente a 13,43 m, dos cajas (P2)
  y la columna recta frente a la J (P3). Todos con geometría **inventada**.
- **Origen:** [propuesta_escenario.md](propuesta_escenario.md) y su [anexo](propuesta_escenario_anexo.md),
  aprobados por Mario con estos cambios: dos campos para el asistente, polares sintéticas guardadas
  por sus parámetros y el perfil comercial incluido en su propio formato.

## Campos

| Campo | Contenido |
|---|---|
| `formato`, `version` | `"msound-escenario"` y `1`. Se comprueban antes que todo lo demás |
| `id`, `nombre`, `descripcion` | ID estable, título y descripción opcional |
| `modeloCalculo` | `"campo_directo_v1"`. Cambia si cambia una regla del cálculo, no el archivo |
| `ambiente` | `medio: "aire_homogeneo"`, `propagacion: "campo_directo"`, `velocidadSonido` (m/s), `origenVelocidad` (`"fijada"` o `"estimada_por_temperatura"`) y `temperaturaC`, obligatoria si c se estima. Si c no coincide con 331,3 + 0,606·T (±0,05 m/s), el archivo se rechaza |
| `receptores` | `id`, `nombre` y `posicion` {x, y, z} en m |
| `audiencia` | Zonas con `id`, `nombre` y `malla` {xMin, xMax, yMin, yMax, paso, alturaOido} en m |
| `analisis` | `tipo` (`"retardo"`, `"interferencia"` o `"arreglo"`), `receptorAlineacionId`, `receptorPrincipalId`, `zonaAudienciaId`, `rangoNivel` {minimo, maximo} en dB, `espectro`, `modoSuma`, `corte`, `perfil` y `consulta` |
| `analisis.espectro` | `{ tipo: "frecuencia", frecuencia }` o `{ tipo: "banda", banda: { centro, inferior, superior }, excitacion: "rosa" \| "blanca" }`, con los límites exactos en Hz |
| `analisis.consulta` | **Nuevo, para el asistente:** `accion` (`"alinear_en"` o `"evaluar_ab"`), `receptorId`, `origen` (`"menu"` o `"texto"`) y `texto` opcional. **Etapa 7:** `llegadasMedidas` (s, por ID de caja), si el ajuste salió de lo medido |
| `variantes` | `A` obligatoria y `B` opcional, cada una con `nombre` y su lista completa de `fuentes`. El mismo `id` en A y B es la misma fuente |
| `recursos` | `polares` y `perfiles` referenciados por ID |
| `procedencia` | `origen`, `escala`, `supuestos` y, **nuevo**, `referenciaTemporalComun` (sí o no) |

### Fuentes

| Tipo | Campos |
|---|---|
| `"puntual"` | `id`, `nombre`, `posicion`, `retardo` (s, ≥ 0). Para interferencias, además `acustica`: `orientacion` {azimut, elevacion} en rad, `polarId`, `nivelEje` (dB), `distanciaReferencia` (m), `escala`, `fasePropia` (rad) y `polaridadInvertida`. **Etapa 7, opcionales:** `latenciaPropia` (s, ≥ 0: lo que tarda la caja sola; el motor la suma a la llegada y **no** es un retardo que se pone), `origenLatencia` (`"medicion"` o `"declarada"`) e `incertidumbreLatencia` (s) |
| `"arreglo"` | `id`, `nombre`, `configuracion` {colgado, azimut, inclinacionSuperior, angulos, altura, retrocesoCentro, angulosPermitidos} en m y rad, y `elementos`: `directividad` (`polar_fija` o `linea_continua` con `polarId`, o `perfil`), `nivelEje`, `distanciaReferencia`, `escala` y, opcionales, `ganancias` (dB), `retardos` (s) y `polaridades`, uno por elemento. Con `perfilId`, la altura, el retroceso y los ángulos permitidos salen del perfil (no se repiten) y los retardos se **suman** a la latencia del perfil |

### Recursos

- **Polares sintéticas** por sus parámetros, para reconstruirlas exactas:
  `{ tipo: "omnidireccional", frecuencia }` o `{ tipo: "gaussiana", frecuencia, aperturaH, aperturaV }` (rad).
- **Polares medidas o de fabricante** en tabla: `{ tipo: "tabla", nombre, frecuencia, horizontal, vertical, origen, supuestos }`.
- **Perfiles comerciales** en su propio formato `msound-perfil-arreglo` (con **grados**; es la
  única excepción a las unidades del núcleo). Se pasan a radianes al convertirlos en directividad.
  Deben estar completos: un «FALTA» impide usar el escenario.

## Unidades y ejes

m, s, Hz, rad, m/s, °C y dB, con los ejes de [convenciones.md](convenciones.md): +x a la derecha
mirando al público, +y hacia el público, +z hacia arriba. Azimut 0 apunta a +y y la elevación
positiva, hacia arriba. Un retardo positivo es una llegada posterior. En el archivo los números
llevan punto decimal; la página los muestra con coma, en ms y en grados.

## Cómo se lee un archivo

1. Se comprueban `formato` y `version`. Si la versión es **posterior**, se rechaza con el mensaje
   «este escenario es de la versión N; esta app lee hasta la 1. No se cambió nada».
2. Si es **anterior**, se aplica la cadena de migraciones paso a paso. En la versión 1 no hay pasos.
3. Se valida todo y cada error se informa con la ruta del campo, por ejemplo
   `variantes.B.fuentes[0].retardo: no puede ser negativo.` También se comprueba lo que necesita
   cada análisis: un receptor para retardos, datos acústicos para interferencias, y una zona, un
   espectro, un tipo de suma y un rango para arreglos.
4. Los campos desconocidos se ignoran: añadir un campo **opcional** no obliga a subir la versión.

## Cuándo sube la versión

| Cambio | ¿Sube `version`? |
|---|---|
| Se renombra, mueve o elimina un campo, o cambia su unidad o su significado | Sí |
| Un campo opcional pasa a ser obligatorio | Sí |
| Se añade un campo opcional que los lectores anteriores pueden ignorar | No |
| Cambia una regla del cálculo, pero no el archivo | No: cambia `modeloCalculo` |

Cada versión publicada deja un ejemplo **congelado** en `tests/fixtures/escenarios/` que nunca se
edita, para demostrar que los archivos viejos se siguen abriendo.

## Guardar y abrir sin conexión

- **Guardar** descarga el archivo con el navegador; queda en la carpeta de descargas. El servidor
  local no escribe en el disco.
- **Abrir** lee el archivo dentro de la propia página. Nada sale del equipo.
- Si el archivo tiene errores, se muestran todos y **se conserva** el escenario que estaba abierto.
- Si hay cambios sin guardar, la página pregunta antes de abrir otro archivo o de cerrar.

## Latencia propia (Etapa 7)

`latenciaPropia` y `llegadasMedidas` son campos **opcionales**: no cambian la versión y un
escenario sin ellos da exactamente las mismas cifras que antes. En el motor de retardos, la
llegada de una caja es r/c + `retardo` + `latenciaPropia`. Cuando el asistente propone un
retardo, el valor guardado en B es solo lo que hay que poner en el DSP: la latencia propia nunca
se mezcla con él. Se mide y se lleva al escenario desde la página de medición; ver
[caso_aceptacion_p7.md](caso_aceptacion_p7.md).

## Límites

- La versión 1 cubre los cálculos del motor actual: retardos, interferencias y arreglos en campo
  directo. No incluye WAV ni mediciones completas, que pertenecen al flujo de medición.
- Las páginas de calculadoras, interferencias y arreglo **todavía no** tienen botones de guardar
  y abrir: ponerlos cambia archivos existentes y queda pendiente de tu aprobación.
