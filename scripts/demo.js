const { spawn } = require("node:child_process");
const { existsSync } = require("node:fs");
const { resolve } = require("node:path");

const root = resolve(__dirname, "..");
const next = resolve(root, "frontend/node_modules/next/dist/bin/next");
if (!existsSync(next) || !existsSync(resolve(root, "backend/node_modules/express"))) {
  console.error("Primero ejecuta npm run setup en la raíz del repositorio.");
  process.exit(1);
}

const api = require("../backend/src/demo");
const web = spawn(process.execPath, [next, "dev", "--hostname", "localhost", "--port", "3000"], {
  cwd: resolve(root, "frontend"),
  stdio: "inherit",
  windowsHide: true,
});

function stop() {
  if (web.exitCode === null && !web.killed) web.kill();
  api.close();
  api.closeAllConnections();
  setTimeout(() => process.exit(process.exitCode || 0), 1500).unref();
}

process.once("SIGINT", stop);
process.once("SIGTERM", stop);
api.on("error", error => {
  console.error("No se pudo iniciar la API", error.code);
  process.exitCode = 1;
  stop();
});
web.once("exit", code => {
  if (code && !web.killed) process.exitCode = code;
  stop();
});
