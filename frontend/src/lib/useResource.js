"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import socket from "./socket";

const listEvents = ["nuevoTicket", "ticketActualizadoGlobal", "ticketEliminado", "ticketsCerradosVaciados"];
const detailEvents = ["nuevaRespuesta", "respuestaEliminada", "estadoActualizado", "ticketEliminado", "ticketsCerradosVaciados"];

// HTTP es la fuente de los datos. Al recuperar la conexión se vuelve a leer
// el recurso para incluir cambios ocurridos mientras el cliente estaba fuera.
export function useResource(load, ticketId) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const pending = useRef(null);
  const refresh = useCallback(async () => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]);
    return load(signal).then(result => {
      if (!controller.signal.aborted) {
        setData(result);
        setError("");
      }
    }).catch(cause => {
      if (!controller.signal.aborted) setError(cause.message);
    });
  }, [load]);

  useEffect(() => {
    let active = true;
    function sync() {
      if (ticketId) {
        socket.timeout(4000).emit("joinTicket", ticketId, () => {
          if (active) refresh();
        });
      } else {
        refresh();
      }
    }
    const events = ticketId ? detailEvents : listEvents;
    for (const event of events) socket.on(event, refresh);
    socket.on("connect", sync);
    if (socket.connected) sync();
    else refresh();
    return () => {
      active = false;
      pending.current?.abort();
      socket.off("connect", sync);
      for (const event of events) socket.off(event, refresh);
      if (ticketId && socket.connected) socket.emit("leaveTicket");
    };
  }, [refresh, ticketId]);

  return { data, error, refresh };
}
