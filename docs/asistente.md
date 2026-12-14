# Asistente de retardos (Etapa 5B, P4)

Responde preguntas como «¿qué pasa al frente y al fondo si alineo las cajas en el centro?» sobre un
escenario de retardos (`.msound.json`). **La versión base no usa IA** (decisión D1, opción a): las
cifras salen del motor y las reglas que entienden la pregunta son fijas. Por eso las cifras se
reproducen sin IA, que es el criterio de cierre de P4 en el briefing.

Plan adoptado: [plan_etapa5_asistente.md](plan_etapa5_asistente.md). Formato del escenario: [escenarios.md](escenarios.md).

## Las cuatro piezas

| Pieza | Archivo | Qué hace |
|---|---|---|
| Intérprete | `backend/core/asistente_interprete.ts` | Convierte la pregunta en una **orden**: `{ accion, receptorId, destacar, origen, texto }` |
| Ejecutor | `backend/core/asistente_ejecutor.ts` | Valida la orden y llama al motor (`alinearEscenario` y `reproducirRetardoAB`). Arma la tabla por receptor y el retardo de cada caja |
| Analizador | `backend/core/asistente_analisis.ts` | Supuestos, sensibilidad, mediciones sugeridas y nulo ideal |
| Redactor | `backend/core/asistente_redactor.ts` | Texto con plantillas fijas: la misma entrada da siempre el mismo texto |

Además: `backend/core/asistente_verificacion.ts` (verificar sin IA), `frontend/asistente.html` (página) y
`scripts/reproducir_ab.mjs` (terminal). La orden del menú y la del texto dan **la misma tabla**;
hay una prueba que lo comprueba carácter por carácter.

## Reglas del intérprete

1. Se normaliza el texto: minúsculas, sin tildes, solo letras y números.
2. Se buscan los receptores del escenario por su nombre o su ID, como **palabras completas**
   («centrado» no es «centro»).
3. **Alinear:** si aparece una palabra que empieza por «aline», «iguala» o «sincroniz». El
   receptor **objetivo** es el que se nombra **después** de esa palabra; los otros nombrados se
   destacan en la tabla.
4. **Comparar A y B:** «compar», «evalu» o «reproduc» junto con «a y b», «ab» o «variante(s)».
5. **No adivina.** Si no hay acción, si no hay objetivo o si hay más de uno, pide escoger en el
   menú y dice por qué. Un punto que no es un receptor tampoco se adivina (decisión D4).

## Qué calcula

- **Tabla por receptor:**
  - llegadas antes (A) y después (B);
  - separación y su cambio;
  - quién llega primero, con empate por debajo de 10⁻¹² s (decisión D5);
  - una marca cuando la separación pasa de **0,5 ms**, el umbral de investigación del briefing.
- **Retardo de cada caja:** inicial, añadido y total. «Recibe retardo» si el añadido pasa de
  10⁻¹² s; esa tolerancia se aplica en el asistente, sin tocar `retardo.ts`. Si todas las cajas
  comparten un retardo, se informa que se podría quitar sin cambiar las separaciones. No se quita solo.
- **Alinear siempre parte de A.** Repetir la orden sobre un escenario que ya tiene B no suma el
  ajuste dos veces.
- **Sensibilidad** (decisión D7, cotas editables): se repite la orden con la entrada perturbada y
  se informa el **peor caso**.
  - c ±1,2 m/s, unos ±2 °C. Ejemplo de frente, centro y fondo: ±0,102 ms en el retardo añadido.
  - Cada posición ±0,05 m en x, y o z, un punto a la vez.
  - Latencia propia, fase y polaridad: **no se pueden acotar** sin medirlas, y se dice así.
- **Mediciones sugeridas:** una tabla fija relaciona cada duda con su medición y su referencia en
  el proyecto. Van primero las que no se pueden acotar.
- **Nulo ideal** entre dos llegadas de igual amplitud: f = 1/(2·Δt) (sección 9 de
  [formulas.md](formulas.md)). Se marca «pendiente de medición» si no hay referencia temporal
  común. **No se clasifica como eco** (decisión D6): falta una fuente para ese umbral. Por eso,
  con 29 ms de separación, la tabla da un «nulo ideal» de 17 Hz aunque ahí probablemente se
  oiga un eco.

## Latencias y llegadas medidas (Etapa 7)

- **Si el escenario tiene la latencia propia de las cajas**, el motor la suma a cada llegada. Si
  todas son medidas y tienen su incertidumbre, la sensibilidad mueve cada latencia ± su
  desviación (una caja a la vez) y ya no dice «no se puede acotar».
- **Si se abre una sesión de medición** y el receptor objetivo tiene una toma con lazo de cada caja
  sola, el ajuste sale de lo **medido**: ajuste = máx(t) − t. La explicación dice cuánto
  difiere del ajuste geométrico. Si faltan tomas, se usa la geometría y se dice por qué.
- **Reproducibilidad:** las llegadas medidas usadas quedan guardadas en
  `analisis.consulta.llegadasMedidas`, así que `verificarPropuesta` rehace la propuesta sin la
  sesión y sin IA.

## Verificar sin IA

`verificarPropuesta(escenario)` toma la orden guardada en `analisis.consulta`, la vuelve a
ejecutar desde A y compara con la B guardada, caja por caja (retardo con tolerancia de 10⁻¹² s y
posición exacta) y receptor por receptor. Responde «Coincide» o enumera las diferencias.

Desde la terminal, sin navegador:

```powershell
node scripts/reproducir_ab.mjs escenarios/10m-frente-a-13-43m.msound.json
```

Sale con 0 si coincide, con 1 si el archivo no se puede usar y con 2 si la B guardada no coincide
con el motor.

## Límites

- **Solo escenarios de retardos con cajas puntuales** (decisión D3). Los arreglos y las
  interferencias quedan para después.
- **Campo directo y geometrías inventadas.** Nada se ha comparado todavía con las DBR12 reales.
- **El intérprete entiende un conjunto cerrado de frases.** Un intérprete con un modelo de
  lenguaje sería opcional y queda fuera de esta versión. Si se añade, solo podría producir la
  orden, y la tabla seguiría saliendo del motor.
