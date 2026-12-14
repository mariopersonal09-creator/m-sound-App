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
