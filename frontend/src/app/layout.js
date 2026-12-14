import "./globals.css";

export const metadata = {
  title: "Mesa de ayuda · Tickets de soporte",
  description: "Registra incidencias y sigue las respuestas del equipo de TI.",
};

export default function RootLayout({ children }) {
  return <html lang="es"><body className="antialiased">{children}</body></html>;
}
