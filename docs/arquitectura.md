# Arquitectura de Mesa

[Inicio](../README.md) · [Contrato HTTP y eventos](./api.md) · [Configuración](./configuracion.md)

```mermaid
flowchart LR
    Web["Next.js · vistas de TI y departamentos"] -->|HTTP y cookie| API["Express"]
    Web <-->|Eventos| IO["Socket.IO"]
    API --> DB[("MySQL o SQLite local")]
    IO -->|Comprueba el propietario| DB
    API -->|Emite tras confirmar| IO
    API -. Clasificación opcional .-> AI["OpenRouter"]
```

## Una actualización de estado

1. El [middleware de autenticación](../backend/src/middleware/authMiddleware.js) comprueba la sesión y el rol de TI.
2. El [controlador](../backend/src/controllers/ticketsController.js) abre una transacción. Con MySQL obtiene una conexión del pool y lee la fila con `FOR UPDATE`. La demo serializa las consultas sobre su única conexión SQLite.
3. Se comprueba el estado anterior. Si es idéntico al solicitado, la API responde con 400. Un cierre guarda la fecha y una reapertura la limpia.
4. El cambio y la entrada en `historial_estados` se confirman juntos. Ante un fallo se revierten ambos.
5. La conversación recibe `estadoActualizado`. Las bandejas de TI y del departamento reciben `ticketActualizadoGlobal`.

La entrega de eventos y la transacción son operaciones distintas. Si se interrumpe la conexión después de confirmar, la [interfaz](../frontend/src/lib/useResource.js) vuelve a consultar la API al reconectar. El botón **Actualizar** permite forzar esa consulta.

## Modelo de datos

```mermaid
erDiagram
    departamentos ||--o{ tickets : registra
    tickets ||--o{ respuestas : recibe
    tickets ||--o{ historial_estados : conserva
    tickets ||--o{ log_ia : documenta
```

El [esquema](../backend/database/schema.sql) vincula cada incidencia con su departamento. La eliminación de un ticket cerrado borra en cascada sus respuestas, historial y clasificaciones. Si necesitas conservar un registro permanente, define una política de retención antes de habilitar el borrado.

## Límites de la implementación

- El servidor mantiene las salas en un proceso. Varias instancias necesitarían coordinación para distribuir los eventos.
- El cliente filtra y pagina sobre la lista que devuelve la API. Para volúmenes grandes, conviene paginar en el servidor.
- La autenticación utiliza una cookie HTTP-only y sesiones firmadas de ocho horas. Cerrar sesión elimina la cookie del navegador. No existe una lista central de sesiones revocadas.
- La [demo](../backend/src/config/demoDb.js) reproduce las consultas de la aplicación con SQLite. El bloqueo de filas de MySQL se implementa en el adaptador de persistencia y requiere validación en ese motor.
