# Guía para revisar la integración de M Sound

La rama `integracion-arquitectura-msound` une `e61cd2f` (Python y edición portátil) con `476a88e` (organización de la interfaz, servicios y cuentas). Conserva ambos historiales. La revisión se hace aquí antes de integrar en main.

## Cómo probarla

Con Node 24 o posterior, ejecuta `npm ci` y `npm run build:offline`. Entra a `portatil/index.html` con la carpeta completa. Para revisar la web con un servidor Node y almacén JSON usa `npm start` después de compilar. Para revisar el modo integrado con FastAPI, PostgreSQL, respaldos y cuentas sigue la [instalación para Windows](arquitectura.md) y ejecuta `npm run app:api`. Los servidores son alternativos y usan el mismo puerto predeterminado.

| Módulo | Qué revisar |
|---|---|
| `compartido/core` | Núcleo TypeScript para el navegador, la edición portátil y el servidor Node. Las pruebas de física y los archivos patrón siguen en tests. |
| `motor_acustico` | Motor Python independiente, con la validación de escenarios. Lo usa FastAPI. Ver [motor acústico](motor_acustico.md). |
| `compartido/servicios` | Registro de operaciones, tipos y servicios de calculadoras, interferencias, arreglos, escenarios, asistente y visor. |
| `frontend/servidor.ts` | Ejecuta el registro localmente y conserva las promesas, los errores de entrada y el control de resultados desactualizados. |
| `frontend/escenario*.ts` | En localhost se intenta Python para mapas y retardos. La edición portátil y el modo sin servidor calculan con TypeScript. Los errores de validación se muestran. |
| `backend/api.py` y `backend/web.py` | FastAPI mantiene las claves de equipo y añade cuentas por sesión, planos y escenarios en PostgreSQL. Calcula y valida con `motor_acustico`, sin Node en ejecución. |
| `backend/app.ts` | Conserva la alternativa Node y sus rutas HTTP. Sus cuentas y archivos JSON son independientes de PostgreSQL. |
| `scripts/portatil.mjs` | Empaqueta las páginas sin módulos externos y genera el inventario de caché para la edición web. |

## Prueba de aceptación en dos pasadas

1. Con FastAPI y PostgreSQL, crea un usuario de prueba en Mi cuenta. Abre el ejemplo de retardos, despliega Sincronizar proyectos, deja la clave vacía para usar tu sesión y guarda el escenario. Comprueba su revisión en Mis proyectos. Una clave explícita selecciona el espacio asociado a esa clave.
2. En Stage Plot guarda un ejemplo en la cuenta y comprueba que aparece junto al escenario en Mi cuenta. Descarga una copia local antes de cambiar de equipo. Para revisar conflictos, abre el mismo plano desde la cuenta en dos pestañas. Guarda en la primera y confirma que la segunda rechaza la revisión anterior.
3. Desde la portada espera «Lista para abrir sin conexión». Cierra las pestañas, detén el servidor y vuelve a abrir la misma dirección en el mismo perfil. También puedes usar directamente la carpeta portátil sin instalación web previa.
4. En Escenario, **Proponer B** debe indicar +10,000 ms en Caja A para R1. Calcula los mapas de ocho cajas y columna recta. Deben conservar los rangos y los 1.599 y 2.255 puntos respectivamente al cambiar de motor.
5. Prueba el asistente con `10m-frente-a-13-43m.msound.json`, el visor con `p3-recta-frente-a-j.msound.json` y Medición en modo simulado con lazo. Los WAV permanecen en el equipo.

## Límites que conviene revisar juntos

- La sincronización es manual. Al volver la conexión, regresa a la pestaña de Escenario para detectar el servicio y pulsa Guardar. Ante un conflicto descarga tu trabajo y compara las dos versiones. Un archivo exportado no conserva la revisión del servidor.
- La caché contiene el programa. Los documentos privados se deben llevar exportados. La copia de PostgreSQL incluye cuentas y planos, excluye sesiones activas y admite restaurar respaldos anteriores. Ver [operación](operacion.md).
- Para pasar documentos entre Node y FastAPI hay que exportarlos e importarlos. La integración no convierte automáticamente usuarios antiguos. El control de revisiones y las copias automáticas corresponden a PostgreSQL.
- El registro de cuentas FastAPI se habilita por defecto en localhost. En un dominio configura explícitamente la política de altas, HTTPS, permisos y almacenamiento antes de publicar. El alojamiento público y la validación con altavoces físicos siguen pendientes.

## Pruebas automatizadas

Ejecuta `npm run typecheck`, `npm test -- --maxWorkers=2 --testTimeout=20000` y `npm run test:api`. Para FastAPI usa `python -m unittest -v backend.test_api` en el entorno virtual con `MSOUND_TEST_DATABASE_URL` apuntando a PostgreSQL desechable. Para el motor y su paridad con TypeScript usa `python -X utf8 -m unittest tests.motor.test_motor`. La suite de recuperación crea un esquema temporal. No uses una base real para estas pruebas.
