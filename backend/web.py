"""Interfaz de cuentas y documentos compatible con el cliente TypeScript."""
import hashlib
import os
import re
import secrets
from collections import deque
from threading import Lock
from time import monotonic
from typing import Literal
from uuid import uuid4

import psycopg
from fastapi import Depends, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from psycopg.types.json import Jsonb

Tipo = Literal["planos", "escenarios"]


def instalar(api, sesion, leer_json, procesar, respaldar):
    intentos = deque()
    mutex = Lock()

    @api.middleware("http")
    async def origen(request: Request, siguiente):
        if not request.url.path.startswith("/api/"):
            return await siguiente(request)
        origen = request.headers.get("origin")
        if request.method not in ("GET", "HEAD") and (
            (origen and origen != str(request.base_url).rstrip("/")) or
            request.headers.get("sec-fetch-site") == "cross-site"
        ):
            return JSONResponse({"error": "Origen no permitido.", "errores": ["Origen no permitido."]}, 403)
        respuesta = await siguiente(request)
        respuesta.headers["Cache-Control"] = "private, no-store"
        return respuesta

    def conexion():
        dsn = os.getenv("MSOUND_DATABASE_URL")
        if not dsn:
            raise HTTPException(503, "Las cuentas requieren PostgreSQL. Puedes trabajar con archivos.")
        try:
            with psycopg.connect(dsn, connect_timeout=4) as db:
                yield db
        except psycopg.Error:
            raise HTTPException(503, "Almacén de cuentas no disponible.")

    async def cuerpo(request: Request):
        limite = 8192 if request.url.path.startswith("/api/auth/") else 6 * 1024 * 1024
        datos = await leer_json(request, limite)
        if not isinstance(datos, dict):
            raise HTTPException(400, "Se requiere un objeto JSON.")
        return datos

    def huella(request):
        return hashlib.sha256(request.cookies.get("msound_pg", "").encode()).digest()

    @api.get("/api/auth/yo")
    def yo(request: Request, db=Depends(conexion)):
        fila = db.execute("""SELECT c.nombre,c.creada FROM msound_cuentas c
            JOIN msound_sesiones s ON s.cuenta=c.id JOIN msound_usuarios u ON u.id=c.id
            WHERE s.huella=%s AND s.vence>now() AND u.vigente_hasta>now()""", (huella(request),)).fetchone()
        if not fila:
            raise HTTPException(401, "Inicia sesión.")
        return {"usuario": {"usuario": fila[0], "creado": fila[1]}}

    @api.post("/api/auth/salir")
    def salir(request: Request, response: Response, datos=Depends(cuerpo), db=Depends(conexion)):
        db.execute("DELETE FROM msound_sesiones WHERE huella=%s", (huella(request),))
        response.delete_cookie("msound_pg", httponly=True, samesite="strict")
        return {"ok": True}

    @api.post("/api/auth/{accion}")
    def autenticar(accion: Literal["registro", "entrar"], request: Request, response: Response,
                   datos=Depends(cuerpo), db=Depends(conexion)):
        nombre, clave = datos.get("usuario"), datos.get("contrasena")
        if not isinstance(nombre, str) or not re.fullmatch(r"[a-z0-9][a-z0-9._-]{2,31}", nombre.strip().lower()):
            raise HTTPException(400, "Usa entre 3 y 32 caracteres para el usuario.")
        if not isinstance(clave, str) or not 8 <= len(clave) <= 200:
            raise HTTPException(400, "La contraseña debe tener entre 8 y 200 caracteres.")
        nombre = nombre.strip().lower()
        with mutex:
            ahora = monotonic()
            while intentos and intentos[0] < ahora - 60:
                intentos.popleft()
            if len(intentos) >= 30:
                raise HTTPException(429, "Espera un minuto antes de volver a intentarlo.")
            intentos.append(ahora)
        fila = db.execute("SELECT id,sal,clave,creada FROM msound_cuentas WHERE nombre=%s", (nombre,)).fetchone()
        sal = fila[1] if fila else secrets.token_bytes(16)
        derivada = hashlib.scrypt(clave.encode(), salt=sal, n=16384, r=8, p=1, dklen=64)
        if accion == "registro":
            local = request.url.hostname in ("127.0.0.1", "localhost", "testserver")
            if os.getenv("MSOUND_REGISTRO", "1" if local else "0") != "1":
                raise HTTPException(403, "El registro está cerrado.")
            uid = uuid4()
            db.execute("INSERT INTO msound_usuarios VALUES (%s,%s,true,'infinity')", (uid, secrets.token_bytes(32)))
            alta = db.execute("""INSERT INTO msound_cuentas (id,nombre,sal,clave)
                VALUES (%s,%s,%s,%s) ON CONFLICT DO NOTHING RETURNING creada""",
                (uid, nombre, sal, derivada)).fetchone()
            if not alta:
                raise HTTPException(409, "Usuario ya registrado.")
            creada = alta[0]
            response.status_code = 201
        else:
            if not fila or not secrets.compare_digest(fila[2], derivada):
                raise HTTPException(401, "Usuario o contraseña incorrectos.")
            uid, creada = fila[0], fila[3]
        token = secrets.token_urlsafe(32)
        db.execute("DELETE FROM msound_sesiones WHERE vence<=now() OR huella=%s", (huella(request),))
        db.execute("INSERT INTO msound_sesiones VALUES (%s,%s,now()+interval '30 days')",
                   (hashlib.sha256(token.encode()).digest(), uid))
        db.commit()
        if accion == "registro":
            respaldar()
        response.set_cookie("msound_pg", token, httponly=True, samesite="strict", max_age=2592000,
                            secure=request.url.scheme == "https" or os.getenv("MSOUND_COOKIE_SEGURA") == "1")
        return {"usuario": {"usuario": nombre, "creado": creada}}

    def meta(fila):
        return dict(zip(("id", "nombre", "actualizado", "bytes", "revision"), fila))

    # Los nombres SQL proceden exclusivamente de esta tabla fija.
    def columnas(tipo):
        if tipo == "planos":
            return "msound_planos", "plano_id", "nombre"
        return "msound_proyectos", "escenario_id", "contenido->>'nombre'"

    def consulta(tipo, acceso, id=None):
        db, propietario, _ = acceso
        tabla, campo, nombre = columnas(tipo)
        campos = f"{campo}::text,{nombre},actualizado,octet_length(contenido::text),revision"
        if id is None:
            filas = db.execute(f"SELECT {campos} FROM {tabla} WHERE propietario=%s ORDER BY actualizado DESC",
                               (propietario,)).fetchall()
            return {"documentos": [meta(f) for f in filas]}
        fila = db.execute(f"SELECT {campos},contenido FROM {tabla} WHERE propietario=%s AND {campo}::text=%s",
                          (propietario, id)).fetchone()
        if not fila:
            raise HTTPException(404, "Documento desconocido.")
        return {"documento": meta(fila), "contenido": fila[5]}

    @api.get("/api/{tipo}")
    def listar(tipo: Tipo, acceso=Depends(sesion)):
        return consulta(tipo, acceso)

    @api.get("/api/escenarios/{id}/ab")
    def comparar(id: str, acceso=Depends(sesion)):
        return procesar("ab", consulta("escenarios", acceso, id)["contenido"])

    @api.get("/api/{tipo}/{id}")
    def leer(tipo: Tipo, id: str, acceso=Depends(sesion)):
        return consulta(tipo, acceso, id)

    @api.post("/api/{tipo}", status_code=201)
    def crear(tipo: Tipo, datos=Depends(cuerpo), acceso=Depends(sesion)):
        db, propietario, editor = acceso
        if not editor:
            raise HTTPException(403, "Solo lectura.")
        contenido = datos.get("contenido")
        if tipo == "planos":
            nombre = validar_plano(datos)
            id = str(uuid4())
            db.execute("""INSERT INTO msound_planos (propietario,plano_id,nombre,contenido,revision)
                VALUES (%s,%s,%s,%s,1)""", (propietario, id, nombre, Jsonb(contenido)))
        else:
            escenario = procesar("validar", contenido)["escenario"]
            id = escenario["id"]
            if len(id) > 200:
                raise HTTPException(422, "ID demasiado largo.")
            if not db.execute("""INSERT INTO msound_proyectos (propietario,escenario_id,contenido,revision)
                VALUES (%s,%s,%s,1) ON CONFLICT DO NOTHING""", (propietario, id, Jsonb(escenario))).rowcount:
                raise HTTPException(409, "Ese escenario ya existe. Ábrelo desde Sincronizar proyectos.")
        resultado = consulta(tipo, acceso, id)["documento"]
        db.commit()
        return {"documento": resultado, "respaldo": respaldar()}

    @api.put("/api/planos/{id}")
    def actualizar(id: str, datos=Depends(cuerpo), acceso=Depends(sesion)):
        db, propietario, editor = acceso
        if not editor:
            raise HTTPException(403, "Solo lectura.")
        nombre = validar_plano(datos)
        if not isinstance(datos.get("revision"), int):
            raise HTTPException(409, "Abre el plano para consultar su revisión.")
        if not db.execute("""UPDATE msound_planos SET nombre=%s, contenido=%s, revision=revision+1,
            actualizado=now() WHERE propietario=%s AND plano_id::text=%s AND revision=%s""",
            (nombre, Jsonb(datos["contenido"]), propietario, id, datos["revision"])).rowcount:
            raise HTTPException(409, "El plano cambió. Descarga una copia local antes de volver a abrirlo.")
        resultado = consulta("planos", acceso, id)["documento"]
        db.commit()
        return {"documento": resultado, "respaldo": respaldar()}

    @api.delete("/api/{tipo}/{id}")
    def borrar(tipo: Tipo, id: str, revision: int, acceso=Depends(sesion)):
        db, propietario, editor = acceso
        if not editor:
            raise HTTPException(403, "Solo lectura.")
        tabla, campo, _ = columnas(tipo)
        if not db.execute(f"DELETE FROM {tabla} WHERE propietario=%s AND {campo}::text=%s AND revision=%s",
                          (propietario, id, revision)).rowcount:
            raise HTTPException(409, "Recarga la lista antes de borrar.")
        db.commit()
        return {"respaldo": respaldar()}


def validar_plano(datos):
    plano = datos.get("contenido")
    if not isinstance(plano, dict) or plano.get("formato") != "msound-stage-plot" or plano.get("version") not in (1, 2):
        raise HTTPException(422, "Formato de plano inválido.")
    nombre = datos.get("nombre") or plano.get("nombre") or "Sin nombre"
    if not isinstance(nombre, str):
        raise HTTPException(422, "Nombre inválido.")
    return nombre[:120]
