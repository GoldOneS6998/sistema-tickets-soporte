"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { api } from "@/services/ticketsService";

export default function NewTicket() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/usuario/tickets", { method: "POST", body: Object.fromEntries(new FormData(event.currentTarget)) });
      router.replace("/usuario");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <section className="compose">
      <Link className="back" href="/usuario"><ArrowLeft size={16} />Volver a la bandeja</Link>
      <h1>Nuevo ticket</h1>
      <form className="panel sheet" onSubmit={create}>
        <label>Asunto<input name="asunto" maxLength={200} required placeholder="Describe el problema en una frase" /></label>
        <div className="pair">
          <label>Tipo<select name="tipo">
            <option>Soporte General</option><option>Problema Técnico</option><option>Consulta</option><option>Sugerencia</option>
          </select></label>
          <label>Prioridad<select name="prioridad_usuario" defaultValue="Media">
            <option>Alta</option><option>Media</option><option>Baja</option>
          </select></label>
        </div>
        <label>Sistema afectado (opcional)<input name="sistema_afectado" maxLength={150} placeholder="Ej. Catálogo de la biblioteca" /></label>
        <label>Descripción<textarea name="descripcion" rows={5} maxLength={8000} required
          placeholder="¿Qué ocurrió? ¿Cuándo empezó y a quién afecta?" /></label>
        <p className="hint">Evita incluir contraseñas o datos personales.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={busy}><Send size={15} />{busy ? "Enviando…" : "Crear ticket"}</button>
      </form>
    </section>
  );
}
