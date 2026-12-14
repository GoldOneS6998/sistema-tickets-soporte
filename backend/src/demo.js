const { randomBytes } = require("node:crypto");

process.env.DEMO_LOCAL = "1";
process.env.JWT_SECRET = randomBytes(32).toString("hex");
process.env.OPENROUTER_API_KEY = "";
const password = randomBytes(12).toString("base64url");
require("./config/db").seed(password, { showcase: true });
const server = require("./app");

server.listen(3001, "localhost", () => {
  console.log("Interfaz en http://localhost:3000 · los datos se borran al salir.");
  console.log("TI: ti@example.test | Departamentos: biblioteca@example.test y servicios@example.test");
  console.log("Contraseña temporal para estas cuentas:", password);
});

module.exports = server;
