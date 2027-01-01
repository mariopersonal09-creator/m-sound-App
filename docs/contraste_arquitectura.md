# Propuesta de arquitectura frente al código

Contraste de la propuesta conversada en ChatGPT, la misma de `Arquitectura propuesta para M sound..svg`, con lo que hay en el código. Corte original del 14 de diciembre de 2026. Revisión del modelo de cobro del 29 de diciembre en el [plan técnico](interno/plan-msound.md).

## Componentes

| Propuesta | Estado | Dónde |
|---|---|---|
| Motor acústico en Python, independiente de FastAPI, PostgreSQL y la interfaz | **Hecho en esta revisión.** Antes FastAPI lanzaba Node para validar y preparar cada cálculo | [`motor_acustico/`](motor_acustico.md) |
| API REST con FastAPI | Hecho | `backend/api.py`, `backend/web.py`, `backend/calculos.py` |
| Validación definitiva en el servidor | **Hecho en Python en esta revisión** | `motor_acustico/escenario.py` |
| PostgreSQL: usuarios, proyectos y configuraciones | Hecho | `backend/esquema.sql` |
| PostgreSQL: altavoces | Pendiente. No hay datos reales de fabricante que guardar, solo una plantilla | [Datos que faltan](perfil_comercial_faltantes.md) |
| Autenticación, permisos, equipos y vigencia | Hecho | `backend/web.py`, `backend/cuenta.py` |
| Límite de intentos y recuperación de contraseña por correo | Hecho. Falta configurar el buzón que envía | [Operación](operacion.md) |
| Cobro | En revisión. Se planteó un pago único de 20.000 COP y el 29 de diciembre se propuso evaluar una suscripción económica. Solo hay vigencia manual del acceso | |
| La interfaz no repite los cálculos del servidor | **No se aplicó.** Dejaría la aplicación sin funcionar en campo sin red | [Motivo](motor_acustico.md#por-qué-el-cálculo-existe-también-en-typescript) |
| Medición en tiempo real y uso sin internet en el equipo | Hecho. Es la excepción que admite la propuesta | `portatil/`, `frontend/medicion.html` |
| SciPy | No se añadió: ningún cálculo actual lo necesita | `backend/requirements.txt` |

## Orden de trabajo

| Fase | Estado |
|---|---|
| 01 Auditoría del código | Hecha. Este documento y [`AUDITORIA_APP.md`](AUDITORIA_APP.md) |
| 02 Documentar algoritmos | Hecha. Fórmulas de las etapas [1](formulas.md), [3](formulas_etapa3.md) y [4](formulas_etapa4.md) |
| 03 Motor en Python | Hecha |
| 04 Pruebas matemáticas | Hechas |
| 04 Validación física | **Pendiente.** Necesita el [ensayo con las DBR12](caso_aceptacion_p6.md) |
| 05 Backend y 06 FastAPI | Hechas |
| 07 PostgreSQL | Hecha, salvo altavoces |
| 08 Interfaz web | Hecha. Pide mapas y retardos a FastAPI cuando la abre el mismo equipo |
| 09 Móvil y escritorio | Parcial: edición portátil y web instalable. No hay aplicaciones nativas |
| 10 Monetización y despliegue | Pendiente de servidor, dominio y modelo comercial |

## Lo que falta decidir

1. **Dos motores o uno.** Mantener TypeScript permite trabajar sin red y obliga a cambiar las fórmulas en dos sitios. Conviene acordarlo con el compañero de desarrollo.
2. **Qué incluye el pago.** Comparar pago único y suscripción con los gastos recurrentes y definir el alcance gratuito antes de integrar cobros.
3. **Cálculo en un dominio público.** Hoy la interfaz solo usa el motor Python en `localhost`. Abrirlo en un dominio exige definir límites de uso.
