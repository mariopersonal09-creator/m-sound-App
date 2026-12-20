# Interfaz de M Sound

Los módulos de campo usan el registro TypeScript de `compartido/servicios/` en el propio navegador. Las cuentas requieren servidor. Escenario dispone de motores locales y puede delegar en Python. Consulta la [guía de integración](../docs/integracion.md).

- `index.html`, `inicio.css` e `inicio.ts`: el inicio, con cuatro entradas (montar, predecir, medir y
  calculadoras) y **Mi cuenta**. También guarda la aplicación para abrirla sin conexión.
- `tokens.css` y `sistema.css`: colores, medidas y componentes del inicio, la cuenta, los módulos y el Stage Plot. En cada
  cálculo los datos van en `.mando` (izquierda) y el resultado en `.obra` (derecha).
- `fuentes.css`: Syne (títulos) y DM Sans (texto y cifras), incrustadas para funcionar sin conexión. Licencia OFL.
  Los números van siempre en DM Sans: el cero de Syne se confunde con una «o».
- `estilos.css`: diseño anterior. Ya ninguna página lo usa.
- `calculadoras.html` y `main.ts`: lee los campos, los envía al motor local (servicio `calculadoras`) y muestra los
  resultados. **No contiene cálculos**: todos están en `compartido/core/` y tienen pruebas.
- `mapa_vista.ts`: dibuja en planta el mapa de una caja. Usa una escala de color
  secuencial de un solo tono, en escalones de 3 dB, y muestra un dato emergente al pasar
  el cursor.
- `interferencias.html`, `interferencias.css` e `interferencias.ts` (Etapa 3): página de
  interferencias entre dos cajas. Muestra la curva por frecuencia de un receptor, los
  niveles por tercio de octava y el mapa de dos cajas. Se abre desde `index.html`.
- `arreglo.html`, `arreglo.css` y `arreglo.ts` (Etapa 4): página del arreglo vertical
  genérico. Compara dos configuraciones (A y B) con la misma audiencia, banda y excitación,
  y muestra la tabla de uniformidad, el perfil del frente al fondo, el corte vertical y el
  mapa en planta. Se abre desde `index.html`.
- `escenario.html`, `escenario.css` y `escenario.ts` (Etapa 5A): abre un escenario
  `.msound.json`, muestra qué contiene, reproduce sus cifras A/B, propone B alineando en un
  receptor y lo guarda. `escenario_archivo.ts` abre y descarga archivos en el navegador, sin
  conexión. Se abre desde `index.html`.
- `asistente.html`, `asistente.css` y `asistente.ts` (Etapa 5B): asistente de retardos sin IA.
  Abre un escenario, entiende la pregunta o usa el menú, muestra la tabla, la explicación, los
  supuestos y la sensibilidad, y permite aceptar, guardar y verificar sin IA. Usa
  `escenario_archivo.ts` y `escenario.css`. Se abre desde `index.html`.
- `medicion.html`, `medicion.css` y `medicion.ts` (Etapa 6): graba tomas (o las simula), muestra
  el impulso con la primera llegada, arma la sesión y compara con un escenario. `medicion_audio.ts`
  graba con Web Audio y tiene el modo simulado; `captura_worklet.ts` copia las muestras en el hilo
  de audio. Se abre desde `index.html`.
- `stage-plot.html`, `stage-plot.css` y `stage-plot.ts`: editor de escenario enlazado desde inicio,
  en tres pasos (Armar, Conectar y Entregar).
  `stage-plot-modelo.ts` guarda el montaje y migra los archivos 2D de la versión 1.
  El editor filtra la biblioteca por categoría y actualiza el inventario por modelo debajo de la vista.
  `stage-plot-espacio.ts`, `stage-plot-equipo.ts`, `stage-plot-3d.ts` y `stage-plot-visor.ts`
  implementan la cámara, la geometría de los equipos, el dibujo y la interacción en 3D.
  `stage-plot-lienzo.ts` dibuja la planta técnica y el plano para impresión.
- `servidor.ts`: adaptador de los servicios compartidos.
- `camara3d.ts`: cámara del visor 3D (órbita, proyección y orden de pintado); es dibujo, no cálculo.
- `api.ts`: cliente de la API del backend (`backend/`). Solo lo usan las funciones de cuenta;
  el resto de la interfaz funciona igual sin servidor de datos.
- `cuenta.html`, `cuenta.css` y `cuenta.ts`: **Mi cuenta**. Crear cuenta, iniciar y cerrar sesión,
  ver, descargar y borrar los planos y escenarios guardados, subir escenarios y calcular sus
  cifras A/B en el servidor.
- `stage-plot-nube.ts`: botones **Guardar en mi cuenta** y **Abrir de mi cuenta** del Stage Plot.
  `stage-plot.html?nube=<id>` abre directamente un plano de la cuenta.
- `dist/`: JavaScript compilado. Se genera con `npm run build` y no se guarda en Git.

Para abrirla, ejecuta `npm run app` desde la raíz del proyecto y visita <http://127.0.0.1:5173>.
El backend (`backend/`) sirve estas páginas, porque los navegadores bloquean los módulos
JavaScript cuando la página se abre con doble clic.
