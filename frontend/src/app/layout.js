import "./globals.css";

export const metadata = {
  title: "Mesa · Soporte técnico",
  description: "Registra incidencias y sigue las respuestas del equipo de TI.",
};

export default function RootLayout({ children }) {
  return <html lang="es-MX"><body>{children}</body></html>;
}
