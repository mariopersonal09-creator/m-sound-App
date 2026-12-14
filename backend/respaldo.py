"""Copias lógicas de M Sound. Solo se restaura en un almacén vacío."""
import argparse
import os
from datetime import datetime, timezone
from pathlib import Path
from tempfile import NamedTemporaryFile
from uuid import uuid4
from zipfile import ZIP_DEFLATED, ZipFile

import psycopg
from psycopg import sql

ANTERIORES = ("msound_usuarios", "msound_equipos", "msound_proyectos")
TABLAS = (*ANTERIORES, "msound_cuentas", "msound_planos")
VERSION = b"msound-pg-2"


def comprobar(archivo):
    with ZipFile(archivo) as copia:
        version = copia.read("version")
        tablas = ANTERIORES if version == b"msound-pg-1" else TABLAS
        if (sorted(copia.namelist()) != sorted(["version", *tablas])
                or version not in (b"msound-pg-1", VERSION) or copia.testzip() is not None):
            raise ValueError("Copia incompleta o incompatible.")


def crear(dsn, carpeta, automatica=False):
    carpeta = Path(carpeta)
    carpeta.mkdir(mode=0o700, parents=True, exist_ok=True)
    fecha = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    prefijo = "auto" if automatica else "manual"
    destino = carpeta / f"{prefijo}-{fecha}-{uuid4().hex}.zip"
    with NamedTemporaryFile(dir=carpeta, delete=False) as tmp:
        temporal = Path(tmp.name)
    try:
        with psycopg.connect(dsn, connect_timeout=5) as db, ZipFile(temporal, "w", ZIP_DEFLATED) as archivo:
            db.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
            db.execute("SET LOCAL TIME ZONE 'UTC'")
            db.execute("SET LOCAL DateStyle = 'ISO'")
            archivo.writestr("version", VERSION)
            for tabla in TABLAS:
                orden = sql.SQL("COPY {} TO STDOUT WITH (ENCODING 'UTF8')").format(sql.Identifier(tabla))
                with db.cursor().copy(orden) as filas, archivo.open(tabla, "w", force_zip64=True) as salida:
                    for fila in filas:
                        salida.write(fila)
        comprobar(temporal)
        temporal.replace(destino)
        if automatica:
            import re
            patron = re.compile(r"auto-\d{8}T\d{12}Z-[0-9a-f]{32}\.zip")
            anteriores = sorted(p for p in carpeta.iterdir() if patron.fullmatch(p.name))
            for vieja in anteriores[:-30]:
                vieja.unlink(missing_ok=True)
        return destino
    finally:
        temporal.unlink(missing_ok=True)


def restaurar(dsn, archivo):
    comprobar(archivo)
    with psycopg.connect(dsn) as db, ZipFile(archivo) as copia:
        db.execute(Path(__file__).with_name("esquema.sql").read_text("utf8"))
        db.execute("LOCK TABLE msound_usuarios, msound_equipos, msound_proyectos, msound_cuentas, msound_planos, msound_sesiones IN ACCESS EXCLUSIVE MODE NOWAIT")
        for tabla in TABLAS:
            if db.execute(sql.SQL("SELECT 1 FROM {} LIMIT 1").format(sql.Identifier(tabla))).fetchone():
                raise ValueError("El destino ya contiene datos. Usa una base vacía.")
        for tabla in (ANTERIORES if copia.read("version") == b"msound-pg-1" else TABLAS):
            orden = sql.SQL("COPY {} FROM STDIN WITH (ENCODING 'UTF8')").format(sql.Identifier(tabla))
            with db.cursor().copy(orden) as filas, copia.open(tabla) as entrada:
                while bloque := entrada.read(65536):
                    filas.write(bloque)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("accion", choices=["crear", "verificar", "restaurar"])
    parser.add_argument("ruta", type=Path)
    args = parser.parse_args()
    if args.accion == "verificar":
        comprobar(args.ruta)
        print("Integridad verificada.")
    elif args.accion == "crear":
        print(crear(os.environ["MSOUND_DATABASE_URL"], args.ruta))
    else:
        restaurar(os.environ["MSOUND_RESTORE_URL"], args.ruta)
        print("Restauración completada.")
