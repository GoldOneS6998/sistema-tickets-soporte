const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");
const { io } = require("socket.io-client");

process.env.DEMO_LOCAL = "1";
process.env.JWT_SECRET = randomUUID();
process.env.OPENROUTER_API_KEY = "";
const server = require("../src/app");
const db = require("../src/config/db");
const password = randomUUID();
let origin, biblioteca, servicios, ti;

async function request(path, cookie, method = "GET", body, status = 200) {
  const res = await fetch(origin + "/api" + path, {
    method,
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify(body),
  });
  assert.equal(res.status, status, method + " " + path);
  return res.json();
}

async function login(user) {
  const res = await fetch(origin + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: user + "@example.test", password }),
  });
  assert.equal(res.status, 200);
  return res.headers.get("set-cookie").split(";")[0];
}

before(async () => {
  db.seed(password);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  origin = "http://127.0.0.1:" + server.address().port;
  biblioteca = await login("biblioteca");
  servicios = await login("servicios");
  ti = await login("ti");
});
after(() => server.close());

const data = {
  asunto: "Falta una conexión",
  descripcion: "La sala de lectura no tiene red.",
  tipo: "Problema Técnico",
  prioridad_usuario: "Media",
};
const create = () => request("/usuario/tickets", biblioteca, "POST", data, 201);

test("La API separa sesiones, roles y propietarios", async () => {
  assert.equal((await request("/auth/me", ti)).rol, "ADMIN_TI");
  await request("/tickets", "", "GET", undefined, 401);
  await request("/tickets", biblioteca, "GET", undefined, 403);
  await request("/usuario/mis-tickets", ti, "GET", undefined, 403);
  await request("/usuario/tickets/1", servicios, "GET", undefined, 404);
  await request("/usuario/tickets/1/responder", servicios, "POST", { contenido: "Hola" }, 404);
  assert.ok((await request("/usuario/mis-tickets", biblioteca)).every(t => t.departamento_id === 2));
});

test("Los formularios rechazan entradas vacías, fuera de rango o de tipo incorrecto", async () => {
  await request("/auth/login", "", "POST", {}, 400);
  for (const patch of [{ asunto: " " }, { tipo: 1 }, { prioridad_usuario: "Otra" }, { asunto: "x".repeat(201) }]) {
    await request("/usuario/tickets", biblioteca, "POST", { ...data, ...patch }, 400);
  }
  await request("/tickets/1/responder", ti, "POST", { contenido: [] }, 400);
  await request("/tickets/1/estado", ti, "PATCH", { estado: "Inexistente" }, 400);
});

test("Una incidencia conserva su prioridad y registra respuestas y cambios de estado", async () => {
  const { ticketId, prioridad_final } = await create();
  assert.equal(prioridad_final, "Media");
  const propio = "/usuario/tickets/" + ticketId;
  const admin = "/tickets/" + ticketId;
  assert.equal((await request(propio, biblioteca)).ticket.asunto, data.asunto);
  await request(admin, ti, "DELETE", undefined, 400);
  await request(admin + "/estado", ti, "PATCH", { estado: "En proceso" });
  await request(admin + "/responder", ti, "POST", { contenido: "Revisando la sala" });
  await request(propio + "/responder", biblioteca, "POST", { contenido: "Gracias" });
  const { respuestas } = await request(admin, ti);
  assert.equal(respuestas.length, 2);
  await request("/tickets/respuestas/" + respuestas[1].id, ti, "DELETE");
  assert.equal((await request(propio, biblioteca)).respuestas.length, 1);
  await request(admin + "/estado", ti, "PATCH", { estado: "Cerrado" });
  const history = await request(admin + "/historial", ti);
  assert.deepEqual(history.map(h => h.estado_nuevo), ["En proceso", "Cerrado"]);
  assert.equal(history[0].cambiado_por, "Soporte TI");
  await request(propio + "/responder", biblioteca, "POST", { contenido: "Otra" }, 400);
  await request(admin, ti, "DELETE");
  await request(propio, biblioteca, "GET", undefined, 404);
  const [rows] = await db.query("SELECT id FROM historial_estados WHERE ticket_id = ?", [ticketId]);
  assert.equal(rows.length, 0);
});

test("Si falla el historial, el cambio de estado se revierte", async t => {
  const log = t.mock.method(console, "error", () => {});
  const { ticketId } = await create();
  const path = "/tickets/" + ticketId;
  await db.query(`CREATE TRIGGER prueba_fallo BEFORE INSERT ON historial_estados
    BEGIN SELECT RAISE(ABORT, 'Fallo simulado en base de pruebas'); END`);
  try {
    await request(path + "/estado", ti, "PATCH", { estado: "Cerrado" }, 500);
    assert.equal(log.mock.callCount(), 1);
    const { ticket } = await request(path, ti);
    assert.equal(ticket.estado, "Abierto");
    assert.equal(ticket.fecha_cierre, null);
    assert.deepEqual(await request(path + "/historial", ti), []);
  } finally {
    await db.query("DROP TRIGGER prueba_fallo");
  }
});

test("Dos cierres simultáneos generan una sola entrada y reabrir limpia la fecha", async () => {
  const { ticketId } = await create();
  const path = "/tickets/" + ticketId;
  const close = () => fetch(origin + "/api" + path + "/estado", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", cookie: ti },
    body: JSON.stringify({ estado: "Cerrado" }),
  });
  const results = await Promise.all([close(), close()]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 400]);
  assert.equal((await request(path + "/historial", ti)).length, 1);
  assert.ok((await request("/tickets/cerrados", ti)).some(t => t.id === ticketId));
  await request(path + "/estado", ti, "PATCH", { estado: "Abierto" });
  assert.equal((await request(path, ti)).ticket.fecha_cierre, null);
});

test("Socket.IO reserva la conversación a TI y al departamento dueño", { timeout: 8000 }, async t => {
  const connect = async cookie => {
    const socket = io(origin, { extraHeaders: { cookie }, reconnection: false });
    t.after(() => socket.disconnect());
    await once(socket, "connect", { signal: AbortSignal.timeout(3000) });
    return socket;
  };
  const client = await connect(biblioteca);
  const other = await connect(servicios);
  const agent = await connect(ti);
  assert.equal(await other.timeout(2000).emitWithAck("joinTicket", 1), false);
  assert.equal(await agent.timeout(2000).emitWithAck("joinTicket", 1), true);
  assert.equal(await client.timeout(2000).emitWithAck("joinTicket", 1), true);
  const received = once(client, "nuevaRespuesta", { signal: AbortSignal.timeout(3000) });
  await request("/tickets/1/responder", ti, "POST", { contenido: "Mensaje de prueba" });
  const [reply] = await received;
  assert.equal(reply.contenido, "Mensaje de prueba");
  assert.equal(reply.ticket_id, 1);
});
