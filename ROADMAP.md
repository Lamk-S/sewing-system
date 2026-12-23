# Roadmap de LamkSew

Estado del proyecto y siguientes pasos. Los cambios se registran en [CHANGELOG.md](./CHANGELOG.md) bajo `Unreleased`.

## Completado

**Ingeniería y calidad**

- [x] React 19, TypeScript 5.9 (`strict`) y Vite.
- [x] Persistencia local con Dexie / IndexedDB.
- [x] Workflow de CI con lint, pruebas y build. No incluye despliegue.
- [x] Pruebas unitarias y de integración con Vitest y React Testing Library.
- [x] Prueba End-to-End de registro sin conexión y envío al reconectar (Playwright, ejecución local).
- [x] Configuración de Dependabot y CodeQL.
- [x] Reglas de servidor: tarifa fijada al insertar, validación de turnos y `local_id` único.
- [x] Scripts SQL 00 a 05 versionados en `supabase/sql/` sin datos personales (`03` y `04` como plantillas por `id` UUID; ejecución manual).

**Producto**

- [x] Autenticación y acceso por rol (Supabase Auth y RLS).
- [x] Registro de producción a destajo sin conexión.
- [x] Turnos con tiempo transcurrido y aviso al superar las 12 h.
- [x] Panel de administración con filtros, turnos abiertos y anómalos, y catálogos.
- [x] Exportación a Excel y PDF.

La descarga de catálogos y el envío de turnos y bultos funcionan en el caso básico; los casos pendientes están en P1.

## Prioridad alta (P1): integridad

Se abordan en este orden:

1. **Contrastar los scripts SQL 00 a 05** (ya versionados en `supabase/sql/`) con la base en uso.
2. **Copias de seguridad y restauración** de la base de datos, con un procedimiento probado. Hoy no existe.
3. **Comprobación de tipos:** corregir `pnpm typecheck`, que no revisa archivos, para que CI la ejecute de forma efectiva.
4. **Corrección de la sincronización:** reconciliación de la tarifa (D-01), conflictos de turnos (D-03) y cola filtrada por sesión (D-06). Detalle en [docs/sync.md](./docs/sync.md).
5. **Cálculo de dinero en céntimos enteros** con un único ayudante, sin `decimal.js`.
6. **Capa de servicios:** retirar los accesos directos a Supabase y Dexie desde componentes visuales.

## Prioridad media (P2)

- Endurecer las validaciones del servidor sobre fechas y revisión de turnos.
- Procedimiento para corregir turnos anómalos.
- Resto de la deuda de sincronización ([docs/sync.md](./docs/sync.md)).
- Bandeja para que el administrador revise los registros rechazados.
- Definir las reglas de cierre semanal y liquidación.
- Notificaciones push al consolidar una liquidación semanal. Depende del punto anterior.
- Procedimiento de despliegue y de rotación de claves.
- Cargar las librerías de exportación solo cuando se usan: hoy su paquete se descarga al iniciar la aplicación.

## Más adelante

- [Demostración pública con reinicio automático](./docs/drafts/demo-planning.md). No está implementada.
- Ejecutar Playwright en CI.
- Validación en tiempo de ejecución de respuestas de Supabase y datos locales. Diferida: por ahora no se añade una librería.
- Retirar código y dependencias sin uso.