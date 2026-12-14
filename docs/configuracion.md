# Configuración con MySQL

[Volver al inicio](../README.md) · [Esquema SQL](../backend/database/schema.sql)

La demo de la raíz no necesita ningún archivo de configuración. Los pasos siguientes son para usar una base de datos de desarrollo persistente.

1. Instala las dependencias con `npm run setup` en la raíz y detén la demo si está activa.
2. Crea una base de pruebas vacía con codificación `utf8mb4` e importa el [esquema](../backend/database/schema.sql). No lo ejecutes sobre una base con datos existentes.
3. Copia [backend/.env.example](../backend/.env.example) a `backend/.env`. Completa `DB_HOST`, `DB_USER`, `DB_PASSWORD` y `DB_NAME`. Usa el puerto 3001 para la API y el 3000 para la web.
4. Genera un valor propio para `JWT_SECRET` con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Consérvalo fuera del control de versiones.
5. En `backend`, define temporalmente `PASSWORD` en el entorno y ejecuta `node hash.js` para generar el hash bcrypt de cada cuenta de prueba. Quita la variable después de usarla. En la tabla `departamentos` completa `nombre`, `email`, `password_hash` y `rol`. Usa una cuenta `ADMIN_TI` y dos cuentas `DEPARTAMENTO`.
6. Desde la raíz, abre dos terminales. Ejecuta `npm start --prefix backend` en la primera y `npm run dev --prefix frontend` en la segunda.

Entra en [localhost:3000](http://localhost:3000) y prueba el flujo de alta, respuesta y cierre. Al reiniciar la API, los tickets deben seguir en la base. Usar `npm run demo` vuelve a abrir la base temporal.

## Clasificación opcional

Por defecto, la API usa la prioridad declarada. Si se configura `OPENROUTER_API_KEY`, el [analizador](../backend/src/utils/analizadorIA.js) envía el asunto, hasta 400 caracteres de la descripción, tipo, prioridad y sistema afectado al proveedor. Solo habilítalo con información que puedas compartir. Si se agota el tiempo de espera o no llega una respuesta válida, se conserva la prioridad del usuario.

La demo ignora la clave incluso si existe en el entorno. Usa datos ficticios durante las pruebas.
