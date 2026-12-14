# Mesa · Cliente web

Next.js renderiza las rutas de TI y de departamentos. Ambas utilizan la misma [bandeja](./src/components/InboxView.jsx) y el mismo [componente de conversación](./src/components/Conversation.jsx). La navegación inicial consulta el rol en [proxy.js](./src/proxy.js). La autorización de cada operación corresponde a la API.

El [inicio rápido](../README.md#demo-local) levanta ambos procesos. Para trabajar solo en el cliente con una API disponible en el puerto 3001, ejecuta `npm ci` y `npm run dev` en esta carpeta.

[Reglas de búsqueda y orden](./src/lib/inbox.mjs) · [Sincronización](./src/lib/useResource.js) · [Pruebas](./test/inbox.test.mjs)
