import { test } from "node:test";
import assert from "node:assert/strict";
import { summary, visibleTickets } from "../src/lib/inbox.mjs";

const list = [
  { id: 12, asunto: "Catálogo", departamento: "Biblioteca", prioridad: "Alta", urgencia_detectada: 1, estado: "En proceso", fecha_creacion: "2026-12-01" },
  { id: 13, asunto: "Impresora", departamento: "Dirección", prioridad: "Baja", urgencia_detectada: 0, estado: "Abierto", fecha_creacion: "2026-12-02" },
];
const filters = { query: "", group: "all", priority: "", sort: "priority" };
const results = patch => visibleTickets(list, { ...filters, ...patch }).map(t => t.id);

test("La búsqueda admite folios con ceros, acentos y departamentos", () => {
  assert.deepEqual(results({ query: "#0012" }), [12]);
  assert.deepEqual(results({ query: "#1" }), []);
  assert.deepEqual(results({ query: "catalogo" }), [12]);
  assert.deepEqual(results({ query: "DIRECCION" }), [13]);
});

test("Los indicadores y los filtros reflejan la misma bandeja", () => {
  assert.deepEqual(summary(list), { all: 2, open: 1, ongoing: 1, urgent: 1 });
  assert.deepEqual(results({ group: "open" }), [13]);
  assert.deepEqual(results({ group: "ongoing", priority: "Alta" }), [12]);
  assert.deepEqual(results({ group: "urgent", priority: "Baja" }), []);
});

test("Ordenar por fecha conserva el orden original de prioridad", () => {
  assert.deepEqual(results({ sort: "recent" }), [13, 12]);
  assert.deepEqual(results({}), [12, 13]);
});
