# Caso de aceptación de la Etapa 6: grabar tomas

## 1. Lo que ya está comprobado (sin equipo)

```powershell
npx vitest run tests/unit/wav_multicanal.test.ts tests/unit/captura.test.ts tests/unit/medicion.test.ts tests/unit/medicion_simulada.test.ts
```

| Caso | Resultado |
|---|---|
| WAV de dos canales, flotante | Escribir y leer da las mismas muestras; un WAV mono lo lee el lector del prototipo |
| Captura simulada a 3,43 m, con latencias de interfaz de 50, 211 y 1000 muestras | Llegada de 10 ms en los tres casos: el lazo cancela la latencia |
| Reflexión más fuerte que el directo | Primera llegada correcta con ±2 muestras |
| Lazo sin señal, micrófono saturado, canales invertidos | Mensaje con el nombre del canal, o aviso |
| Dos cajas con la misma latencia propia | Δt medido = Δt predicho (10 ms) y error 0 |
| La caja B con 0,8 ms más de latencia | Error de +0,8 ms, marcado porque pasa de 0,5 ms |
| De la captura simulada a la comparación | La latencia aparente es 0 cuando no hay latencia propia |

En el navegador, en **modo simulado**, con el caso de 10 m frente a 13,43 m:
- **Toma de la caja A en R1:** 31,146 ms. **Toma de la caja B en R1:** 41,146 ms. La latencia de
  la cadena cambió de una toma a otra (6,250 y 6,604 ms) y se canceló.
- **Comparación:** B − A medido 10,000 ms, predicho 10,000 ms, error 0,000 ms; latencia aparente
  de 1,991 ms, que es la latencia propia simulada de 2 ms redondeada a muestras.
- **Sin desplazamiento horizontal** en un ancho de móvil (375 px).

## 2. Prueba piloto con tu equipo (pendiente)

Necesitas: la interfaz con dos entradas, el micrófono, el cable de lazo (una copia de la señal
que va a la caja, metida en la segunda entrada) y Edge o Chrome.

1. **Volumen bajo.** Baja el volumen del sistema. En la página: modo **Real**, **Permitir el
   micrófono y listar entradas**, elige la interfaz y los canales (micrófono 1, lazo 2).
2. **Medidor.** Pulsa **Medidor de nivel**. La página debe decir «El navegador entregó 2
   canal(es)». Si dice 1, prueba otro navegador o revisa la configuración de la interfaz:
   sin dos canales no hay referencia.
3. **Lazo contra lazo.** Conecta el lazo también a la entrada del micrófono (o usa un divisor) y
   graba una toma. La llegada debe dar **unos 0 ms**: comprueba que el método funciona en tu equipo.
4. **Repetibilidad.** Micrófono a 1 m de una caja, en el eje. Graba **3 tomas iguales**: las
   llegadas no deberían diferir más de unas centésimas de ms. Si difieren, no sigas: hay que
   revisar la cadena.
5. **Revisa el umbral.** Mira el impulso: la línea de «primera llegada» debe caer al inicio del
   sonido directo. Si no, ajusta el umbral y anótalo para fijarlo.
6. **Ensayo real.** Sigue `docs/ensayo_dbr12/hoja_de_campo.md`: cada caja sola en cada punto,
   guardando la sesión y los WAV. Después, **Comparar con el escenario**.

Lo que salga de la piloto decide el umbral de llegada y la tolerancia real de comparación, que
**todavía no existen**.

## Límites

- Nada de esto se ha probado con equipo real.
- Sin calibración SPL.
- El nivel del barrido y la seguridad auditiva dependen de que bajes el volumen antes de empezar.
