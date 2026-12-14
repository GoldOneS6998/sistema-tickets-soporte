# Paneles de soporte

Para preparar las cuentas de demostración y la API, sigue la [guía del proyecto](../README.md). Desde esta carpeta ejecuta `npm ci` y `npm run dev`.

| Ruta | Uso |
| --- | --- |
| [Acceso](http://localhost:3000/login) | Iniciar sesión |
| [Departamento](http://localhost:3000/usuario) | Abrir incidencias y seguir las respuestas |
| [Administración](http://localhost:3000/admin) | Atender solicitudes y actualizar estados |

La API y Socket.IO escuchan en `localhost:3001`. Usa `localhost` en ambas ventanas para mantener la cookie de sesión en el mismo dominio.
