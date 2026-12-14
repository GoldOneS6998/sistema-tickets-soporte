# Desarrollo local

1. Usa Node.js 24 y ejecuta `npm run setup` desde la raíz.
2. Reproduce el comportamiento con `npm run demo`. Usa dos perfiles de navegador para comparar la vista de TI con la de un departamento.
3. Añade un caso de prueba si cambias los permisos, el ciclo de una incidencia o los filtros.
4. Detén el servidor de desarrollo antes de ejecutar `npm run check`. Así el proceso de compilación usa su propia salida de Next.js.

## Revisión de cambios

Incluye en la solicitud de cambios el comportamiento anterior, el nuevo resultado y el comando usado para comprobarlo. Para cambios visuales, adjunta capturas de escritorio y móvil con datos de demostración. Si cambia una ruta o un evento, actualiza el [contrato](./docs/api.md).

La API y la interfaz tienen dependencias separadas. Ejecuta los comandos de instalación dentro de la carpeta correspondiente y conserva su archivo de bloqueo. Las credenciales locales, los datos reales y las carpetas generadas quedan fuera de Git.
