const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");

process.env.DEMO_LOCAL = "1";
process.env.JWT_SECRET = randomUUID();
process.env.OPENROUTER_API_KEY = "";
const server = require("../src/app");
const password = randomUUID();
require("../src/config/db").seed(password);

test("El departamento registra una incidencia y TI la atiende", async (t) => {
  server.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port + "/api";

  async function request(path, cookie, method = "GET", body, status = 200) {
    const res = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", cookie },
      body: JSON.stringify(body),
    });
    assert.equal(res.status, status, method + " " + path);
    return res.json();
  }

  async function login(user) {
    const res = await fetch(base + "/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user + "@example.test", password }),
    });
    assert.equal(res.status, 200);
    return res.headers.get("set-cookie").split(";")[0];
  }

  const biblioteca = await login("biblioteca");
  const servicios = await login("servicios");
  const ti = await login("ti");
  assert.equal((await request("/auth/me", ti)).rol, "ADMIN_TI");
  await request("/tickets", "", "GET", undefined, 401);
  await request("/tickets", biblioteca, "GET", undefined, 403);
  const datos = {
    asunto: "Falta una conexión",
    descripcion: "La sala de lectura no tiene red.",
    tipo: "Problema Técnico",
    prioridad_usuario: "Media",
  };
  const { ticketId, prioridad_final } = await request("/usuario/tickets", biblioteca, "POST", datos, 201);
  assert.equal(prioridad_final, "Media");
  const propio = "/usuario/tickets/" + ticketId;
  const admin = "/tickets/" + ticketId;
  await request(propio, servicios, "GET", undefined, 404);
  assert.equal((await request(propio, biblioteca)).ticket.asunto, datos.asunto);
  await request(admin + "/estado", ti, "PATCH", { estado: "En proceso" });
  await request(admin + "/responder", ti, "POST", { contenido: "Revisando la sala" });
  await request(propio + "/responder", biblioteca, "POST", { contenido: "Gracias" });
  assert.equal((await request(admin, ti)).respuestas.length, 2);
  await request(admin + "/estado", ti, "PATCH", { estado: "Cerrado" });
  assert.equal((await request(admin + "/historial", ti)).length, 2);
  await request(propio + "/responder", biblioteca, "POST", { contenido: "Otra" }, 400);
  await request(admin, ti, "DELETE");
  await request(propio, biblioteca, "GET", undefined, 404);
});
