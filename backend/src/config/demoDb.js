const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const bcrypt = require("bcryptjs");

const db = new DatabaseSync(":memory:");
db.exec(fs.readFileSync(path.join(__dirname, "../../database/schema.sql"), "utf8"));

function seed(password) {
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
}

// Adapta los resultados de SQLite al contrato de mysql2 que usan las rutas.
async function query(sql, params = []) {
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

module.exports = { seed, query };
