# LamkSew: Sistema de Producción y Destajo Offline-First

Un PWA para talleres de confección que **nunca pierde un bulto**. Diseñado para operar con conectividad intermitente o nula. Los operarios registran producción contra IndexedDB (Dexie) y sincronizan a Supabase con idempotencia garantizada por `local_id`.

[Estado: Producción](https://img.shields.io/badge/Estado-Producción-blue)
[Arquitectura: Offline First](https://img.shields.io/badge/Arquitectura-Offline_First-emerald)
[Stack: React 19 + Vite + Supabase](https://img.shields.io/badge/Stack-React_19_|_Vite_|_Supabase-646CFF)
[CI Pipeline](https://github.com/Lamk-S/sewing-system/actions/workflows/ci.yml/badge.svg)
[CodeQL](https://github.com/Lamk-S/sewing-system/actions/workflows/codeql.yml/badge.svg)

![LamkSew Admin Dashboard](./docs/images/3-admin-dashboard.png)

## Problema y Solución

**Problema:** El pago a destajo por operación (ej. Cerrar Costados $0.12) se pierde cuando el WiFi del taller falla. Sistemas cloud puros bloquean el registro. Papel genera doble pago y pérdida.

**Solución LamkSew:**
1. **Offline-First real:** `RegistroTrabajador.tsx` y `TurnoManager.tsx` escriben en Dexie con `sync_status='pending'` y `local_id=UUIDv4`.
2. **Lectura reactiva:** `useLiveQuery` muestra historial instantáneo sin red.
3. **Sync resiliente:** `useSyncCatalogs.ts` detecta `window.online`, hace `upsert(..., onConflict: 'local_id')` bulk y fallback uno-a-uno si falla. Si reconecta tras perder el ACK, no duplica.
4. **Anti-fraude DB:** Trigger `validar_integridad_turno()` calcula `total_horas` server-side, marca `es_anomalo` si >14h, <0 o `hora_fin` en futuro +30min. Trigger `validar_precio_produccion()` congela `precio_aplicado` desde `operaciones.precio_fijo`, bloqueando manipulación retroactiva.

## Características Validadas en Código

- **Operario 100% offline:** Prendas/Operaciones/Colores filtradas por `activo=true` desde Dexie v5 (`[id+activo]`, `[prenda_id+activo]`). Registro con validación de `cantidad>0`, `operacionId`, `colorId`, turno obsoleto.
- **Turnos:** Inicia con `fecha = America/Lima` vía `getLocalDateString()`, calcula `elapsed` en vivo con `setInterval(1s)` y `formatElapsed()`. Alerta de turno desfasado.
- **Dashboard Trabajador:** `Dashboard.tsx` calcula `ganadoHoy`, `tarifa $/h`, evolución Lunes-Sábado con `obtenerInicioSemana()`, usando `precio_aplicado`.
- **Admin:** `AdminDashboard.tsx` con LIMIT 5000, filtros por rango y operario, Centro de Alertas (turnos abiertos antiguos, anomalos, registros sin turno, precio cero), Ranking y Eficiencia, tabs persistidos con `usePersistentTab`. Export a Excel con 2 hojas (Resumen + Detalle) y PDF con `jspdf-autotable`.
- **Catálogos:** `useAdmin` envuelve `useCrud` (React Query `staleTime: 2min`, `refetchOnWindowFocus:false`, toasts). Soft-delete vía `activo`.
- **PWA:** `vite-plugin-pwa` con cache de assets.

## Arquitectura y Flujo

```mermaid
flowchart TD
    subgraph Client [PWA - React 19]
        UI[Pages: Login, Registro, Turno, Historial, Dashboard]
        ADMIN[Admin: Dashboard, HistorialGlobal, Prendas/Operaciones/Colores]
        HOOKS[useSyncCatalogs + useAdmin + usePersistentTab + useLiveQuery]
        DEXIE[(Dexie SewingDB v5)]
        QC[TanStack Query Client]
    end
    subgraph Backend [Supabase]
        AUTH[Auth JWT]
        API[PostgREST]
        DB[(Postgres + RLS + Triggers)]
    end

    UI --> HOOKS
    HOOKS --> DEXIE
    DEXIE -- on online -> upsert local_id --> API
    API --> DB
    ADMIN --> QC --> API
    HOOKS -- Sync Down activo=true --> DEXIE
```

### Mecánica Offline-First (Código Real)

1. **Sync Down:** `useSyncCatalogs.triggerSync()` descarga `prendas/operaciones/colores` donde `activo=true`, transacción `db.transaction('rw', ...) clear + bulkPut`.
2. **Write Local:** `db.registros_produccion.add({local_id: crypto.randomUUID(), sync_status:'pending', precio_aplicado: operacion.precio_fijo})`.
3. **Sync Up:** Lee `where('sync_status').equals('pending')`, `upsert(payload, {onConflict:'local_id'})`, `bulkUpdate` a `synced`. Toast de items subidos.
4. **Seguridad:** Views `v_resumen_diario`, `v_ranking_trabajadores` con `security_invoker=true`.

## Stack Técnico Real

**Frontend:** React 19, TS 5, Vite 6, React Router, Dexie 4 + dexie-react-hooks, TanStack Query v5 (retry:1, stale 2min), Tailwind v4, Radix UI, Lucide, Sonner toasts, `exceljs` + `file-saver` + `jspdf` (dynamic import), `date: America/Lima`.

**Backend:** Supabase (Postgres), `rol_usuario` enum, RLS, `get_user_rol()` SECURITY DEFINER, triggers `tr_validar_turno` y `tr_validar_precio_produccion`.

**Testing & CI:** Vitest + RTL + `fake-indexeddb/auto`, `crypto.randomUUID` mock, Supabase mock, `renderWithProviders` (QueryClient retry:false). GitHub Actions `ci.yml` (pnpm 9, Node 22, VITE_SUPABASE_URL/ANON_KEY mock, typecheck, lint, test, build). CodeQL semanal lunes 02:30 UTC. Dependabot npm semanal minor+patch.

## Requisitos e Instalación

1. Clonar el repositorio:

```bash
git clone https://github.com/Lamk-S/sewing-system.git
cd sewing-system

```

2. Instalar dependencias:

```bash
pnpm install

```

3. Configurar variables de entorno:
Duplicar el archivo `.env.example` como `.env` e ingresar las credenciales de Supabase:

```env
VITE_SUPABASE_URL="tu_url"
VITE_SUPABASE_ANON_KEY="tu_anon_key"

```

4. Scripts principales:

```bash
pnpm dev       # Inicia el servidor de desarrollo
pnpm check     # Ejecuta la suite local completa (Tipos, Lint, Tests y Build)
pnpm build     # Genera el build de producción

```

## Seguridad en Base de Datos (Implementado)

- **RLS:** `perfiles`: lectura global, update solo `id=auth.uid()`, admin all. `prendas/operaciones/colores`: select true, admin all. `registros_produccion`: select `trabajador_id=auth.uid() OR admin`, insert `trabajador_id=auth.uid()`, update por upsert idempotente. `turnos`: select `trabajador_id=auth.uid() OR admin`, all para dueño.
- **Triggers:** `validar_integridad_turno` audita tiempo, `validar_precio_produccion` garantiza `precio_aplicado`.
- **Views:** `security_invoker=true` para que RLS aplique.
- **No service_role en frontend.**

## Documentación Técnica

Para entender el diseño y las decisiones arquitectónicas del sistema, consulta la documentación interna:

* [Arquitectura del Sistema](./docs/architecture.md): Capas, flujos de datos y roles.
* [Arquitectura Offline-First](./docs/offline-first.md): Qué funciona sin internet y cómo reacciona la aplicación.
* [Sincronización de Datos](./docs/sync.md): Mecanismo de resolución de conflictos, idempotencia (`local_id`) y casos límite.
* [Seguridad y Auth](./docs/security.md): RLS, modelo de amenazas y protección de datos.
* [ADRs (Decisiones Arquitectónicas)](./docs/decisions): Justificaciones de ingeniería (ej. por qué IndexedDB vs Zustand).

## Roadmap y Estado del Proyecto

El proyecto es totalmente funcional para los flujos principales, pero sigue evolucionando. Consulta nuestro [ROADMAP.md](./ROADMAP.md) para ver el progreso detallado, incluyendo implementaciones futuras como Testing E2E con Playwright y el despliegue de una Live Demo automatizada.

## Contribución y Open Source

Este proyecto es Open Source. Si deseas contribuir (reportar bugs, sugerir funcionalidades o mejorar el código), por favor lee nuestra [Guía de Contribución](./CONTRIBUTING.md) y nuestro [Código de Conducta](./CODE_OF_CONDUCT.md).

**Recuerda:** Cualquier PR que afecte flujos de trabajo debe mantener compatibilidad estricta con el entorno **Offline-First**.

## Licencia

Este proyecto está distribuido bajo la licencia MIT. Consulta el archivo [LICENSE](./LICENSE) para más información.

---

*Este proyecto está diseñado y desarrollado para resolver problemas reales de conectividad en la industria manufacturera latinoamericana.*
