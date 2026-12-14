export const pageSize = 8;

export function summary(tickets) {
  return {
    all: tickets.length,
    open: tickets.filter(t => t.estado === "Abierto").length,
    ongoing: tickets.filter(t => t.estado === "En proceso").length,
    urgent: tickets.filter(t => t.urgencia_detectada).length,
  };
}

function normalize(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function visibleTickets(tickets, { query, group, priority, sort }) {
  const folio = /^#(\d+)$/.exec(query.trim());
  const phrase = normalize(query.trim().replace(/^#0*/, ""));
  const result = tickets.filter(t => {
    if (group === "urgent" && !t.urgencia_detectada) return false;
    if (group === "open" && t.estado !== "Abierto") return false;
    if (group === "ongoing" && t.estado !== "En proceso") return false;
    if (priority && t.prioridad !== priority) return false;
    if (folio) return t.id === Number(folio[1]);
    return normalize([t.id, t.asunto, t.departamento, t.sistema_afectado, t.tipo].join(" ")).includes(phrase);
  });

  if (sort === "recent") {
    result.sort((a, b) => Date.parse(b.fecha_creacion) - Date.parse(a.fecha_creacion) || b.id - a.id);
  }
  return result;
}
