![Mesa · Soporte técnico en tiempo real](./docs/portada.svg)

# Mesa de ayuda

Una biblioteca pierde el acceso al catálogo. El equipo de TI recibe la incidencia, confirma a quién afecta y registra la solución. **Mesa reúne la conversación, la prioridad y los cambios de estado de cada ticket** en una bandeja que se actualiza sin recargar la página.

[Ejecutar la demo](#demo-local) · [Arquitectura](./docs/arquitectura.md) · [API y eventos](./docs/api.md) · [Pruebas](#verificación) · [Contribuir](./CONTRIBUTING.md)

[![Bandeja de TI con búsqueda, filtros y datos de demostración](./docs/panel.png)](./docs/panel.png)

[Ver el acceso](./docs/acceso.png) · [Abrir una conversación](./docs/conversacion.png) · [Vista para teléfono](./docs/movil.png)

## Demo local

Con **Node.js 24 y npm**, desde la raíz del proyecto ejecuta

```sh
npm run setup
npm run demo
```

Abre [localhost:3000](http://localhost:3000). La terminal muestra una **contraseña temporal** compartida por las cuentas de ejemplo. Al detener la aplicación se descartan las conversaciones de prueba. La demo utiliza SQLite en memoria y mantiene desactivado el análisis externo.

| Entra como | Qué probar |
| --- | --- |
| `biblioteca@example.test` | Reporta una incidencia con el botón **Nuevo ticket**. |
| `ti@example.test` | En otra ventana privada, responde al ticket, cámbialo a **En proceso** y después a **Cerrado**. |
| `servicios@example.test` | Comprueba que el departamento tenga su propia bandeja. |

Para cambiar de cuenta, cierra la sesión anterior. Detén la demo con Ctrl+C. Si ocupas los puertos 3000 o 3001 con otra aplicación, libéralos antes de iniciar.

## Decisiones de implementación

| Problema | Solución | Código |
| --- | --- | --- |
| Dos personas intentan cerrar la misma incidencia | Lectura y escritura en una transacción. Un cambio repetido se rechaza. | [Controlador](./backend/src/controllers/ticketsController.js) |
| El historial falla después de actualizar el ticket | El estado y su registro se confirman juntos. | [Transacciones](./backend/src/config/db.js) |
| Un usuario vuelve después de perder la conexión | El cliente vuelve a leer el recurso por HTTP al reconectar. | [Sincronización](./frontend/src/lib/useResource.js) |
| Cada departamento debe ver solo sus conversaciones | La API verifica el rol y el propietario. Socket.IO comprueba el acceso antes de entrar a la sala. | [Servidor](./backend/src/app.js) |

## Verificación

```sh
npm run check
```

El comando ejecuta las [pruebas de API, base de datos y Socket.IO](./backend/test/soporte.test.js), las [pruebas de la bandeja](./frontend/test/inbox.test.mjs), ESLint sin advertencias y la compilación de Next.js. Los casos incluyen un fallo simulado al escribir el historial, cierres concurrentes y búsqueda de folios con ceros iniciales.

## Datos persistentes

Para usar MySQL, consulta la [guía de configuración](./docs/configuracion.md). El [esquema SQL](./backend/database/schema.sql) describe las cinco tablas. La suite local verifica el comportamiento con SQLite. La configuración con MySQL requiere su propia prueba de integración antes de un despliegue.

El análisis con OpenRouter es opcional. Revisa [qué datos saldrían de tu servidor](./docs/configuracion.md#clasificación-opcional) antes de habilitarlo.
