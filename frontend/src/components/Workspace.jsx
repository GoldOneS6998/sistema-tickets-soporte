"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Archive, Inbox, LogOut, Plus, Radio } from "lucide-react";
import socket from "@/lib/socket";
import { api } from "@/services/ticketsService";
import Brand from "./Brand";

export default function Workspace({ admin, children }) {
  const base = admin ? "/admin" : "/usuario";
  const path = usePathname();
  const [name, setName] = useState("");
  const [online, setOnline] = useState(false);
  const [error, setError] = useState("");
  const links = [
    [base, Inbox, "Bandeja"],
    [base + "/cerrados", Archive, "Cerrados"],
  ];
  if (!admin) links.push([base + "/tickets/nuevo", Plus, "Nuevo ticket"]);

  useEffect(() => {
    const controller = new AbortController();
    api("/auth/me", { signal: controller.signal }).then(user => setName(user.nombre))
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    const connect = () => setOnline(true);
    const disconnect = () => setOnline(false);
    socket.on("connect", connect);
    socket.on("disconnect", disconnect);
    socket.connect();
    return () => {
      controller.abort();
      socket.off("connect", connect);
      socket.off("disconnect", disconnect);
      socket.disconnect();
    };
  }, []);

  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
      window.location.replace("/login");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="workspace">
      <aside className="sidebar">
        <Brand />
        <div className="nav-title">Espacio de trabajo</div>
        <nav aria-label="Tickets">
          {links.map(([href, Icon, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
              <Icon size={18} />{label}
            </Link>
          ))}
        </nav>
        <div className="profile">
          <span className="avatar">{name.slice(0, 2).toUpperCase()}</span>
          <div><strong>{name}</strong><small>{admin ? "Administrador" : "Departamento"}</small></div>
          <button className="icon" title="Cerrar sesión" aria-label="Cerrar sesión" onClick={logout}><LogOut size={18} /></button>
        </div>
      </aside>
      <div className="content">
        <header className="topbar">
          <span>{admin ? "Soporte técnico" : name}</span>
          <span className={online ? "connection live" : "connection"}>
            <Radio size={15} /> {online ? "En línea" : "Sin conexión en vivo"}
          </span>
          <button className="icon mobile-logout" aria-label="Cerrar sesión" onClick={logout}><LogOut size={18} /></button>
        </header>
        <main>{error && <p className="error" role="alert">{error}</p>}{children}</main>
      </div>
    </div>
  );
}
