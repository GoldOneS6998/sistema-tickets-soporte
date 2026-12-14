const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const bcrypt = require("bcryptjs");

const db = new DatabaseSync(":memory:");
db.exec(fs.readFileSync(path.join(__dirname, "../../database/schema.sql"), "utf8"));

function seed(password, { showcase = false } = {}) {
  const account = db.prepare(
    "INSERT INTO departamentos (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)"
  );
  const hash = bcrypt.hashSync(password, 10);
  account.run("Soporte TI", "ti@example.test", hash, "ADMIN_TI");
  account.run("Biblioteca", "biblioteca@example.test", hash, "DEPARTAMENTO");
  account.run("Servicios escolares", "servicios@example.test", hash, "DEPARTAMENTO");
  const create = db.prepare(`INSERT INTO tickets
    (departamento_id, asunto, descripcion, tipo, prioridad_usuario, prioridad, sistema_afectado)
    VALUES (?, ?, ?, 'Problema Técnico', ?, ?, ?)`);
  create.run(2, "Sin conexión al catálogo", "El buscador se queda cargando en los equipos de consulta.", "Alta", "Alta", "Catálogo");
  create.run(3, "Impresora sin conexión", "No aparecen las impresoras al generar constancias.", "Media", "Media", "Impresión");
  if (showcase) {
    account.run("Laboratorios", "lab@example.test", hash, "DEPARTAMENTO");
    account.run("Dirección", "direccion@example.test", hash, "DEPARTAMENTO");
    account.run("Docencia", "docencia@example.test", hash, "DEPARTAMENTO");
    const examples = [
      [4, "Proyector de la sala B sin señal", "El proyector detecta la entrada pero no muestra la imagen.", "Alta", "Audiovisuales"],
      [6, "Recuperar acceso al aula virtual", "La sesión expira al abrir las actividades del curso.", "Media", "Aula virtual"],
      [5, "Actualizar el directorio interno", "Faltan dos extensiones nuevas en el directorio.", "Baja", "Intranet"],
      [2, "Revisar permisos de la hemeroteca", "Los nuevos usuarios no pueden consultar los archivos.", "Media", "Hemeroteca"],
      [3, "Error al exportar el reporte de becas", "La aplicación no genera el documento de cierre.", "Alta", "Becas"],
      [6, "Configurar correo en un equipo nuevo", "Solicito apoyo para configurar el correo institucional.", "Baja", "Correo"],
      [4, "Conectar impresora del laboratorio", "El equipo nuevo necesita acceso a la impresora.", "Baja", "Impresión"],
      [5, "Calendario de salas actualizado", "Se necesita actualizar la reserva de espacios.", "Media", "Calendario"],
    ];
    for (const [dept, subject, description, priority, system] of examples) {
      create.run(dept, subject, description, priority, priority, system);
    }
    db.exec(`
      UPDATE tickets SET fecha_creacion = datetime('now', '-' || (id * 18) || ' minutes');
      UPDATE tickets SET urgencia_detectada = 1 WHERE id IN (1, 7);
      UPDATE tickets SET estado = 'En proceso' WHERE id IN (1, 2, 4);
      UPDATE tickets SET estado = 'Cerrado', fecha_cierre = CURRENT_TIMESTAMP WHERE id IN (9, 10);
      INSERT INTO historial_estados (ticket_id, estado_anterior, estado_nuevo, cambiado_por)
        SELECT id, 'Abierto', estado, 'Soporte TI' FROM tickets WHERE estado <> 'Abierto';
      INSERT INTO respuestas (ticket_id, autor, contenido, es_respuesta_ti) VALUES
        (1, 'TI', '¿Les ocurre también en los equipos del mostrador?', 1),
        (1, 'Departamento', 'Sí, desde el inicio del turno. El resto de los servicios funciona.', 0);
    `);
  }
}

// Adapta los resultados de SQLite al contrato de mysql2 que usan las rutas.
async function execute(sql, params = []) {
  const statement = db.prepare(sql);
  const values = params.map(value => value instanceof Date ? value.toISOString() : value);
  if (/^\s*SELECT/i.test(sql)) {
    const rows = statement.all(...values);
    for (const row of rows) {
      for (const key of Object.keys(row)) {
        if (key.startsWith("fecha_") && /^\d{4}-\d\d-\d\d /.test(row[key])) {
          row[key] = row[key].replace(" ", "T") + "Z";
        }
      }
    }
    return [rows];
  }
  const result = statement.run(...values);
  return [{ insertId: result.lastInsertRowid, affectedRows: result.changes }];
}

// SQLite usa una conexión en memoria. Ninguna consulta externa puede
// intercalarse mientras una transacción está suspendida en un await.
let queue = Promise.resolve();
function enqueue(work) {
  const task = queue.then(work);
  queue = task.catch(() => {});
  return task;
}

function transaction(work) {
  return enqueue(async () => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const value = await work({ query: execute }, "");
      db.exec("COMMIT");
      return value;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  });
}

module.exports = { seed, query: (...args) => enqueue(() => execute(...args)), transaction };
