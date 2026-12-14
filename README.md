# Mesa de ayuda · Tickets de soporte

Una biblioteca reporta que su catálogo está fuera de línea. El equipo de TI ve la incidencia, responde y cambia su estado. El departamento puede seguir la conversación y consultar el historial de tickets cerrados.

**Next.js y React** para los paneles · **Express y Socket.IO** para la API y los eventos · **MySQL** para persistencia · **SQLite en memoria** para la demostración

![Panel de TI con incidencias ficticias de dos departamentos](./docs/panel.png)

## Prueba en dos minutos

Necesitas Node.js 24 y npm. Desde la raíz del repositorio abre dos terminales.

**Terminal 1 · API y datos de ejemplo**

```sh
cd backend
npm ci
npm test
npm run demo
```

**Terminal 2 · Interfaz**

```sh
cd frontend
npm ci
npm run dev
```

Abre [localhost:3000](http://localhost:3000). Usa la contraseña temporal que imprime la primera terminal. Cada reinicio crea una contraseña nueva y restablece los datos de ejemplo.

| Cuenta de prueba | Recorrido |
| --- | --- |
| `biblioteca@example.test` | Registra un ticket y abre su conversación. |
| `ti@example.test` | En otra ventana privada, responde, cambia el estado a **En proceso** y cierra el caso. |
| `servicios@example.test` | Comprueba que solo aparezcan los tickets de Servicios Escolares. |

La demostración se ejecuta en la máquina local. No necesita MySQL, una cuenta de IA ni credenciales reales.

## Cómo funciona

- [Acceso por rol](./backend/src/middleware/authMiddleware.js). La API verifica la cookie de sesión. La interfaz consulta el rol en `/api/auth/me`.
- [Eventos en tiempo real](./backend/src/app.js). Los cambios se envían a TI y al departamento correspondiente. La conversación se transmite a quienes tienen acceso al ticket abierto.
- [Atención de incidencias](./backend/src/controllers/ticketsController.js). Se registran respuestas, cambios de estado y fechas de cierre.
- [Prueba de integración](./backend/test/soporte.test.js). Recorre la API con tres cuentas, comprueba el aislamiento entre departamentos y prueba el cierre de un caso.

## Configuración opcional con MySQL

1. Crea una base de pruebas vacía e importa [el esquema](./backend/database/schema.sql). El modo local usa el mismo esquema en memoria.
2. Copia [backend/.env.example](./backend/.env.example) a `backend/.env` y asigna los datos de la conexión y un valor nuevo para `JWT_SECRET`. Puedes generarlo con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
3. Crea cuentas de prueba en `departamentos` con nombre, correo, rol `ADMIN_TI` o `DEPARTAMENTO` y un hash bcrypt en `password_hash`. El script `node hash.js` en `backend` lee la contraseña desde la variable de entorno `PASSWORD`.
4. Inicia la API con `npm start` en `backend` y la interfaz con `npm run dev` en `frontend`. Usa los puertos locales 3001 y 3000 respectivamente.

Si se configura `OPENROUTER_API_KEY`, el [analizador](./backend/src/utils/analizadorIA.js) envía el asunto, parte de la descripción, tipo, prioridad y sistema afectado a un servicio externo. Usa únicamente datos que puedas compartir. Sin esa clave, o si el servicio falla, se conserva la prioridad elegida por quien reporta.
