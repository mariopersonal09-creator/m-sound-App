CREATE TABLE IF NOT EXISTS msound_usuarios (
    id uuid PRIMARY KEY,
    huella bytea UNIQUE NOT NULL,
    puede_editar boolean NOT NULL DEFAULT false,
    vigente_hasta timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS msound_equipos (
    miembro uuid PRIMARY KEY REFERENCES msound_usuarios(id),
    propietario uuid NOT NULL REFERENCES msound_usuarios(id),
    CHECK (miembro <> propietario)
);

CREATE TABLE IF NOT EXISTS msound_proyectos (
    propietario uuid NOT NULL REFERENCES msound_usuarios(id),
    escenario_id text NOT NULL,
    revision bigint NOT NULL CHECK (revision > 0),
    contenido jsonb NOT NULL,
    actualizado timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (propietario, escenario_id)
);

CREATE TABLE IF NOT EXISTS msound_cuentas (
    id uuid PRIMARY KEY REFERENCES msound_usuarios(id),
    nombre text UNIQUE NOT NULL,
    sal bytea NOT NULL,
    clave bytea NOT NULL,
    creada timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE msound_cuentas ADD COLUMN IF NOT EXISTS nombre_completo text;
CREATE TABLE IF NOT EXISTS msound_sesiones (
    huella bytea PRIMARY KEY,
    cuenta uuid NOT NULL REFERENCES msound_cuentas(id),
    vence timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS msound_planos (
    propietario uuid NOT NULL REFERENCES msound_usuarios(id),
    plano_id uuid NOT NULL,
    revision bigint NOT NULL CHECK (revision > 0),
    nombre text NOT NULL,
    contenido jsonb NOT NULL,
    actualizado timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (propietario, plano_id)
);
CREATE TABLE IF NOT EXISTS msound_correos (
    cuenta uuid PRIMARY KEY REFERENCES msound_cuentas(id),
    correo text NOT NULL
);
CREATE INDEX IF NOT EXISTS msound_correos_correo ON msound_correos (correo);
CREATE TABLE IF NOT EXISTS msound_recuperaciones (
    huella bytea PRIMARY KEY,
    cuenta uuid NOT NULL REFERENCES msound_cuentas(id),
    vence timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS msound_intentos (
    huella bytea PRIMARY KEY,
    fallos integer NOT NULL,
    ultimo timestamptz NOT NULL
);
