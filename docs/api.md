# API y eventos de Mesa

[Inicio](../README.md) · [Arquitectura](./arquitectura.md)

La base local es `http://localhost:3001/api`. La API intercambia JSON. Después de iniciar sesión, el navegador envía la cookie `token` junto con las solicitudes.

## Rutas

| Acceso | Método y ruta | Resultado |
| --- | --- | --- |
| Público | `POST /auth/login` | Recibe `email` y `password`. Crea la cookie y devuelve el perfil. |
| Sesión | `GET /auth/me` | Devuelve el nombre y el rol. |
| Público | `POST /auth/logout` | Elimina la cookie. |
| Departamento | `GET /usuario/mis-tickets` | Lista las incidencias propias, incluidas las cerradas. |
| Departamento | `POST /usuario/tickets` | Crea una incidencia. Responde 201 con `ticketId` y prioridades. |
| Departamento | `GET /usuario/tickets/:id` | Consulta un ticket propio y sus respuestas. |
| Departamento | `POST /usuario/tickets/:id/responder` | Agrega un mensaje mientras el caso siga activo. |
| TI | `GET /tickets` y `GET /tickets/cerrados` | Lista la bandeja activa o el archivo. |
| TI | `GET /tickets/:id` y `GET /tickets/:id/historial` | Obtiene una conversación o sus cambios de estado. |
| TI | `PATCH /tickets/:id/estado` | Recibe `estado` con el valor `Abierto`, `En proceso` o `Cerrado`. |
| TI | `POST /tickets/:id/responder` | Agrega un mensaje con el campo `contenido`. |
| TI | `DELETE /tickets/respuestas/:id` | Elimina una respuesta por su propio identificador. |
| TI | `DELETE /tickets/:id` | Elimina un caso cerrado y sus registros asociados. |
| TI | `DELETE /tickets/cerrados/all` | Elimina permanentemente todos los casos cerrados de todos los departamentos. |

## Ejemplo de alta

Cuerpo de `POST /usuario/tickets` con sesión de departamento

```json
{
  "asunto": "No abre el catálogo",
  "descripcion": "El buscador se queda cargando en dos equipos.",
  "tipo": "Problema Técnico",
  "prioridad_usuario": "Alta",
  "sistema_afectado": "Catálogo"
}
```

La prioridad admite `Alta`, `Media` o `Baja`. Solo el sistema afectado es opcional. La API toma el departamento de la sesión. El asunto admite 200 caracteres y la descripción o respuesta admite 8 000.

Los errores incluyen un campo `message`. Un cuerpo inválido produce 400, una sesión ausente o vencida produce 401 y un rol incompatible produce 403. Una consulta de detalle a un ticket inexistente o de otro departamento produce 404.

## Tiempo real

Socket.IO se conecta al origen de la API con la misma cookie. `joinTicket` recibe el folio y confirma con un booleano si la sala está disponible. `leaveTicket` abandona la conversación.

| Evento | Destino |
| --- | --- |
| `nuevoTicket`, `ticketActualizadoGlobal`, `ticketEliminado` | TI y departamento del caso |
| `nuevaRespuesta`, `respuestaEliminada`, `estadoActualizado` | Sala autorizada del ticket |
| `ticketsCerradosVaciados` | Todas las sesiones, sin datos de un caso específico |
