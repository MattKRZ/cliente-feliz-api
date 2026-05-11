-- ============================================================
-- Sistema de Gestión de Selección de Personal - Cliente Feliz
-- Base de datos MySQL
-- ============================================================

CREATE DATABASE IF NOT EXISTS cliente_feliz CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cliente_feliz;

-- Tabla de reclutadores
CREATE TABLE IF NOT EXISTS reclutadores (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    nombre      VARCHAR(100) NOT NULL,
    email       VARCHAR(150) NOT NULL UNIQUE,
    creado_en   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de candidatos
CREATE TABLE IF NOT EXISTS candidatos (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    nombre      VARCHAR(100) NOT NULL,
    email       VARCHAR(150) NOT NULL UNIQUE,
    telefono    VARCHAR(20),
    creado_en   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de ofertas laborales
CREATE TABLE IF NOT EXISTS ofertas_laborales (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    titulo          VARCHAR(200) NOT NULL,
    descripcion     TEXT NOT NULL,
    requisitos      TEXT,
    salario_min     DECIMAL(10,2),
    salario_max     DECIMAL(10,2),
    activa          TINYINT(1) NOT NULL DEFAULT 1,
    reclutador_id   INT NOT NULL,
    creado_en       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_oferta_reclutador FOREIGN KEY (reclutador_id) REFERENCES reclutadores(id)
);

-- Tabla de postulaciones
CREATE TABLE IF NOT EXISTS postulaciones (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    oferta_id       INT NOT NULL,
    candidato_id    INT NOT NULL,
    estado          ENUM(
                        'Postulando',
                        'Revisando',
                        'Entrevista Psicológica',
                        'Entrevista Personal',
                        'Seleccionado',
                        'Descartado'
                    ) NOT NULL DEFAULT 'Postulando',
    creado_en       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_postulacion_oferta    FOREIGN KEY (oferta_id)    REFERENCES ofertas_laborales(id),
    CONSTRAINT fk_postulacion_candidato FOREIGN KEY (candidato_id) REFERENCES candidatos(id),
    CONSTRAINT uq_postulacion           UNIQUE (oferta_id, candidato_id)
);

-- Tabla de historial de estados (comentarios por cambio de estado)
CREATE TABLE IF NOT EXISTS historial_estados (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    postulacion_id  INT NOT NULL,
    estado_anterior ENUM(
                        'Postulando',
                        'Revisando',
                        'Entrevista Psicológica',
                        'Entrevista Personal',
                        'Seleccionado',
                        'Descartado'
                    ),
    estado_nuevo    ENUM(
                        'Postulando',
                        'Revisando',
                        'Entrevista Psicológica',
                        'Entrevista Personal',
                        'Seleccionado',
                        'Descartado'
                    ) NOT NULL,
    comentario      TEXT,
    reclutador_id   INT,
    creado_en       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_historial_postulacion  FOREIGN KEY (postulacion_id) REFERENCES postulaciones(id),
    CONSTRAINT fk_historial_reclutador   FOREIGN KEY (reclutador_id)  REFERENCES reclutadores(id)
);

-- ============================================================
-- Datos de prueba
-- ============================================================
INSERT INTO reclutadores (nombre, email) VALUES
    ('Ana González', 'ana.gonzalez@clientefeliz.cl'),
    ('Carlos Pérez', 'carlos.perez@clientefeliz.cl');

INSERT INTO candidatos (nombre, email, telefono) VALUES
    ('María López', 'maria.lopez@gmail.com', '+56912345678'),
    ('Juan Soto', 'juan.soto@gmail.com', '+56987654321'),
    ('Valentina Rojas', 'valentina.rojas@gmail.com', '+56911223344');

INSERT INTO ofertas_laborales (titulo, descripcion, requisitos, salario_min, salario_max, activa, reclutador_id) VALUES
    ('Ejecutivo de Atención al Cliente', 'Atención telefónica de clientes en turno diurno.', 'Experiencia mínima 6 meses en call center, manejo básico de Excel.', 450000, 600000, 1, 1),
    ('Supervisor de Contact Center', 'Supervisión de equipo de 15 agentes, seguimiento de KPIs.', 'Experiencia 2 años en posición similar, liderazgo de equipos.', 900000, 1200000, 1, 2),
    ('Agente Bilingüe Inglés-Español', 'Atención a clientes internacionales en inglés y español.', 'Inglés nivel avanzado, experiencia en call center.', 700000, 900000, 1, 1);
