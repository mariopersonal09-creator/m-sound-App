# Archivos patrón (golden)

Estos dos archivos fijan el comportamiento del prototipo
`Documentos del proyecto/MSound_para_Claude/MSound_Analizador_de_Impulso.html`. El núcleo en TypeScript debe
reproducirlos. **No los edites a mano.**

| Archivo | Contenido | SHA-256 |
|---|---|---|
| `impulso_sintetico_48k.wav` | WAV mono, float32 (formato 3), 48 kHz, 4800 muestras (100 ms), 19 244 bytes | `010fc60ca53cc0eb8b8397d6dae8eff3ba46c8daeb8860ce09872e52e419b76f` |
| `impulso_sintetico_48k_respuesta.csv` | Espectro complejo que exportaría el analizador para ese WAV, 4097 filas | `e7db0ab28353357632421c794533045ef49115552f66b994657d03a192866ef6` |

SHA-256 del HTML usado: `eaa54057c857fdff92c66df02932ba40246a949d03b34132b8d4af92371ae2bf`.

## Cómo se generaron

1. `node scripts/extraer_prototipo.mjs` lee el HTML sin modificarlo y copia literalmente
   `readWav`, `fft`, `spectrum`, `magnitudeAt`, `phaseAt` y `makeWave` a
   `scripts/prototipo_extraido.mjs`.
2. `node scripts/generar_golden.mjs`:
   - **WAV:** crea el mismo ejemplo que el botón «Probar señal sintética» (HTML, líneas
     356-364): 4800 muestras a cero, salvo la 144 = 0,64, la 168 = 0,32 y la 840 = −0,14.
     Lo escribe con `makeWave`.
   - **CSV:** vuelve a leer ese WAV con `readWav` y aplica los mismos pasos que el HTML
     al cargar un archivo y pulsar «Exportar CSV»:
     - referencia t = 0 en la muestra 0;
     - ventana por defecto, es decir completa: de 0,00000 ms a 100,00000 ms, o sea, de la
       muestra 0 a la 4800 (exclusiva);
     - `spectrum` con FFT de 8192 puntos (relleno con ceros), paso de 5,859375 Hz y
       bins de 0 a 4096 (de 0 Hz a 24 kHz). No hay banda limitada porque el nombre no
       coincide con `MSound_..._pico_t0-N.wav`;
     - ángulos y distancia vacíos.

   La cabecera es exactamente:
   `frequency_hz,real,imag,magnitude_db_uncalibrated,phase_deg,sample_rate_hz,time_zero_sample,window_start_sample,window_end_exclusive,horizontal_deg,vertical_deg,distance_m,source`

## Detalles que conviene saber

- **La columna `source` vale `wav`, no `synthetic`.** Es lo que exporta el HTML cuando el
  impulso se carga como archivo. Si se usa el botón de demo, sale `synthetic`.
- **Las amplitudes pasan por float32.** Al guardar en WAV de 32 bits flotante, 0,64 queda
  como 0,63999998569…. Por eso la fila de 0 Hz vale 0,8199999779… y no 0,82. Con el
  botón de demo, que no pasa por el WAV, el resultado difiere en torno a 1e-8.
- **El exportador no es una función con nombre** en el HTML: está dentro del botón
  «Exportar CSV» (líneas 372-385). `generar_golden.mjs` lo transcribe y, antes de generar,
  comprueba que el HTML sigue conteniendo esas líneas exactas. Si no, se detiene.
- Los números se escriben con la conversión estándar de JavaScript (`join(",")`), igual
  que en el navegador.
- Comprobaciones rápidas: a 0 Hz y a 24 kHz la parte real vale 0,64 + 0,32 − 0,14 ≈ 0,82,
  porque las tres muestras son pares, y la imaginaria vale 0.

## Cómo regenerarlos (PowerShell, desde `msound-app`)

```powershell
node scripts/extraer_prototipo.mjs
node scripts/generar_golden.mjs
Get-FileHash tests/golden/* -Algorithm SHA256
```

Si los hashes no coinciden con la tabla, algo cambió (el HTML o la versión de Node).
Revísalo antes de aceptar los archivos nuevos.
