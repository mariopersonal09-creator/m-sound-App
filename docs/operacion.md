# Operación de M Sound

## Respaldos

Con la instalación local de Windows, FastAPI crea una copia al arrancar y después de cada escritura de proyecto confirmada. La pantalla de sincronización indica si el respaldo se verificó. Una falla de copia conserva la revisión guardada. Si aparece la advertencia, exporta el escenario y revisa espacio, permisos y registros antes de continuar.

El directorio predeterminado es `%LOCALAPPDATA%\MSound\privado\respaldos`. Se conservan las 30 últimas copias automáticas. Las manuales se conservan aparte de esa rotación. La versión 3 incluye usuarios, credenciales derivadas, correos de recuperación, vínculos de equipo, planos y escenarios con su última revisión. Admite restaurar la versión 1 (usuarios, equipos y escenarios) y la 2 (sin correos). No se copian sesiones activas, claves en texto claro, WAV ni borradores del navegador. El ZIP de respaldo es privado y carece de cifrado propio. Conserva otra copia en almacenamiento cifrado fuera del equipo y resguarda la clave de acceso por separado. Una copia en el mismo disco no cubre su pérdida.

Para comprobar la última copia desde PowerShell en el repositorio

```powershell
$carpeta = Join-Path $env:LOCALAPPDATA 'MSound/privado/respaldos'
$copia = Get-ChildItem -LiteralPath $carpeta -Filter 'auto-*.zip' | Sort-Object Name -Descending | Select-Object -First 1
.venv\Scripts\python.exe -m backend.respaldo verificar $copia.FullName
```

Para recuperar datos, configura en privado `MSOUND_RESTORE_URL` con una base PostgreSQL nueva y vacía. Ejecuta `.venv\Scripts\python.exe -m backend.respaldo restaurar $copia.FullName`. La operación verifica formato e integridad y carga las tablas de la copia en una transacción. Rechaza un destino con registros. Prueba la base recuperada en otra instancia usando `MSOUND_DATABASE_URL`, abre un proyecto con su clave original y confirma revisión y permisos antes de cambiar la configuración habitual. Verificar el ZIP solo comprueba su estructura y CRC. La restauración comprueba también las restricciones de PostgreSQL.

## Cuentas: intentos y recuperación de contraseña

- **Intentos.** Tras 7 contraseñas equivocadas seguidas, ese usuario queda bloqueado 15 minutos. Las sesiones ya abiertas siguen. Cambiar la contraseña con el enlace del correo quita el bloqueo. Cada dirección de red puede hacer además 30 peticiones de acceso por minuto.
- **Recuperación.** Al crear la cuenta se pide un correo. Las cuentas anteriores lo añaden en Mi cuenta. El enlace vence en 30 minutos, sirve una vez y al usarlo se cierran todas las sesiones. Se envían como máximo tres por hora y cuenta.
- **El correo no se verifica al registrarlo.** Quien lo escriba mal enviaría su enlace a otra persona. Mi cuenta muestra el correo guardado para revisarlo.

El envío necesita un buzón con SMTP. Sin él, el botón «Olvidé mi contraseña» no aparece. En la instalación local crea `%LOCALAPPDATA%\MSound\privado\correo.json`:

```json
{
  "servidor": "smtp.ejemplo.com",
  "puerto": 587,
  "usuario": "buzon@ejemplo.com",
  "clave": "clave de aplicación del buzón",
  "remitente": "M-Sound <buzon@ejemplo.com>"
}
```

En un servidor usa las variables `MSOUND_SMTP_SERVIDOR`, `MSOUND_SMTP_PUERTO`, `MSOUND_SMTP_USUARIO`, `MSOUND_SMTP_CLAVE` y `MSOUND_CORREO_REMITENTE`, y pon en `MSOUND_URL` la dirección pública, por ejemplo `https://msound.ejemplo.com`. La conexión va cifrada: puerto 587 con STARTTLS o 465 con TLS. No guardes la clave en el repositorio.

Guardar correos es tratar datos personales. Antes de abrir el registro al público publica la política de tratamiento de datos.

## Alojamiento compartido pendiente de dominio

La plantilla [Caddyfile](../backend/Caddyfile) se prepara para un servidor propio con HTTPS, PostgreSQL dedicado y Python 3.13. Node 24 solo hace falta donde se compile la interfaz. La plantilla deja públicos los recursos de la aplicación y las capacidades. Los proyectos exigen una clave individual. Las simulaciones y el audio se procesan en el navegador cuando el sitio se abre desde un dominio remoto. El usuario elige cuándo subir escenarios y planos. Las sesiones de cuenta se gestionan mediante cookies. Las rutas de cuentas y documentos comparten el origen HTTPS de la aplicación.

1. Compila la app con `npm ci` y `npm run build:app`. Prepara un entorno virtual e instala `backend/requirements.txt`. Configura la conexión administrativa en el proceso de alta mediante `MSOUND_DATABASE_URL`. En instalaciones previas aplica `backend/esquema.sql` para añadir las tablas que falten.
2. Crea un titular con `python -m backend.cuenta --dias 90 --editar`. Conserva su identificador y entrega la clave por un canal privado. Para lectura usa `python -m backend.cuenta --dias 30 --equipo UUID_DEL_TITULAR`. Para edición añade `--editar`. Los períodos son ejemplos. Cada cuenta vinculada ve todos los proyectos del titular. Al vencer la cuenta del titular se suspende también el acceso del equipo. Cada usuario independiente conserva su espacio propio.
3. Para FastAPI usa una cuenta de servicio separada, con SELECT sobre las tablas de la copia y los mismos permisos que concede `configurar` en `backend/local.py`. Configura `MSOUND_DATABASE_URL` y un directorio privado persistente en `MSOUND_BACKUP_DIR`. Para una copia manual con la conexión configurada usa `python -m backend.respaldo crear RUTA_PRIVADA`. Hazla también después de altas o cambios de permisos si no se van a guardar proyectos.
4. Ejecuta `python -m uvicorn backend.api:api --host 127.0.0.1 --port 5173 --no-access-log` como servicio de un solo proceso. Mantén la base y el puerto de FastAPI privados. Configura el DNS y `MSOUND_DOMINIO` con el nombre del sitio, valida la plantilla con `caddy validate --config backend/Caddyfile --adapter caddyfile` y configura el proxy HTTPS. Revisa los límites de solicitudes y la política de registros del proveedor antes de dar acceso.
5. Desde dos perfiles, comprueba lectura, edición, conflicto al guardar una revisión anterior, aislamiento de otra cuenta y recuperación de respaldo. Prueba el arranque sin conexión antes de viajar. El ZIP de distribución es independiente del servicio.

## Ensayo de campo

En Medición, **Comparar con el escenario** muestra el rango de primeras llegadas por receptor y caja y cuántas tomas faltan para completar tres. Se excluyen del control las tomas marcadas como simuladas, con avisos, sin lazo o sin una caja aislada y un receptor identificado. El control no certifica la procedencia de archivos importados ni aprueba una tolerancia acústica. Mantén los ajustes y posiciones constantes, conserva sesión y WAV, y sigue la [prueba piloto](caso_aceptacion_p6.md) y la [hoja DBR12](ensayo_dbr12/hoja_de_campo.md).
