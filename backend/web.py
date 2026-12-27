"""Interfaz de cuentas y documentos compatible con el cliente TypeScript."""
import hashlib
import logging
import os
import re
import secrets
from collections import deque
from threading import Lock
from time import monotonic
from typing import Literal
from uuid import uuid4

import psycopg
from fastapi import BackgroundTasks, Depends, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from psycopg.types.json import Jsonb

from motor_acustico import comparar_ab, leer_escenario

from .correo import configurado, enviar

Tipo = Literal["planos", "escenarios"]
MAXIMO_FALLOS = 7
BLOQUEO = 15  # minutos
MAX_DOCUMENTOS = 500  # por cuenta y tipo, igual que maxDocumentos en config.ts


def derivar(clave, sal):
    return hashlib.scrypt(clave.encode(), salt=sal, n=16384, r=8, p=1, dklen=64)


def apartar_alta(db, propietario):
    """Las altas de una misma cuenta van de una en una: dos a la vez no pueden pasar del máximo."""
    db.execute("SELECT pg_advisory_xact_lock(hashtextextended(%s,0))", (str(propietario),))


def exigir_cupo(db, propietario, tipo):
    """Se llama tras insertar. Así, reenviar un alta ya guardada se confirma aunque la cuenta esté llena."""
    tabla = {"planos": "msound_planos", "escenarios": "msound_proyectos"}[tipo]
    if db.execute(f"SELECT count(*) FROM {tabla} WHERE propietario=%s", (propietario,)).fetchone()[0] > MAX_DOCUMENTOS:
        db.rollback()
        raise HTTPException(409, f"Tienes el máximo de {MAX_DOCUMENTOS} {tipo}. Borra alguno para guardar otro.")


def enviar_recuperacion(dsn, correo, sitio):
    """Un enlace de un solo uso por cada cuenta con ese correo. Como máximo tres por hora y cuenta."""
    try:
        with psycopg.connect(dsn, connect_timeout=4) as db:
            db.execute("DELETE FROM msound_recuperaciones WHERE vence < now() - interval '30 minutes'")
            cuentas = db.execute("""SELECT c.id, c.nombre FROM msound_cuentas c JOIN msound_correos m ON m.cuenta=c.id
                WHERE m.correo=%s FOR UPDATE OF m""", (correo,)).fetchall()
            enlaces = []
            for cuenta, nombre in cuentas:
                if db.execute("SELECT count(*) FROM msound_recuperaciones WHERE cuenta=%s", (cuenta,)).fetchone()[0] < 3:
                    token = secrets.token_urlsafe(32)
                    db.execute("INSERT INTO msound_recuperaciones VALUES (%s,%s,now()+interval '30 minutes')",
                               (hashlib.sha256(token.encode()).digest(), cuenta))
                    # Tras «#» el navegador no envía el código al servidor ni queda en registros.
                    enlaces.append(f"Usuario {nombre}:\n{sitio}/cuenta.html#recuperar={token}\n")
        if enlaces:
            enviar(correo, "Recupera tu contraseña de M-Sound", "Pediste cambiar tu contraseña de M-Sound.\n\n"
                   + "\n".join(enlaces) + "\nEl enlace vence en 30 minutos y sirve una sola vez."
                   "\nSi no lo pediste, ignora este correo: tu contraseña sigue igual.\n")
    except Exception as error:
        logging.error("No se envió el correo de recuperación (%s).", type(error).__name__)


def instalar(api, sesion, leer_json, respaldar):
    intentos = {}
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
        fila = db.execute("""SELECT c.nombre,c.creada,m.correo,c.nombre_completo FROM msound_cuentas c
            JOIN msound_sesiones s ON s.cuenta=c.id JOIN msound_usuarios u ON u.id=c.id
            LEFT JOIN msound_correos m ON m.cuenta=c.id
            WHERE s.huella=%s AND s.vence>now() AND u.vigente_hasta>now()""", (huella(request),)).fetchone()
        if not fila:
            raise HTTPException(401, "Inicia sesión.")
        return {"usuario": {"usuario": fila[0], "creado": fila[1], "correo": fila[2], "nombreCompleto": fila[3]}}

    @api.post("/api/auth/salir")
    def salir(request: Request, response: Response, datos=Depends(cuerpo), db=Depends(conexion)):
        db.execute("DELETE FROM msound_sesiones WHERE huella=%s", (huella(request),))
        response.delete_cookie("msound_pg", httponly=True, samesite="strict")
        return {"ok": True}

    def validar_clave(clave, minimo=1):
        """El mínimo de 8 es solo para contraseñas nuevas: las cuentas anteriores entran con la que tengan."""
        if not isinstance(clave, str) or not minimo <= len(clave) <= 200:
            raise HTTPException(400, f"La contraseña debe tener entre {minimo} y 200 caracteres.")
        return clave

    def validar_correo(correo):
        correo = correo.strip().lower() if isinstance(correo, str) else ""
        if len(correo) > 254 or not re.fullmatch(r"[^\s@<>,;:\"()]+@[a-z0-9-]+(\.[a-z0-9-]+)+", correo, re.ASCII):
            raise HTTPException(400, "Escribe un correo válido.")
        return correo

    def frenar(request):
        """30 peticiones por minuto desde cada dirección: una persona no bloquea a las demás."""
        direccion = request.client.host if request.client else ""
        with mutex:
            ahora = monotonic()
            for otra in [d for d, veces in intentos.items() if veces[-1] < ahora - 60]:
                del intentos[otra]
            veces = intentos.setdefault(direccion, deque())
            while veces and veces[0] < ahora - 60:
                veces.popleft()
            if len(veces) >= 30:
                raise HTTPException(429, "Espera un minuto antes de volver a intentarlo.")
            veces.append(ahora)

    def comprobar_clave(db, nombre, clave):
        """Devuelve (id, creada) si la contraseña coincide. Tras 7 fallos seguidos bloquea ese usuario 15 minutos.

        Cuenta igual los usuarios que no existen, para no revelar cuáles existen. El intento se anota
        antes de comprobar: varias peticiones a la vez no pueden pasar del límite.
        """
        marca = hashlib.sha256(nombre.encode()).digest()
        db.execute("DELETE FROM msound_intentos WHERE ultimo < now() - %s * interval '1 minute'", (BLOQUEO,))
        fallos, espera = db.execute(
            """INSERT INTO msound_intentos AS i VALUES (%s,1,now()) ON CONFLICT (huella) DO UPDATE SET
               fallos=i.fallos+1, ultimo=CASE WHEN i.fallos>=%s THEN i.ultimo ELSE now() END
               RETURNING fallos, ceil(extract(epoch FROM ultimo - now()) / 60 + %s)::int""",
            (marca, MAXIMO_FALLOS, BLOQUEO)).fetchone()
        db.commit()
        if fallos > MAXIMO_FALLOS:
            raise HTTPException(429, f"Demasiados intentos fallidos. Vuelve a intentarlo en {max(1, espera)} min.")
        fila = db.execute("SELECT id,sal,clave,creada FROM msound_cuentas WHERE nombre=%s", (nombre,)).fetchone()
        derivada = derivar(clave, fila[1] if fila else secrets.token_bytes(16))
        if not fila or not secrets.compare_digest(fila[2], derivada):
            quedan = MAXIMO_FALLOS - fallos
            aviso = f" Espera {BLOQUEO} minutos para volver a intentarlo." if not quedan else (
                f" Te queda{'n' if quedan > 1 else ''} {quedan} intento{'s' if quedan > 1 else ''}." if quedan <= 3 else "")
            raise HTTPException(401, "Usuario o contraseña incorrectos." + aviso)
        db.execute("DELETE FROM msound_intentos WHERE huella=%s", (marca,))
        return fila[0], fila[3]

    @api.post("/api/auth/correo")
    def cambiar_correo(request: Request, datos=Depends(cuerpo), db=Depends(conexion)):
        """Cambia el correo de recuperación. Pide la contraseña: una sesión abierta no basta."""
        frenar(request)
        correo, clave = validar_correo(datos.get("correo")), validar_clave(datos.get("contrasena"))
        fila = db.execute("""SELECT c.nombre FROM msound_cuentas c JOIN msound_sesiones s ON s.cuenta=c.id
            WHERE s.huella=%s AND s.vence>now()""", (huella(request),)).fetchone()
        if not fila:
            raise HTTPException(401, "Inicia sesión.")
        uid, _ = comprobar_clave(db, fila[0], clave)
        db.execute("""INSERT INTO msound_correos VALUES (%s,%s)
            ON CONFLICT (cuenta) DO UPDATE SET correo=excluded.correo""", (uid, correo))
        # Un enlace enviado al correo anterior deja de servir.
        db.execute("DELETE FROM msound_recuperaciones WHERE cuenta=%s", (uid,))
        db.commit()
        respaldar()
        return {"correo": correo}

    @api.post("/api/auth/recuperar", status_code=202)
    def recuperar(request: Request, tareas: BackgroundTasks, datos=Depends(cuerpo)):
        frenar(request)
        correo = validar_correo(datos.get("correo"))
        local = request.url.hostname in ("127.0.0.1", "localhost", "testserver")
        # En un dominio el enlace sale de la configuración: el encabezado Host lo escribe quien pide.
        sitio = os.getenv("MSOUND_URL") or (str(request.base_url) if local else "")
        if not configurado() or not sitio or not os.getenv("MSOUND_DATABASE_URL"):
            raise HTTPException(503, "La recuperación por correo no está configurada en este servidor.")
        # Se busca y se envía después de responder: ni el texto ni la demora dicen si el correo existe.
        tareas.add_task(enviar_recuperacion, os.environ["MSOUND_DATABASE_URL"], correo, sitio.rstrip("/"))
        return {"ok": True}

    @api.post("/api/auth/restablecer")
    def restablecer(request: Request, datos=Depends(cuerpo), db=Depends(conexion)):
        frenar(request)
        clave, token = validar_clave(datos.get("contrasena"), 8), datos.get("token")
        fila = db.execute("DELETE FROM msound_recuperaciones WHERE huella=%s AND vence>now() RETURNING cuenta",
                          (hashlib.sha256(token.encode()).digest(),)).fetchone() if isinstance(token, str) else None
        if not fila:
            raise HTTPException(400, "El enlace ya se usó o venció. Pide uno nuevo.")
        sal = secrets.token_bytes(16)
        nombre, = db.execute("UPDATE msound_cuentas SET sal=%s, clave=%s WHERE id=%s RETURNING nombre",
                             (sal, derivar(clave, sal), fila[0])).fetchone()
        # Quien tuviera una sesión abierta u otro enlace queda fuera.
        db.execute("DELETE FROM msound_sesiones WHERE cuenta=%s", fila)
        db.execute("DELETE FROM msound_recuperaciones WHERE cuenta=%s", fila)
        db.execute("DELETE FROM msound_intentos WHERE huella=%s", (hashlib.sha256(nombre.encode()).digest(),))
        db.commit()
        respaldar()
        return {"usuario": nombre}

    @api.post("/api/auth/{accion}")
    def autenticar(accion: Literal["registro", "entrar"], request: Request, response: Response,
                   datos=Depends(cuerpo), db=Depends(conexion)):
        nombre = datos.get("usuario")
        if not isinstance(nombre, str) or not re.fullmatch(r"[a-z0-9][a-z0-9._-]{2,31}", nombre.strip().lower()):
            raise HTTPException(400, "Usa entre 3 y 32 caracteres para el usuario.")
        nombre, clave = nombre.strip().lower(), validar_clave(datos.get("contrasena"), 8 if accion == "registro" else 1)
        correo = validar_correo(datos.get("correo")) if accion == "registro" else None
        frenar(request)
        if accion == "registro":
            cliente = datos.get("nombreCompleto")
            if not isinstance(cliente, str) or not 1 <= len(cliente.strip()) <= 120 or any(ord(c) < 32 for c in cliente.strip()):
                raise HTTPException(400, "Escribe tu nombre completo.")
            local = request.url.hostname in ("127.0.0.1", "localhost", "testserver")
            if os.getenv("MSOUND_REGISTRO", "1" if local else "0") != "1":
                raise HTTPException(403, "El registro está cerrado.")
            uid, sal = uuid4(), secrets.token_bytes(16)
            db.execute("INSERT INTO msound_usuarios VALUES (%s,%s,true,'infinity')", (uid, secrets.token_bytes(32)))
            alta = db.execute("""INSERT INTO msound_cuentas (id,nombre,sal,clave,nombre_completo)
                VALUES (%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING RETURNING creada""",
                (uid, nombre, sal, derivar(clave, sal), cliente.strip())).fetchone()
            if not alta:
                raise HTTPException(409, "Usuario ya registrado.")
            db.execute("INSERT INTO msound_correos VALUES (%s,%s)", (uid, correo))
            creada = alta[0]
            response.status_code = 201
        else:
            uid, creada = comprobar_clave(db, nombre, clave)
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
        return comparar_ab(consulta("escenarios", acceso, id)["contenido"])

    @api.get("/api/{tipo}/{id}")
    def leer(tipo: Tipo, id: str, acceso=Depends(sesion)):
        return consulta(tipo, acceso, id)

    def repetido(tipo, acceso, id, nombre, contenido, revision=None):
        """¿Ya está guardado esto mismo? Pasa al reenviar un guardado cuya respuesta se perdió.

        Bloquea la fila: la revisión que se responda después es la de este contenido, no la de otro cambio.
        """
        db, propietario, _ = acceso
        tabla, campo, columna = columnas(tipo)
        return db.execute(f"""SELECT 1 FROM {tabla} WHERE propietario=%s AND {campo}::text=%s AND {columna}=%s
            AND contenido=%s AND revision=coalesce(%s,revision) FOR UPDATE""",
            (propietario, id, nombre, Jsonb(contenido), revision)).fetchone()

    @api.post("/api/{tipo}", status_code=201)
    def crear(tipo: Tipo, response: Response, datos=Depends(cuerpo), acceso=Depends(sesion)):
        db, propietario, editor = acceso
        if not editor:
            raise HTTPException(403, "Solo lectura.")
        contenido = datos.get("contenido")
        apartar_alta(db, propietario)
        if tipo == "planos":
            nombre = validar_plano(datos)
            id = id_de_plano(datos)
            # La clave incluye al propietario: el mismo ID en otra cuenta ni se consulta ni se toca.
            # La primera revisión es el reloj en milisegundos y no 1: si se borra el plano y se vuelve a crear con
            # el mismo ID, una pestaña vieja con la revisión del plano borrado ya no coincide y no lo pisa.
            nuevo = db.execute("""INSERT INTO msound_planos (propietario,plano_id,nombre,contenido,revision)
                VALUES (%s,%s,%s,%s,(extract(epoch FROM clock_timestamp()) * 1000)::bigint)
                ON CONFLICT DO NOTHING""", (propietario, id, nombre, Jsonb(contenido))).rowcount
            aviso = "Ese plano ya existe con otro contenido. Descarga una copia local antes de volver a abrirlo."
        else:
            escenario = leer_escenario(contenido)
            id = escenario["id"]
            if len(id) > 200:
                raise HTTPException(422, "ID demasiado largo.")
            nombre, contenido = escenario["nombre"], escenario
            nuevo = db.execute("""INSERT INTO msound_proyectos (propietario,escenario_id,contenido,revision)
                VALUES (%s,%s,%s,1) ON CONFLICT DO NOTHING""", (propietario, id, Jsonb(escenario))).rowcount
            aviso = "Ese escenario ya existe. Ábrelo desde Sincronizar proyectos."
        if nuevo:
            exigir_cupo(db, propietario, tipo)
        else:
            if not repetido(tipo, acceso, id, nombre, contenido):
                raise HTTPException(409, aviso)
            response.status_code = 200
        resultado = consulta(tipo, acceso, id)["documento"]
        db.commit()
        return {"documento": resultado, "respaldo": respaldar()}

    @api.put("/api/planos/{id}")
    def actualizar(id: str, datos=Depends(cuerpo), acceso=Depends(sesion)):
        db, propietario, editor = acceso
        if not editor:
            raise HTTPException(403, "Solo lectura.")
        nombre = validar_plano(datos)
        revision = datos.get("revision")
        if isinstance(revision, bool) or (isinstance(revision, int) and not 0 <= revision < 2**62):
            raise HTTPException(422, "Revisión inválida.")
        if not isinstance(revision, int):
            raise HTTPException(409, "Abre el plano para consultar su revisión.")
        if not db.execute("""UPDATE msound_planos SET nombre=%s, contenido=%s, revision=revision+1,
            actualizado=now() WHERE propietario=%s AND plano_id::text=%s AND revision=%s""",
            (nombre, Jsonb(datos["contenido"]), propietario, id, datos["revision"])).rowcount and not repetido(
                "planos", acceso, id, nombre, datos["contenido"], datos["revision"] + 1):
            # Si ya no está (se borró, o es de otra cuenta: no se distingue), 404 como en GET y en Node;
            # el cliente pregunta antes de guardarlo como plano nuevo.
            consulta("planos", acceso, id)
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


def id_de_plano(datos):
    """El cliente puede elegir el ID para reenviar un alta sin duplicarla. Sin ID lo pone el servidor."""
    id = datos.get("id")
    if id is None:
        return str(uuid4())
    if not isinstance(id, str) or not re.fullmatch(r"[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}", id.lower()):
        raise HTTPException(422, "El ID del plano debe ser un UUID.")
    return id.lower()


def validar_plano(datos):
    plano = datos.get("contenido")
    if not isinstance(plano, dict) or plano.get("formato") != "msound-stage-plot" or plano.get("version") not in (1, 2, 3):
        raise HTTPException(422, "Formato de plano inválido.")
    nombre = datos.get("nombre") or plano.get("nombre") or "Sin nombre"
    if not isinstance(nombre, str):
        raise HTTPException(422, "Nombre inválido.")
    return nombre[:120]
