-- Esquema para una base vacía. MySQL aplica las instrucciones entre /*! y */.
CREATE TABLE departamentos (
    id INTEGER /*! AUTO_INCREMENT */ PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(24) NOT NULL CHECK (rol IN ('ADMIN_TI', 'DEPARTAMENTO')),
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE tickets (
    id INTEGER /*! AUTO_INCREMENT */ PRIMARY KEY,
    departamento_id INTEGER NOT NULL,
    asunto VARCHAR(200) NOT NULL,
    descripcion TEXT NOT NULL,
    tipo VARCHAR(100) NOT NULL,
    prioridad_usuario VARCHAR(12) NOT NULL,
    prioridad VARCHAR(12) NOT NULL,
    sistema_afectado VARCHAR(150),
    urgencia_detectada BOOLEAN NOT NULL DEFAULT FALSE,
    estado VARCHAR(20) NOT NULL DEFAULT 'Abierto',
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_cierre DATETIME,
    FOREIGN KEY (departamento_id) REFERENCES departamentos(id)
);

CREATE INDEX tickets_por_departamento ON tickets(departamento_id, estado);

CREATE TABLE respuestas (
    id INTEGER /*! AUTO_INCREMENT */ PRIMARY KEY,
    ticket_id INTEGER NOT NULL,
    autor VARCHAR(120) NOT NULL,
    contenido TEXT NOT NULL,
    es_respuesta_ti BOOLEAN NOT NULL,
    fecha_respuesta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
);

CREATE TABLE historial_estados (
    id INTEGER /*! AUTO_INCREMENT */ PRIMARY KEY,
    ticket_id INTEGER NOT NULL,
    estado_anterior VARCHAR(20) NOT NULL,
    estado_nuevo VARCHAR(20) NOT NULL,
    cambiado_por VARCHAR(120) NOT NULL,
    fecha_cambio DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
);

CREATE TABLE log_ia (
    id INTEGER /*! AUTO_INCREMENT */ PRIMARY KEY,
    ticket_id INTEGER NOT NULL,
    tipo_sugerido VARCHAR(100) NOT NULL,
    prioridad_sugerida VARCHAR(12) NOT NULL,
    urgencia_detectada BOOLEAN NOT NULL,
    palabras_clave VARCHAR(255) NOT NULL,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
);
