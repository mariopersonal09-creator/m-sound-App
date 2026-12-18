"""Arranque de FastAPI con PostgreSQL privado del usuario de Windows."""
import os
import secrets
import subprocess
from contextlib import contextmanager
from hashlib import sha256
from pathlib import Path
from uuid import uuid4

import psycopg
import uvicorn
from psycopg import sql

from .correo import cargar

RAIZ = Path(os.environ["LOCALAPPDATA"]) / "MSound"
BIN = RAIZ / "postgres18/node_modules/@embedded-postgres/windows-x64/native/bin"
PRIVADO = RAIZ / "privado"
DATOS = PRIVADO / "datos18"
PUERTO = 55438


def secreto(nombre, crear=True):
    destino = PRIVADO / nombre
    if not destino.exists():
        if not crear:
            raise RuntimeError("Recupera el archivo original antes de iniciar M Sound: " + str(destino))
        temporal = PRIVADO / (nombre + "." + secrets.token_hex(8))
        temporal.write_text(secrets.token_urlsafe(32), encoding="ascii")
        temporal.rename(destino)
    valor = destino.read_text(encoding="ascii").strip()
    if len(valor) < 32:
        raise RuntimeError("Archivo de acceso incompleto en " + str(destino))
    return valor


def preparar():
    PRIVADO.mkdir(mode=0o700, exist_ok=True)
    if not DATOS.exists():
        secreto("administrador")
        temporal = PRIVADO / ("inicio-" + secrets.token_hex(6))
        subprocess.run([
            BIN / "initdb.exe", "-D", temporal, "-U", "msound_admin", "-E", "UTF8",
            "--no-locale", "-A", "scram-sha-256", "--pwfile", PRIVADO / "administrador",
        ], check=True, stdout=subprocess.DEVNULL)
        temporal.rename(DATOS)
    if (DATOS / "PG_VERSION").read_text().strip() != "18":
        raise RuntimeError("La base necesita una versión distinta de PostgreSQL.")


def configurar():
    admin = (PRIVADO / "administrador").read_text(encoding="ascii").strip()
    conexion = dict(host="127.0.0.1", port=PUERTO, dbname="postgres", connect_timeout=5)
    with psycopg.connect(**conexion, user="msound_admin", password=admin) as db:
        if Path(db.execute("SHOW data_directory").fetchone()[0]).resolve() != DATOS.resolve():
            raise RuntimeError("El puerto pertenece a otro clúster.")
        db.execute(Path(__file__).with_name("esquema.sql").read_text("utf8"))
        rol = db.execute("SELECT 1 FROM pg_roles WHERE rolname='msound_app'").fetchone()
        password = secreto("servicio", crear=not rol)
        if not rol:
            db.execute(sql.SQL("CREATE ROLE msound_app LOGIN PASSWORD {}").format(sql.Literal(password)))
        db.execute("GRANT SELECT ON msound_usuarios, msound_equipos TO msound_app")
        usuarios = db.execute("SELECT 1 FROM msound_usuarios LIMIT 1").fetchone()
        db.execute("GRANT SELECT, INSERT ON msound_usuarios, msound_cuentas TO msound_app")
        db.execute("GRANT SELECT, INSERT, DELETE ON msound_sesiones TO msound_app")
        db.execute("GRANT UPDATE (sal, clave) ON msound_cuentas TO msound_app")
        db.execute("GRANT SELECT, INSERT, UPDATE, DELETE ON msound_correos, msound_recuperaciones, msound_intentos TO msound_app")
        db.execute("GRANT SELECT, INSERT, UPDATE, DELETE ON msound_planos, msound_proyectos TO msound_app")
        huella = sha256(secreto("acceso.txt", crear=not usuarios).encode()).digest()
        db.execute(
            """INSERT INTO msound_usuarios (id, huella, puede_editar, vigente_hasta)
               SELECT %s, %s, true, 'infinity' WHERE NOT EXISTS (SELECT 1 FROM msound_usuarios)""",
            (uuid4(), huella),
        )
        if not db.execute("SELECT 1 FROM msound_usuarios WHERE huella=%s", (huella,)).fetchone():
            raise RuntimeError("Recupera la clave original de acceso antes de abrir la base.")
    return psycopg.conninfo.make_conninfo(**conexion, user="msound_app", password=password)


@contextmanager
def base_local():
    if os.getenv("MSOUND_DATABASE_URL"):
        yield
        return
    if not (BIN / "pg_ctl.exe").is_file():
        print("PostgreSQL local sin instalar. Se habilitan el cálculo y los archivos locales.")
        yield
        return
    preparar()
    control = [BIN / "pg_ctl.exe", "-D", DATOS, "-w"]
    estado = subprocess.run(control + ["status"], stdout=subprocess.DEVNULL).returncode
    if estado not in (0, 3):
        raise RuntimeError("No se pudo consultar el estado de PostgreSQL.")
    iniciado = estado == 3
    if iniciado:
        subprocess.run(control + [
            "-l", PRIVADO / "postgres.log", "-o", f"-h 127.0.0.1 -p {PUERTO}", "start",
        ], check=True, creationflags=subprocess.CREATE_NEW_PROCESS_GROUP)
    try:
        os.environ["MSOUND_DATABASE_URL"] = configurar()
        os.environ.setdefault("MSOUND_BACKUP_DIR", str(PRIVADO / "respaldos"))
        print("Almacén local de M Sound preparado.")
        yield
    finally:
        os.environ.pop("MSOUND_DATABASE_URL", None)
        if iniciado and subprocess.run(control + ["status"], stdout=subprocess.DEVNULL).returncode == 0:
            subprocess.run(control + ["-m", "fast", "stop"], check=True)


if __name__ == "__main__":
    try:
        cargar(PRIVADO / "correo.json")
        with base_local():
            uvicorn.run("backend.api:api", host="127.0.0.1", port=int(os.getenv("MSOUND_PORT", "5173")), access_log=False)
    except KeyboardInterrupt:
        pass
