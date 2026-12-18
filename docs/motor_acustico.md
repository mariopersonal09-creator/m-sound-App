# Motor acústico en Python

`motor_acustico/` calcula todo lo acústico del servidor: retardos, fase, SPL, interferencias, arreglos, directividad, bandas, uniformidad y comparación A/B. También valida los escenarios `.msound.json`.

Solo usa Python y NumPy. No conoce FastAPI, PostgreSQL, Node ni la interfaz, y una prueba automática falla si alguien le añade esas dependencias. Se puede usar desde un script, un cuaderno u otra API.

```python
import json
import motor_acustico as motor

escenario = json.load(open("escenarios/ocho-cajas.msound.json", encoding="utf8"))
mapa = motor.calcular_mapa(escenario, "A")
print(min(mapa["niveles"]), max(mapa["niveles"]))  # dB relativos
```

## Qué contiene

| Archivo | Contenido | Fórmulas |
|---|---|---|
| `calculadoras.py` | Velocidad del sonido, longitud de onda, retardo, fase y SPL | [fórmulas](formulas.md) |
| `directividad.py` | Polares, línea continua y perfiles comerciales con fase | [etapa 3](formulas_etapa3.md), [etapa 4](formulas_etapa4.md) |
| `arreglo.py` | Geometría de un arreglo: ángulos, bisagras y centros acústicos | [etapa 4](formulas_etapa4.md) |
| `suma.py` | Suma coherente e incoherente, por frecuencia o por banda | [etapa 3](formulas_etapa3.md), [etapa 4](formulas_etapa4.md) |
| `uniformidad.py` | Estadísticas de nivel sobre el público | [etapa 4](formulas_etapa4.md) |
| `escenario.py` | Validación y lectura de `.msound.json` | [escenarios](escenarios.md) |
| `analisis.py` | Lo que pide la API: mapa, propuesta de B y comparación A/B | |
| `base.py` | Errores, redondeo y procedencia | |

Unidades: m, s, Hz, rad, m/s, °C y dB. Los ejes están en [convenciones](convenciones.md).

## Errores

- `ErrorDeEntrada`: un dato no sirve. `campo` dice cuál.
- `EscenarioInvalido`: el archivo no es válido. `errores` trae la lista completa.
- `LimiteDeTrabajo`: el cálculo es demasiado grande para una petición.

El motor no conoce los códigos HTTP. `backend/api.py` los traduce: 422 para los dos primeros y 413 para el último. Con 413 la interfaz calcula en el navegador.

## Uso por HTTP

La API (`npm run app:api`) valida, llama al motor y devuelve el resultado. Estas rutas no piden sesión.

| Ruta (`POST`) | Cuerpo | Devuelve |
|---|---|---|
| `/api/v1/mapas?variante=A` | Escenario completo | Niveles, fase y energía en cada punto del público |
| `/api/v1/retardos/alinear?receptorId=r1` | Escenario de retardos | Propuesta de variante B |
| `/api/calculos/escenario` | `{ escenario }` | Comparación A/B de retardos o arreglos |
| `/api/calculos/velocidad-sonido`, `longitud-onda`, `retardo`, `fase`, `spl` | Ver [LEEME del servidor Node](../backend/LEEME.md) | Resultado con su procedencia |

Los cuerpos son iguales en los dos servidores. Cambia el código de un dato inválido en `/api/calculos/*`: FastAPI responde 422 y Node 400.

Ejemplo con el servidor abierto: cobertura de ocho cajas.

```powershell
$r = Invoke-RestMethod 'http://127.0.0.1:5173/api/v1/mapas?variante=A' -Method Post -ContentType 'application/json' -InFile escenarios/ocho-cajas.msound.json
```

`$r.niveles` trae 1.599 valores en dB (41 posiciones en X por 39 en Y), ordenados por filas con X como índice rápido. Con los datos del ejemplo van de −41,75 a 1,36 dB relativos. `null` indica que el punto coincide con una caja y `"nulo"` que la cancelación es total.

## Por qué el cálculo existe también en TypeScript

La edición portátil y la web sin conexión deben calcular sin servidor, y la medición trabaja con el micrófono en el propio equipo. Por eso se conserva `compartido/core`.

Son dos implementaciones del mismo modelo, así que **todo cambio de fórmula o de validación se hace en las dos**. Las pruebas de paridad fallan si se separan. Si más adelante se abandona el uso sin conexión, se puede retirar la de TypeScript.

## Pruebas

```powershell
.venv\Scripts\python.exe -X utf8 -m unittest tests.motor.test_motor
```

- **Física:** resultados que se conocen de antemano, como la pérdida de 6 dB al doblar la distancia, la suma de dos cajas iguales y su cancelación.
- **Independencia:** el motor no importa nada de la API, la base de datos ni la interfaz.
- **Paridad:** necesita Node. El 14 de diciembre de 2026 se compararon 60 mapas, con una diferencia máxima de 2,9 × 10⁻¹² dB. También se alteraron 10.663 escenarios, un campo cada vez: los dos lectores rechazaron los mismos 9.273 con los mismos mensajes. Solo se tolera que cada lenguaje escriba distinto un `perfilId` que no es texto.

Estas pruebas demuestran que el programa aplica bien el modelo. **No demuestran que el modelo prediga lo que suena en una tarima.** Para eso falta el [ensayo con las DBR12](caso_aceptacion_p6.md).
