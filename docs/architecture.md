# Arquitectura del Sistema

LamkSew utiliza una arquitectura híbrida que separa estrictamente la experiencia transaccional del operario (**Offline-First**) de la experiencia analítica y de gestión del administrador (**Online / TanStack Query**).

## Capas de la Aplicación

1. **UI Layer (React 19 + Tailwind CSS v4 + Radix UI):** Componentes accesibles (WCAG 2.1 AA), estados de carga unificados (`AppSkeleton`), tablas ordenables/paginadas (`DataTable`) y rutas protegidas por rol (`RequireAdmin`, `RequireWorker`, `RequireAuth`).
2. **State & Data Fetching:**
   - **Operario:** Utiliza `useLiveQuery` de Dexie.js para reaccionar con latencia cero ante cualquier escritura o sincronización en IndexedDB.
   - **Administrador:** Utiliza TanStack Query v5 (`offlineFirst` network mode) para consultar, cachear y deduplicar reportes, métricas de eficiencia y alertas operativas desde Supabase.
3. **Persistencia Local (IndexedDB):** Gestionada por `SewingDatabase` (Dexie.js), almacenando catálogos activos (`prendas`, `operaciones`, `colores`), jornadas (`turnos`) y registros (`registros_produccion`) con estado de sincronización (`pending` / `synced`).
4. **Exportación Bajo Demanda:** Módulos de generación de reportes (`exportLiquidacionExcel.ts` y `exportUtils.ts`) cargados mediante `import()` dinámico para no penalizar el tiempo de carga inicial en dispositivos móviles de taller.
5. **Persistencia Remota (Supabase / PostgreSQL):** Fuente de verdad consolidada con políticas *Row Level Security* (RLS), triggers de auditoría temporal y vistas con `security_invoker = true`.

## Flujo de Datos

### Flujo del Trabajador (Desacoplado)
El operario nunca bloquea su trabajo esperando respuesta de red; toda captura se persiste primero en local.

```mermaid
flowchart LR
    UI[React UI] --> |Guarda con local_id| DEXIE[(IndexedDB)]
    DEXIE --> |useLiveQuery| UI
    DEXIE --> |Sync Background Upsert| SUPA[(Supabase)]

```

### Flujo del Administrador (Analítico)

El administrador consulta datos consolidados para liquidación, detección de anomalías y mantenimiento de catálogos.

```mermaid
flowchart LR
    UI[React UI] <--> |TanStack Query| SUPA[(Supabase)]
    UI --> |Import Dinámico| EXPORT[ExcelJS / jsPDF]

```

## Dependencias Principales y su Rol

* **Vite + Vite PWA Plugin:** Empaqueta la aplicación y registra el Service Worker para cachear recursos estáticos y permitir arranque sin conexión.
* **Dexie.js:** Abstrae IndexedDB con transacciones atómicas (`rw`) e índices compuestos para consultas rápidas por trabajador y fecha.
* **TanStack Query v5:** Gestiona el caché de reportes administrativos y catálogos maestros.
* **ExcelJS & jsPDF:** Generan libros `.xlsx` multi-hoja con formato contable y reportes `.pdf` listos para planilla, cargándose únicamente cuando el usuario solicita exportar.
* **Supabase:** Provee autenticación JWT, API REST y seguridad a nivel de fila (RLS) en PostgreSQL.
