if (process.env.DEMO_LOCAL !== "1") require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const http = require("node:http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const pool = require("./config/db");

if (!process.env.JWT_SECRET) throw new Error("Configura JWT_SECRET en backend/.env o usa npm run demo.");

const app = express();
const corsOptions = { origin: "http://localhost:3000", credentials: true };
app.use(cors(corsOptions));
app.disable("x-powered-by");
app.use(express.json());
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use(cookieParser());

const server = http.createServer(app);
const io = new Server(server, { cors: corsOptions });
app.set("io", io);
io.engine.use(cookieParser());
io.use((socket, next) => {
  try {
    socket.data.usuario = jwt.verify(socket.request.cookies.token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error("Sesión inválida"));
  }
});

io.on("connection", (socket) => {
  const { rol, id, exp } = socket.data.usuario;
  socket.join(rol === "ADMIN_TI" ? "admin" : "departamento:" + id);
  const timeout = setTimeout(() => socket.disconnect(true), exp * 1000 - Date.now());
  socket.on("disconnect", () => clearTimeout(timeout));
  socket.on("leaveTicket", () => {
    socket.data.solicitud = null;
    if (socket.data.ticket) socket.leave(socket.data.ticket);
  });
  socket.on("joinTicket", async (ticketId, acknowledge) => {
    const reply = typeof acknowledge === "function" ? acknowledge : () => {};
    const room = String(ticketId);
    if (!/^[1-9]\d*$/.test(room)) return reply(false);
    socket.data.solicitud = room;
    try {
      const [[ticket]] = await pool.query("SELECT departamento_id FROM tickets WHERE id = ?", [room]);
      if (!ticket || (rol !== "ADMIN_TI" && ticket.departamento_id !== id)) return reply(false);
      if (!socket.connected || socket.data.solicitud !== room) return reply(false);
      if (socket.data.ticket) socket.leave(socket.data.ticket);
      socket.data.ticket = room;
      socket.join(room);
      reply(true);
    } catch {
      reply(false);
    }
  });
});

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/tickets", require("./routes/ticketsRoutes"));
app.use("/api/usuario", require("./routes/usuarioRutas"));
app.get("/", (req, res) => res.json({ servicio: "Tickets de soporte", estado: "activo" }));

app.use((_req, res) => res.status(404).json({ message: "Ruta no encontrada" }));
app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === "entity.parse.failed") return res.status(400).json({ message: "JSON inválido" });
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ message: error.message });
  }
  console.error("Fallo en la API", error.code ?? error.name);
  res.status(500).json({ message: "No se pudo completar la operación" });
});

if (require.main === module) {
  const port = process.env.PORT || 3001;
  server.listen(port, () => console.log("API en http://localhost:" + port));
}

module.exports = server;
