const origin = process.env.NEXT_PUBLIC_API_ORIGIN || "http://localhost:3001";
export { origin };

export async function api(path, { method = "GET", body, signal } = {}) {
  const response = await fetch(origin + "/api" + path, {
    method,
    credentials: "include",
    cache: "no-store",
    signal: signal ?? AbortSignal.timeout(15000),
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  }).catch(error => {
    if (error.name === "AbortError") throw error;
    throw new Error("No se pudo conectar con el servidor de soporte.");
  });
  const data = await response.json();
  if (response.status === 401 && !path.startsWith("/auth/login")) {
    window.location.replace("/login");
  }
  if (!response.ok) throw new Error(data.message || "No se pudo completar la operación.");
  return data;
}

export function ticketPath(admin, id) {
  return (admin ? "/tickets/" : "/usuario/tickets/") + encodeURIComponent(id);
}
