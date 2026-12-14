import { origin } from "@/services/ticketsService";
import { NextResponse } from "next/server";

export async function proxy(request) {
  const token = request.cookies.get("token")?.value;
  const path = request.nextUrl.pathname;
  let home;
  if (token) {
    try {
      const res = await fetch(origin + "/api/auth/me", {
        headers: { cookie: "token=" + encodeURIComponent(token) },
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const { rol } = await res.json();
        if (rol === "ADMIN_TI") home = "/admin";
        if (rol === "DEPARTAMENTO") home = "/usuario";
      }
    } catch {
      // Si la API no responde, la pantalla de acceso sigue disponible.
    }
  }

  if (!home) {
    return path === "/login" ? NextResponse.next() : NextResponse.redirect(new URL("/login", request.url));
  }
  return path === home || path.startsWith(home + "/")
    ? NextResponse.next()
    : NextResponse.redirect(new URL(home, request.url));
}

export const config = {
  matcher: ["/admin/:path*", "/usuario/:path*", "/login"],
};
