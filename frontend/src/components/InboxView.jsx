"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle, ArrowDownWideNarrow, ChevronLeft, ChevronRight, CircleDashed,
  CircleDot, Inbox, Plus, RefreshCw, Search, Trash2, Zap,
} from "lucide-react";
import { api } from "@/services/ticketsService";
import { pageSize, summary, visibleTickets } from "@/lib/inbox.mjs";
import { useResource } from "@/lib/useResource";
import { Priority, Status, Feedback } from "./TicketLabels";

const initial = { query: "", group: "all", priority: "", sort: "priority" };
const metrics = [
  ["all", "Total activos", Inbox, "teal"],
  ["open", "Abiertos", CircleDot, "green"],
  ["ongoing", "En proceso", CircleDashed, "blue"],
  ["urgent", "Urgentes", Zap, "red"],
];
const dateFormat = new Intl.DateTimeFormat("es-MX", {
  day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false,
});

export default function InboxView({ admin = false, closed = false }) {
  const path = admin ? (closed ? "/tickets/cerrados" : "/tickets") : "/usuario/mis-tickets";
  const load = useCallback(async signal => {
    const items = await api(path, { signal });
    return items.filter(ticket => (ticket.estado === "Cerrado") === closed);
  }, [path, closed]);
  const { data, error, refresh } = useResource(load);
  const [filter, setFilter] = useState(initial);
  const [page, setPage] = useState(1);
  const [operationError, setOperationError] = useState("");
  const [clearing, setClearing] = useState(false);

  function change(patch) {
    setFilter({ ...filter, ...patch });
    setPage(1);
  }

  async function clearClosed() {
    if (!window.confirm("¿Eliminar TODOS los tickets cerrados y sus conversaciones? Esta acción es permanente.")) return;
    setClearing(true);
    setOperationError("");
    try {
      await api("/tickets/cerrados/all", { method: "DELETE" });
      await refresh();
    } catch (err) {
      setOperationError(err.message);
    } finally {
      setClearing(false);
    }
  }

  if (error || !data) return <Feedback error={error} retry={refresh} />;
  const counts = summary(data);
  const rows = visibleTickets(data, filter);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages);
  const offset = (current - 1) * pageSize;
  const base = admin ? "/admin" : "/usuario";

  return (
    <>
      <section className="heading">
        <h1>{closed ? "Tickets cerrados" : admin ? "Bandeja de entrada" : "Mis tickets"}</h1>
        {!admin && !closed ? (
          <Link className="primary" href="/usuario/tickets/nuevo"><Plus size={17} />Nuevo ticket</Link>
        ) : (
          <button className="secondary" onClick={refresh}><RefreshCw size={15} />Actualizar</button>
        )}
      </section>
      {!closed && (
        <div className="metrics" role="group" aria-label="Filtrar tickets">
          {metrics.map(([key, label, Icon, color]) => (
            <button key={key} aria-pressed={filter.group === key}
              onClick={() => change({ group: key === filter.group ? "all" : key })}>
              <span className={"tile " + color}><Icon size={20} /></span>
              <span>{label}<strong>{counts[key]}</strong></span>
            </button>
          ))}
        </div>
      )}
      <section className="panel">
        <div className="tools">
          <label className="search">
            <Search size={17} />
            <input type="search" aria-label="Buscar tickets" placeholder={admin ? "Buscar por asunto, ID o departamento" : "Buscar por asunto o ID"}
              value={filter.query} onChange={event => change({ query: event.target.value })} />
          </label>
          <select aria-label="Prioridad" value={filter.priority} onChange={event => change({ priority: event.target.value })}>
            <option value="">Todas las prioridades</option>
            <option>Alta</option><option>Media</option><option>Baja</option>
          </select>
          <label className="sort">
            <ArrowDownWideNarrow size={16} />
            <select aria-label="Orden" value={filter.sort} onChange={event => change({ sort: event.target.value })}>
              <option value="priority">{closed ? "Último cierre" : "Prioridad"}</option>
              <option value="recent">Más recientes</option>
            </select>
          </label>
        </div>
        <div className="grid-row columns" aria-hidden="true">
          <span>Folio</span><span>Asunto</span><span>{admin ? "Departamento" : "Tipo"}</span>
          <span>Prioridad</span><span>Estado</span><span>{closed ? "Cierre" : "Creación"}</span>
        </div>
        <ul className="ticket-list">
          {rows.slice(offset, offset + pageSize).map(ticket => (
            <li key={ticket.id}>
              <Link className="grid-row" href={base + "/tickets/" + ticket.id}>
                <span className="folio">#{String(ticket.id).padStart(4, "0")}</span>
                <span className="subject">
                  {Boolean(ticket.urgencia_detectada) && <Zap size={14} fill="currentColor" aria-label="Urgente" />}
                  <span>{ticket.asunto}</span>
                </span>
                <span className="department">{admin ? ticket.departamento : ticket.tipo}</span>
                <Priority value={ticket.prioridad} />
                <Status value={ticket.estado} />
                <time>{dateFormat.format(new Date(closed ? ticket.fecha_cierre : ticket.fecha_creacion))}</time>
              </Link>
            </li>
          ))}
        </ul>
        {!rows.length && (
          <div className="empty">
            <Inbox size={24} />
            {data.length ? "No hay coincidencias para estos filtros." : "Esta bandeja está vacía."}
            {data.length > 0 && <button className="secondary" onClick={() => change(initial)}>Limpiar filtros</button>}
          </div>
        )}
        <footer className="table-footer">
          <span aria-live="polite">{rows.length ? offset + 1 : 0}–{Math.min(offset + pageSize, rows.length)} de {rows.length} tickets</span>
          {pages > 1 && <div>
            <button className="icon" disabled={current === 1} aria-label="Anterior" onClick={() => setPage(current - 1)}><ChevronLeft size={18} /></button>
            {current} / {pages}
            <button className="icon" disabled={current >= pages} aria-label="Siguiente" onClick={() => setPage(current + 1)}><ChevronRight size={18} /></button>
          </div>}
        </footer>
      </section>
      {closed && admin && data.length > 0 && (
        <div className="danger-zone">
          <AlertTriangle size={16} /> Esta acción incluye todos los departamentos.
          <button className="danger" onClick={clearClosed} disabled={clearing}><Trash2 size={15} />Vaciar cerrados</button>
        </div>
      )}
      {operationError && <p className="error" role="alert">{operationError}</p>}
    </>
  );
}
