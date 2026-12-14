"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, History, Send, Trash2 } from "lucide-react";
import { api, ticketPath } from "@/services/ticketsService";
import { useResource } from "@/lib/useResource";
import { formatDate } from "@/utils/formatDate";
import { Priority, Status, Feedback } from "./TicketLabels";

export default function Conversation({ admin = false, id }) {
  const path = ticketPath(admin, id);
  const base = admin ? "/admin" : "/usuario";
  const router = useRouter();
  const load = useCallback(async signal => {
    const [thread, history] = await Promise.all([
      api(path, { signal }),
      admin ? api(path + "/historial", { signal }) : [],
    ]);
    return { ...thread, history };
  }, [path, admin]);
  const { data, error, refresh } = useResource(load, id);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  async function submit(url, method, body, success) {
    if (saving) return;
    setSaving(true);
    setNotice("");
    try {
      await api(url, { method, body });
      if (success) success();
      if (method !== "DELETE" || url !== path) await refresh();
    } catch (err) {
      setNotice(err.message);
    } finally {
      setSaving(false);
    }
  }
  function reply(event) {
    event.preventDefault();
    if (text.trim()) submit(path + "/responder", "POST", { contenido: text.trim() }, () => setText(""));
  }

  const closed = data?.ticket.estado === "Cerrado";
  const back = <Link className="back" href={base + (closed ? "/cerrados" : "")}><ArrowLeft size={16} />Volver a {closed ? "cerrados" : "la bandeja"}</Link>;
  if (error || !data) return <>{back}<Feedback error={error} retry={refresh} /></>;
  const { ticket, respuestas, history } = data;
  return (
    <>
      {back}
      <section className="heading">
        <div>
          <span className="folio">Ticket #{String(ticket.id).padStart(4, "0")}</span>
          <h1>{ticket.asunto}</h1>
        </div>
        <Status value={ticket.estado} />
      </section>
      {notice && <p className="error" role="alert">{notice}</p>}
      <div className="thread">
        <section className="panel sheet">
          <h2>Conversación</h2>
          <article>
            <div className="byline"><strong>{ticket.departamento}</strong><time>{formatDate(ticket.fecha_creacion)}</time></div>
            <p>{ticket.descripcion}</p>
          </article>
          <div aria-live="polite">
            {respuestas.map(item => (
              <article key={item.id} className={item.es_respuesta_ti ? "agent-reply" : ""}>
                <div className="byline">
                  <strong>{item.es_respuesta_ti ? "Soporte TI" : ticket.departamento}</strong>
                  <time>{formatDate(item.fecha_respuesta)}</time>
                  {admin && <button className="icon" disabled={saving} aria-label="Eliminar respuesta" onClick={() => {
                    if (window.confirm("¿Eliminar esta respuesta?")) submit("/tickets/respuestas/" + item.id, "DELETE");
                  }}><Trash2 size={15} /></button>}
                </div>
                <p>{item.contenido}</p>
              </article>
            ))}
          </div>
          {closed ? <p className="hint">El ticket está cerrado. TI puede reabrir la conversación.</p> : (
            <form onSubmit={reply}>
              <label>Tu respuesta
                <textarea rows={3} placeholder="Escribe un mensaje…" required maxLength={8000}
                  value={text} disabled={saving} onChange={event => setText(event.target.value)} />
              </label>
              <button className="primary" disabled={saving || !text.trim()}><Send size={15} />Enviar respuesta</button>
            </form>
          )}
        </section>
        <aside className="panel sheet">
          <h2>Detalles</h2>
          <dl>
            <dt>Prioridad</dt><dd><Priority value={ticket.prioridad} /></dd>
            <dt>Tipo</dt><dd>{ticket.tipo}</dd>
            <dt>Sistema afectado</dt><dd>{ticket.sistema_afectado || "Sin especificar"}</dd>
            {closed && <><dt>Cierre</dt><dd>{formatDate(ticket.fecha_cierre)}</dd></>}
          </dl>
          {admin && <>
            <label>Cambiar estado
              <select disabled={saving} value={ticket.estado} onChange={event => {
                const estado = event.target.value;
                if (estado !== "Cerrado" || window.confirm("¿Cerrar esta incidencia?")) {
                  submit(path + "/estado", "PATCH", { estado });
                }
              }}>
                <option>Abierto</option><option>En proceso</option><option>Cerrado</option>
              </select>
            </label>
            <h3><History size={16} /> Historial de estados</h3>
            {history.length === 0 && <p className="hint">Sin cambios de estado.</p>}
            {history.map((entry, index) => (
              <p className="history" key={index}>{entry.estado_anterior} → {entry.estado_nuevo}
                <small>{entry.cambiado_por} · {formatDate(entry.fecha_cambio)}</small></p>
            ))}
            {closed && <button className="danger" disabled={saving} onClick={() => {
              if (window.confirm("¿Eliminar permanentemente el ticket y sus respuestas?")) {
                submit(path, "DELETE", undefined, () => router.replace("/admin/cerrados"));
              }
            }}><Trash2 size={15} />Eliminar ticket</button>}
          </>}
        </aside>
      </div>
    </>
  );
}
