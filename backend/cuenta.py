"""Alta local de acceso a proyectos en una base administrada por el operador."""
import argparse
import os
import secrets
from hashlib import sha256
from pathlib import Path
from uuid import UUID, uuid4

import psycopg


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dias", type=int, required=True)
    parser.add_argument("--editar", action="store_true")
    parser.add_argument("--equipo", type=UUID, help="UUID del titular para compartir sus proyectos")
    args = parser.parse_args()
    if args.dias < 1 or not os.getenv("MSOUND_DATABASE_URL"):
        parser.error("Configura MSOUND_DATABASE_URL y una vigencia positiva en días.")
    clave = secrets.token_urlsafe(32)
    usuario = uuid4()
    with psycopg.connect(os.environ["MSOUND_DATABASE_URL"]) as db:
        db.execute(Path(__file__).with_name("esquema.sql").read_text("utf8"))
        db.execute(
            """INSERT INTO msound_usuarios (id, huella, puede_editar, vigente_hasta)
               VALUES (%s, %s, %s, now() + %s * interval '1 day')""",
            (usuario, sha256(clave.encode()).digest(), args.editar, args.dias),
        )
        if args.equipo:
            creado = db.execute(
                """INSERT INTO msound_equipos (miembro, propietario)
                   SELECT %s, u.id FROM msound_usuarios u
                   WHERE u.id=%s AND u.vigente_hasta > now() AND u.puede_editar
                   AND NOT EXISTS (SELECT 1 FROM msound_equipos WHERE miembro=u.id)""",
                (usuario, args.equipo),
            )
            if not creado.rowcount:
                parser.error("Se requiere un titular activo con permiso de edición.")
    print("Identificador", usuario)
    print("Clave de acceso (se muestra una vez)", clave)


if __name__ == "__main__":
    main()
