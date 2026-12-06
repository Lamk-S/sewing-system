# Roadmap del Proyecto (LamkSew)

Este documento refleja el estado actual del proyecto, los hitos completados y las siguientes líneas de evolución.

## Completado (Done)

**Ingeniería, Arquitectura & Calidad**
- [x] Configuración base con React 19, TypeScript 5.9 (`strict`) y Vite.
- [x] Arquitectura de persistencia local reactiva con Dexie.js / IndexedDB.
- [x] Pipeline CI/CD en GitHub Actions con validación de tipos, linting, pruebas unitarias y build.
- [x] Suite de pruebas unitarias y de integración (Vitest + React Testing Library + `fake-indexeddb`).
- [x] Suite de pruebas End-to-End (Playwright) con simulación `context.setOffline(true)` para resiliencia de red.
- [x] Controles de seguridad automatizados (Dependabot, Secret Scanning, CodeQL).
- [x] Code Splitting bajo demanda (`import()`) para librerías de exportación (`exceljs`, `jspdf`, `file-saver`) optimizando el bundle inicial en planta.
- [x] Hardening de producción: inmutabilidad financiera (`precio_aplicado`), validación temporal en servidor contra manipulación de reloj e idempotencia estricta (`local_id`).
- [x] Documentación técnica y ADRs en `docs/`.

**Producto (Features)**
- [x] Autenticación y control de acceso basado en roles (Supabase Auth + RLS).
- [x] Flujo táctil rápido de registro de producción a destajo 100% offline.
- [x] Motor de sincronización bidireccional (Sync Down de catálogos y Sync Up idempotente de turnos/producción).
- [x] Control de jornadas laborales con cronómetro en tiempo real y alerta de turnos prolongados.
- [x] Panel de administración con filtros combinables, Centro de Alertas Operativas y catálogos filtrables por prenda y estado.
- [x] Exportación contable a Excel multi-hoja (`Resumen Liquidación` y `Detalle Producción`) y reportes en PDF.

## En Progreso (In Progress)

- [ ] **Live Demo Automatizada:** Despliegue de entorno efímero aislado con limpieza diaria programada vía `pg_cron` (ver `docs/demo-planning.md`).

## Planificado (Planned)

**Prioridad Alta (P1)**
- [ ] Capa de servicios de dominio desacoplada para consultas administrativas, facilitando pruebas unitarias aisladas sin acoplar queries de Supabase en vistas.

**Prioridad Media (P2)**
- [ ] Notificaciones Push en PWA para avisar al operario cuando su liquidación semanal ha sido consolidada.
- [ ] Bandeja de resolución de conflictos de sincronización para que el administrador revise registros rechazados por reglas de validación.
