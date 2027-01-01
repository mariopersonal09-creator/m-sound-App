"""Prueba local aislada para M Sound. Ejecutar desde la raíz del repositorio con Python de .venv y PostgreSQL 18 en PATH."""
import asyncio
import collections
import hashlib
import math
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile
import time
import uuid

sys.path.insert(0, str(Path.cwd()))
from backend.api import api
import httpx
import psycopg


def puerto():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


async def medir(sesiones, ids):
    url = 'http://127.0.0.1'
    async with httpx.AsyncClient(base_url=url, transport=httpx.ASGITransport(app=api), trust_env=False, timeout=15.0,
                                limits=httpx.Limits(max_connections=100, max_keepalive_connections=100)) as cli:
        async def operacion(i, alta):
            inicio = time.perf_counter()
            try:
                h = {"Cookie": "msound_pg=" + sesiones[i]}
                nombre = f"Prueba {i}"
                if alta:
                    plano = dict(formato="msound-stage-plot", version=3, nombre=nombre, ancho=10, fondo=6,
                                 alturaEscenario=.65, rejilla=True, notas="", elementos=[])
                    r = await cli.post("/api/planos", headers=h, json=dict(id=ids[i], nombre=nombre, contenido=plano))
                else:
                    r = await cli.get("/api/planos", headers=h)
                estado = str(r.status_code)
                if r.is_success:
                    d = r.json()
                    if alta:
                        assert d["documento"]["id"] == ids[i] and d["documento"]["nombre"] == nombre
                    else:
                        assert [a["id"] for a in d["documentos"]] == [ids[i]]
            except Exception as e:
                estado = type(e).__name__
            return estado, time.perf_counter() - inicio
        async def ronda(nombre, alta, pausa=0):
            t = time.perf_counter()
            async def lanzar(i):
                await asyncio.sleep(i * pausa)
                return await operacion(i, alta)
            filas = await asyncio.gather(*(lanzar(i) for i in range(len(ids))))
            print(nombre, dict(collections.Counter(k for k, _ in filas)),
                  "p50/p95/max ms", [round(sorted(x for _, x in filas)[math.ceil(p*len(ids))-1]*1000)
                                     for p in (.5,.95,1)], "s", round(time.perf_counter()-t,2), flush=True)
        await ronda("Alta simultánea", True)
        await ronda("Lista simultánea", False)
        await ronda("Lista espaciada", False, .6)


def ejecutar():
    if not Path("backend/esquema.sql").exists():
        raise RuntimeError("Ejecutar desde msound-app")
    env = {k:v for k,v in os.environ.items() if not k.startswith(("MSOUND_", "PG"))}
    with tempfile.TemporaryDirectory(prefix="msound-carga-") as carpeta:
        ruta = Path(carpeta)
        clave = secrets.token_hex(24)
        pw = ruta / "pw"
        pw.write_text(clave, encoding="ascii")
        pg = str(ruta / "pg")
        p = puerto()
        dsn = f"postgresql://piloto:{clave}@127.0.0.1:{p}/postgres"
        def run(*args):
            subprocess.run(args, check=True, env=env)
        run("initdb", "-D", pg, "-U", "piloto", "-A", "scram-sha-256", "--pwfile", str(pw), "-E", "UTF8", "--locale=C")
        run("pg_ctl", "-D", pg, "-l", str(ruta / "log"), "-o", f"-p {p} -h 127.0.0.1 -c max_connections=80 -c shared_buffers=32MB", "-w", "start")
        try:
            env["MSOUND_TEST_DATABASE_URL"] = dsn
            pruebas = subprocess.run([sys.executable, "-X", "utf8", "-m", "unittest", "backend.test_api"], env=env)
            sesiones = [secrets.token_hex(32) for _ in range(100)]
            ids = [str(uuid.uuid4()) for _ in sesiones]
            with psycopg.connect(dsn) as db:
                db.execute(Path("backend/esquema.sql").read_text("utf8"))
                for i, token in enumerate(sesiones):
                    uid = uuid.uuid4()
                    db.execute("INSERT INTO msound_usuarios VALUES (%s,%s,true,'infinity')", (uid, secrets.token_bytes(32)))
                    db.execute("INSERT INTO msound_cuentas (id,nombre,sal,clave) VALUES (%s,%s,%s,%s)",
                               (uid, "piloto"+str(i), secrets.token_bytes(16), secrets.token_bytes(32)))
                    db.execute("INSERT INTO msound_sesiones VALUES (%s,%s,now()+interval '10 minutes')",
                               (hashlib.sha256(token.encode()).digest(), uid))
            env["MSOUND_DATABASE_URL"] = dsn
            for k in list(os.environ):
                if k.startswith("MSOUND_"):
                    del os.environ[k]
            os.environ["MSOUND_DATABASE_URL"] = dsn
            asyncio.run(medir(sesiones, ids))
            with psycopg.connect(dsn) as db:
                print("Planos nuevos y propietarios", db.execute("SELECT count(*), count(distinct propietario) FROM msound_planos WHERE plano_id=ANY(%s::uuid[])",(ids,)).fetchone())
            pruebas.check_returncode()
        finally:
            run("pg_ctl", "-D", pg, "-m", "fast", "-w", "stop")


if __name__ == "__main__":
    ejecutar()
