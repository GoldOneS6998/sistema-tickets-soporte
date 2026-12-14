const db = require("../config/db");
const { analizarTicket } = require("../utils/analizadorIA");

const ticketFields = `
  SELECT t.*, d.nombre AS departamento
  FROM tickets t JOIN departamentos d ON d.id = t.departamento_id`;
const priorities = ["Alta", "Media", "Baja"];

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function field(value, max, label, optional = false) {
  if (optional && (value == null || value === "")) return null;
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) {
    fail(400, "Revisa el campo " + label);
  }
  return value.trim();
}

async function getTicket(conn, id, user, lock = "") {
  const admin = user.rol === "ADMIN_TI";
  const where = admin ? "t.id = ?" : "t.id = ? AND t.departamento_id = ?";
  const [[ticket]] = await conn.query(
    ticketFields + " WHERE " + where + lock,
    admin ? [id] : [id, user.id]
  );
  if (!ticket) fail(404, "Ticket no encontrado");
  return ticket;
}

function audience(req, ticket) {
  return req.app.get("io").to("admin").to("departamento:" + ticket.departamento_id);
}

exports.list = async (req, res) => {
  const admin = req.usuario.rol === "ADMIN_TI";
  const closed = admin && req.path.replace(/\/$/, "") === "/cerrados";
  const condition = admin
    ? (closed ? "t.estado = 'Cerrado'" : "t.estado IN ('Abierto', 'En proceso')")
    : "t.departamento_id = ?";
  const order = closed ? "t.fecha_cierre DESC" : `t.urgencia_detectada DESC,
    CASE t.prioridad WHEN 'Alta' THEN 1 WHEN 'Media' THEN 2 ELSE 3 END,
    t.fecha_creacion DESC`;
  const [tickets] = await db.query(
    ticketFields + " WHERE " + condition + " ORDER BY " + order + ", t.id DESC",
    admin ? [] : [req.usuario.id]
  );
  res.json(tickets);
};

exports.detail = async (req, res) => {
  const ticket = await getTicket(db, req.params.id, req.usuario);
  const [respuestas] = await db.query(
    `SELECT id, autor, contenido, es_respuesta_ti, fecha_respuesta
     FROM respuestas WHERE ticket_id = ? ORDER BY fecha_respuesta, id`, [ticket.id]
  );
  res.json({ ticket, respuestas });
};

exports.create = async (req, res) => {
  const body = req.body || {};
  const input = {
    asunto: field(body.asunto, 200, "asunto"),
    descripcion: field(body.descripcion, 8000, "descripción"),
    tipo: field(body.tipo, 100, "tipo"),
    sistema_afectado: field(body.sistema_afectado, 150, "sistema afectado", true),
    prioridad_usuario: body.prioridad_usuario,
  };
  if (!priorities.includes(input.prioridad_usuario)) fail(400, "Prioridad inválida");

  // La llamada externa queda fuera de la transacción para no retener una conexión.
  let analysis = null;
  if (process.env.OPENROUTER_API_KEY && process.env.DEMO_LOCAL !== "1") {
    try {
      analysis = await analizarTicket(input);
    } catch {
      console.warn("No se pudo clasificar el ticket. Se conserva la prioridad declarada.");
    }
  }
  const priority = analysis?.prioridadSugerida ?? input.prioridad_usuario;
  const urgent = analysis?.urgenciaDetectada ? 1 : 0;
  const ticket = await db.transaction(async (conn) => {
    const [result] = await conn.query(
      `INSERT INTO tickets (departamento_id, asunto, descripcion, tipo, prioridad_usuario,
        prioridad, sistema_afectado, urgencia_detectada) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.usuario.id, input.asunto, input.descripcion, input.tipo, input.prioridad_usuario,
        priority, input.sistema_afectado, urgent]
    );
    if (analysis) {
      await conn.query(
        `INSERT INTO log_ia (ticket_id, tipo_sugerido, prioridad_sugerida,
          urgencia_detectada, palabras_clave) VALUES (?, ?, ?, ?, ?)`,
        [result.insertId, analysis.tipo_sugerido, priority, urgent, analysis.palabrasClave]
      );
    }
    return getTicket(conn, result.insertId, req.usuario);
  });
  audience(req, ticket).emit("nuevoTicket", ticket);
  res.status(201).json({
    message: "Ticket creado correctamente",
    ticketId: ticket.id,
    prioridad_original: input.prioridad_usuario,
    prioridad_final: priority,
    urgencia_detectada: Boolean(urgent),
    analisis_ia: analysis && {
      tipo_sugerido: analysis.tipo_sugerido,
      prioridad_sugerida: priority,
      urgencia_detectada: Boolean(urgent),
      palabras_clave: analysis.palabrasClave,
    },
  });
};

exports.updateEstado = async (req, res) => {
  const estado = req.body?.estado;
  if (!["Abierto", "En proceso", "Cerrado"].includes(estado)) fail(400, "Estado inválido");
  const ticket = await db.transaction(async (conn, lock) => {
    const current = await getTicket(conn, req.params.id, req.usuario, lock);
    if (current.estado === estado) fail(400, "El ticket ya tiene ese estado");
    await conn.query("UPDATE tickets SET estado = ?, fecha_cierre = ? WHERE id = ?",
      [estado, estado === "Cerrado" ? new Date() : null, current.id]);
    await conn.query(
      `INSERT INTO historial_estados (ticket_id, estado_anterior, estado_nuevo, cambiado_por)
       VALUES (?, ?, ?, ?)`, [current.id, current.estado, estado, req.usuario.nombre]
    );
    return getTicket(conn, current.id, req.usuario);
  });
  req.app.get("io").to(String(ticket.id)).emit("estadoActualizado", {
    ticketId: String(ticket.id), nuevoEstado: estado, fechaCierre: ticket.fecha_cierre,
  });
  audience(req, ticket).emit("ticketActualizadoGlobal", ticket);
  res.json({ message: "Estado actualizado correctamente" });
};

exports.reply = async (req, res) => {
  const contenido = field(req.body?.contenido, 8000, "respuesta");
  const admin = req.usuario.rol === "ADMIN_TI";
  const reply = await db.transaction(async (conn, lock) => {
    const ticket = await getTicket(conn, req.params.id, req.usuario, lock);
    if (ticket.estado === "Cerrado") fail(400, "No se puede responder un ticket cerrado");
    const [result] = await conn.query(
      "INSERT INTO respuestas (ticket_id, autor, contenido, es_respuesta_ti) VALUES (?, ?, ?, ?)",
      [ticket.id, admin ? "TI" : "Departamento", contenido, admin ? 1 : 0]
    );
    const [[row]] = await conn.query("SELECT * FROM respuestas WHERE id = ?", [result.insertId]);
    return row;
  });
  req.app.get("io").to(String(reply.ticket_id)).emit("nuevaRespuesta", reply);
  res.json({ message: "Respuesta enviada correctamente" });
};

exports.history = async (req, res) => {
  const ticket = await getTicket(db, req.params.id, req.usuario);
  const [history] = await db.query(
    `SELECT estado_anterior, estado_nuevo, cambiado_por, fecha_cambio
     FROM historial_estados WHERE ticket_id = ? ORDER BY fecha_cambio, id`, [ticket.id]
  );
  res.json(history);
};

exports.removeClosed = async (req, res) => {
  const ticket = await db.transaction(async (conn, lock) => {
    const current = await getTicket(conn, req.params.id, req.usuario, lock);
    if (current.estado !== "Cerrado") fail(400, "Solo se pueden eliminar tickets cerrados");
    await conn.query("DELETE FROM tickets WHERE id = ?", [current.id]);
    return current;
  });
  audience(req, ticket).emit("ticketEliminado", ticket.id);
  res.json({ message: "Ticket eliminado correctamente" });
};

exports.clearClosed = async (req, res) => {
  const [result] = await db.query("DELETE FROM tickets WHERE estado = 'Cerrado'");
  req.app.get("io").emit("ticketsCerradosVaciados");
  res.json({ message: result.affectedRows + " tickets cerrados eliminados" });
};

exports.removeReply = async (req, res) => {
  const [[reply]] = await db.query("SELECT ticket_id FROM respuestas WHERE id = ?", [req.params.id]);
  if (!reply) fail(404, "Respuesta no encontrada");
  await db.query("DELETE FROM respuestas WHERE id = ?", [req.params.id]);
  req.app.get("io").to(String(reply.ticket_id)).emit("respuestaEliminada", Number(req.params.id));
  res.json({ message: "Respuesta eliminada correctamente" });
};
