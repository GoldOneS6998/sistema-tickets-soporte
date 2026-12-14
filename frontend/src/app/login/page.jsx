"use client";

import { useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { api } from "@/services/ticketsService";
import Brand from "@/components/Brand";

export default function Login() {
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function login(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const body = Object.fromEntries(new FormData(event.currentTarget));
      const { usuario } = await api("/auth/login", { method: "POST", body });
      window.location.assign(usuario.rol === "ADMIN_TI" ? "/admin" : "/usuario");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <section className="intro">
        <Brand />
        <div>
          <p className="kicker">Soporte técnico</p>
          <h1>Una conversación por incidencia.</h1>
          <p>Consulta el estado de tus solicitudes y responde al equipo de TI desde la misma bandeja.</p>
        </div>
        <svg aria-hidden="true" viewBox="0 0 540 190" fill="none" strokeWidth="2">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(i =>
            <path key={i} stroke={i < 8 ? "#50d9bf" : "#7a9cf5"} opacity={1 - i / 19}
              d={"M-15 " + (45 + 10 * i) + " Q 70 " + (42 + 10 * i) + " 125 115 T 265 " + (74 + i * 8) + " T 405 75 T 560 " + (30 + 10 * i)} />
          )}
        </svg>
      </section>
      <section className="access">
        <form onSubmit={login}>
          <h2>Iniciar sesión</h2>
          <p className="hint">Usa el correo de tu departamento.</p>
          <label>Correo electrónico
            <input type="email" name="email" placeholder="nombre@institucion.edu" autoComplete="username" required />
          </label>
          <label>Contraseña
            <span className="password">
              <input type={visible ? "text" : "password"} name="password" autoComplete="current-password" required />
              <button className="icon" type="button" aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
                onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </span>
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary" type="submit" disabled={busy}>{busy ? "Ingresando…" : "Entrar"} <ArrowRight size={17} /></button>
        </form>
      </section>
    </main>
  );
}
