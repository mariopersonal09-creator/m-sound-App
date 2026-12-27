"""Servidor local de M Sound. Las funciones de proyectos se habilitan con PostgreSQL."""
import json
import os
import logging
from contextlib import asynccontextmanager
from threading import Lock
from hashlib import sha256
from pathlib import Path
from typing import Literal

import psycopg
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.staticfiles import StaticFiles
from psycopg.types.json import Jsonb

from motor_acustico import (
    ErrorDeEntrada, LimiteDeTrabajo, calcular_mapa, leer_escenario, proponer_alineacion,
)

from .calculos import instalar_calculos
from .correo import configurado
from .respaldo import crear
from .web import apartar_alta, exigir_cupo, instalar

turno = Lock()


def respaldar():
    carpeta = os.getenv("MSOUND_BACKUP_DIR")
    if not carpeta or not os.getenv("MSOUND_DATABASE_URL"):
        return None
    try:
        with turno:
            crear(os.environ["MSOUND_DATABASE_URL"], carpeta, automatica=True)
        return True
    except Exception:
        logging.error("No se completó el respaldo de M Sound. Revisa el espacio y los permisos.")
        return False


@asynccontextmanager
async def inicio(app):
    respaldar()
    yield

RAIZ = Path(__file__).resolve().parents[1]
api = FastAPI(title="M Sound", version="1.0", docs_url=None, redoc_url=None, lifespan=inicio)
credenciales = HTTPBearer(auto_error=False)


@api.exception_handler(HTTPException)
async def fallo(request, error):
    mensajes = error.detail if isinstance(error.detail, list) else [error.detail]
    return JSONResponse({"errores": mensajes, "error": mensajes[0]}, status_code=error.status_code, headers=error.headers)


@api.exception_handler(ErrorDeEntrada)
async def dato_invalido(request, error):
    """El motor no conoce HTTP: aquí se traduce su error. 413 permite al navegador calcular por su cuenta."""
    mensajes = getattr(error, "errores", [str(error)])
    return JSONResponse({"errores": mensajes, "error": mensajes[0], "campo": error.campo, "detalles": mensajes},
                        status_code=413 if isinstance(error, LimiteDeTrabajo) else 422)


@api.exception_handler(ArithmeticError)
async def fuera_de_rango(request, error):
    mensaje = "Parámetros fuera del rango numérico."
    return JSONResponse({"errores": [mensaje], "error": mensaje}, status_code=422)


async def leer_json(request: Request, limite: int):
    if request.headers.get("content-type", "").split(";")[0].strip().lower() != "application/json":
        raise HTTPException(415, "Se requiere application/json.")
    cuerpo = bytearray()
    async for parte in request.stream():
        if len(cuerpo) + len(parte) > limite:
            raise HTTPException(413, "El archivo supera el límite permitido.")
        cuerpo.extend(parte)
    try:
        datos = json.loads(cuerpo.decode("utf-8-sig"))
        texto = json.dumps(datos, allow_nan=False)
    except (ValueError, RecursionError):
        raise HTTPException(400, "El archivo debe ser JSON válido.")
    # PostgreSQL no guarda el carácter nulo, y medio emoji (un sustituto suelto) no se puede codificar.
    # Sin esto llegaban como 503 o 500, como si el servidor estuviera caído.
    if "\\u" in texto:  # Solo hay escapes \\uXXXX si algún texto trae un carácter especial.
        for cadena in cadenas(datos):
            if "\x00" in cadena:
                raise HTTPException(400, "El texto tiene un carácter nulo. Revisa nombres y notas.")
            try:
                cadena.encode("utf-8")
            except UnicodeEncodeError:
                raise HTTPException(400, "El texto tiene un carácter incompleto, como medio emoji. Revisa nombres y notas.")
    return datos


def cadenas(valor):
    """Todos los textos de un JSON, claves incluidas, sin recursión (el anidamiento ya se validó)."""
    pendientes = [valor]
    while pendientes:
        actual = pendientes.pop()
        if isinstance(actual, str):
            yield actual
        elif isinstance(actual, dict):
            pendientes.extend(actual.keys())
            pendientes.extend(actual.values())
        elif isinstance(actual, list):
            pendientes.extend(actual)


async def entrada(request: Request):
    return await leer_json(request, 1024 * 1024)


@api.post("/api/v1/retardos/alinear")
def alinear(receptorId: str | None = None, datos=Depends(entrada)):
    return proponer_alineacion(datos, receptorId)


@api.post("/api/v1/mapas")
def calcular(variante: Literal["A", "B"] = "A", datos=Depends(entrada)):
    return calcular_mapa(datos, variante)


def sesion(request: Request, token: HTTPAuthorizationCredentials | None = Depends(credenciales)):
    if not token and request.headers.get("authorization"):
        raise HTTPException(401, "Clave inválida.")
    cookie = request.cookies.get("msound_pg")
    if not token and not cookie:
        raise HTTPException(401, "Inicia sesión en Mi cuenta o introduce la clave de acceso.")
    dsn = os.getenv("MSOUND_DATABASE_URL")
    if not dsn:
        raise HTTPException(503, "Falta configurar PostgreSQL.")
    try:
        with psycopg.connect(dsn, connect_timeout=4) as db:
            usuario = db.execute(
                """SELECT coalesce(e.propietario,u.id), u.puede_editar,
                          u.vigente_hasta > now() AND (e.miembro IS NULL OR t.vigente_hasta > now())
                   FROM msound_usuarios u LEFT JOIN msound_equipos e ON e.miembro=u.id
                   LEFT JOIN msound_usuarios t ON t.id=e.propietario WHERE CASE WHEN %s THEN u.huella = %s ELSE
                   u.id=(SELECT cuenta FROM msound_sesiones WHERE huella=%s AND vence > now()) END""",
                (bool(token), sha256(token.credentials.encode()).digest() if token else None,
                 sha256((cookie or "").encode()).digest()),
            ).fetchone()
            if not usuario:
                raise HTTPException(401, "Clave inválida.")
            if not usuario[2]:
                raise HTTPException(403, "La suscripción de sincronización venció.")
            yield db, usuario[0], usuario[1]
    except psycopg.Error:
        raise HTTPException(503, "No se pudo acceder al almacén de proyectos.")


@api.get("/api/v1/capacidades")
def capacidades():
    base = bool(os.getenv("MSOUND_DATABASE_URL"))
    return {"proyectos": base, "correo": base, "recuperacion": base and configurado()}


@api.get("/api/v1/proyectos")
def consultar(id: str | None = None, acceso=Depends(sesion)):
    db, propietario, _ = acceso
    if id is None:
        filas = db.execute(
            """SELECT escenario_id, contenido->>'nombre', revision FROM msound_proyectos
               WHERE propietario=%s ORDER BY actualizado DESC, escenario_id""", (propietario,),
        ).fetchall()
        return {"proyectos": [
            {"id": clave, "nombre": nombre, "revision": revision} for clave, nombre, revision in filas
        ]}
    fila = db.execute(
        "SELECT revision, contenido FROM msound_proyectos WHERE propietario=%s AND escenario_id=%s",
        (propietario, id),
    ).fetchone()
    if not fila:
        raise HTTPException(404, "Proyecto desconocido.")
    return {"revision": fila[0], "escenario": fila[1]}


@api.put("/api/v1/proyectos")
def guardar(revision: int, acceso=Depends(sesion), datos=Depends(entrada)):
    db, propietario, editor = acceso
    if not editor:
        raise HTTPException(403, "Tu acceso es de solo lectura.")
    escenario = leer_escenario(datos)
    if len(escenario["id"]) > 200:
        raise HTTPException(422, "El ID del proyecto supera 200 caracteres.")
    if revision == 0:
        apartar_alta(db, propietario)
        fila = db.execute(
            """INSERT INTO msound_proyectos (propietario, escenario_id, revision, contenido)
               VALUES (%s,%s,1,%s) ON CONFLICT DO NOTHING RETURNING revision""",
            (propietario, escenario["id"], Jsonb(escenario)),
        ).fetchone()
        if fila:
            exigir_cupo(db, propietario, "escenarios")
    else:
        fila = db.execute(
            """UPDATE msound_proyectos SET contenido=%s, revision=revision+1, actualizado=now()
               WHERE propietario=%s AND escenario_id=%s AND revision=%s RETURNING revision""",
            (Jsonb(escenario), propietario, escenario["id"], revision),
        ).fetchone()
    if not fila:
        # Reenvío de un guardado cuya respuesta se perdió: ya está aplicado y se confirma igual.
        fila = db.execute(
            """SELECT revision FROM msound_proyectos WHERE propietario=%s AND escenario_id=%s
               AND revision=%s AND contenido=%s""",
            (propietario, escenario["id"], revision + 1, Jsonb(escenario)),
        ).fetchone()
    if not fila:
        raise HTTPException(409, "La revisión cambió. Conserva la copia local y consulta la última versión.")
    db.commit()
    return {"revision": fila[0], "id": escenario["id"], "respaldo": respaldar()}


@api.get("/sw.js", include_in_schema=False)
def servicio_local():
    return FileResponse(RAIZ / "frontend/dist/sw.js", media_type="text/javascript", headers={"Cache-Control": "no-cache"})


instalar_calculos(api, entrada)
instalar(api, sesion, leer_json, respaldar)

api.mount("/", StaticFiles(directory=RAIZ / "frontend", html=True))
