# Changelog

Los cambios relevantes de LamkSew se documentan aquí. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [Unreleased]

### Added

- Panel de administración con las secciones Taller, Operarios, Turnos, Registros, Operaciones, Prendas y Colores.
- Capa de servicio administrativa (`adminService.ts`) con sus pruebas.
- Exportación de la liquidación a Excel (hojas `Resumen` y `Detalle`) y a PDF.
- Envío de turnos a Supabase (`turnosSync.ts`), además del envío de bultos.
- Scripts SQL manuales de Supabase (`00` a `05`) versionados en `supabase/sql/` con su guía (`supabase/sql/README.md`); `03_update_profile.sql` y `04_data.sql` están sanitizados como plantillas por `id` (UUID).
- Documentación: diccionario de datos, dominio textil y runbook.
- Plantillas de issues y de Pull Request.

### Changed

- Flujo del operario rediseñado para móvil, tableta y escritorio: Registrar, Turno, Historial y Rendimiento, con estados de envío que no dependen solo del color.
- Las pantallas del operario se actualizan mediante un evento interno cuando cambia el estado de envío.
- Fechas y horas del operario calculadas en la hora de taller (`America/Lima`).
- `total_horas` de un turno se calcula a partir de su duración real.
- La aplicación permite hacer zoom y usar cualquier orientación.
- El panel de administración consulta las funciones `admin_resumen_operarios` y `admin_registros`, que deben existir en la base de datos.
- `docs/runbook.md` y `ROADMAP.md` actualizados para reflejar el versionado de `supabase/sql/` y el uso de identificadores UUID en los scripts `03` y `04`.
- Documentación técnica y documentos raíz actualizados; el plan de demostración pasa a `docs/drafts/`.