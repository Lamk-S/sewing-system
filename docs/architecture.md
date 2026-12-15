# Arquitectura del Sistema

## 1. Decisión / Componente
**Arquitectura Híbrida Desacoplada: Transaccional Local (Operario) + Analítica Consolidada (Administrador)**

## 2. Problema que resuelve (Research)
Los dispositivos de línea en planta tienen hardware limitado y conectividad intermitente, mientras que la oficina de administración requiere reportes financieros exactos, detección de anomalías de jornada (`>12h` o `<=0h`) y exportación contable multi-hoja sin degradar la experiencia de captura en planta.

## 3. Flujo y Estados (Architect)

```mermaid
flowchart TD
    subgraph Client [PWA Cliente - React 19 + TypeScript]
        UI[Capas UI: WorkerLayout / AdminLayout]
        AUTH[AuthProvider / Supabase Auth]
        DEXIE[(SewingDatabase - Dexie / IndexedDB)]
        TQ[TanStack Query v5]
        EXP[Módulos Lazy: ExcelJS / jsPDF]
    end

    subgraph Backend [Supabase / PostgreSQL]
        API[PostgREST + JWT]
        RLS[Políticas RLS + get_user_rol]
        TRG[Triggers: hoy_taller / validar_integridad_turno / validar_precio_produccion]
        VIEWS[Vistas security_invoker: v_resumen_*, v_ranking_*, v_eficiencia_*]
    end

    UI --> AUTH
    AUTH <--> API
    UI -- "Escritura/Lectura Instantánea" --> DEXIE
    DEXIE -- "Sync Background Idempotente (local_id)" --> API
    UI -- "Consultas Gerenciales" --> TQ
    TQ <--> API
    UI -- "import() bajo demanda" --> EXP
    API --> RLS --> TRG --> VIEWS

```

### Mapa de Capas en `src/`

* `src/app/`: Enrutamiento principal (`RoutesApp.tsx`) y guardas de acceso por rol.
* `src/features/production/`: Flujo offline-first del operario (`TurnoManager`, `RegistroTrabajador`, `RegistroBultoForm`, `HistorialTicket`, `RendimientoChart`) y utilidades de cálculo (`metrics.ts`, `time.ts`, `date.ts`).
* `src/features/admin/`: Gestión de catálogos (`PrendasAdmin`, `OperacionesAdmin`, `ColoresAdmin`), control de asistencia (`TurnosAdmin`, `GanttTurnos`), auditoría (`HistorialGlobal`, `OperariosAdmin`) y exportación (`exportLiquidacionExcel.ts`).
* `src/shared/lib/`: Persistencia local (`db.ts`), cliente remoto (`supabase.ts`), configuración de caché (`queryClient.ts`) y exportadores (`exportUtils.ts`).
* `src/shared/hooks/`: Sincronización de catálogos (`useSyncCatalogs.ts`), operaciones CRUD (`useCrud.ts`), consultas admin (`useAdmin.ts`) y persistencia de pestañas (`usePersistentTab.ts`).

### Reglas de Negocio Enforced en PostgreSQL

1. **Reloj Único de Taller (`public.hoy_taller()`):** Toda fecha operativa se calcula en zona horaria `America/Lima` para evitar saltos de día a las 19:00 hora local (00:00 UTC).
2. **Turno Único Activo:** Índice único parcial `uq_turno_abierto_por_trabajador` impide que un operario tenga dos turnos abiertos simultáneamente (`23505`).
3. **Detección de Anomalías (`tr_validar_turno`):** Marca `es_anomalo = true` si `total_horas <= 0`, `total_horas > 12` o `hora_fin > NOW() + 30 min` (*Time Spoofing*). Una vez marcado como anómalo, no puede limpiarse desde la API.
4. **Inmutabilidad de Producción (`tr_validar_precio_produccion`):** Congela `precio_aplicado` en `INSERT`, normaliza `lote` en mayúsculas y bloquea mutaciones vía API (`LK004`).

## 4. Especificación UI (UI + Design System)

* **Tokens semánticos (Tailwind CSS v4):** Definidos en `src/index.css` (`--background`, `--foreground`, `--card`, `--primary`, `--muted`, `--destructive`, `--border`, `--ring`). Cero colores hexadecimales hardcodeados en componentes.
* **Componentes base (`src/shared/components/ui/`):** `AdminTable`, `DataTable`, `AppSkeleton`, `ConfirmDialog`, `Badge`, `Button`, `Card`, `Dialog`, `Tabs`.
* **Variante responsive:** `WorkerLayout` optimizado para móvil vertical; `AdminLayout` con navegación lateral/tabular y tablas de alta densidad para escritorio.

## 5. Checklist Accesibilidad (A11y)

* **Jerarquía semántica:** Landmarks `<main>`, `<nav>` y encabezados estructurados en ambos layouts.
* **Tablas administrativas:** `DataTable` y `AdminTable` implementan encabezados `<th>` con alcance explícito y controles de paginación/ordenamiento accesibles por teclado.
* **Diálogos modales:** `ConfirmDialog` y `Dialog` (Radix UI) gestionan trampa de foco (*focus trap*) y cierre con tecla `Escape`.

## 6. Trade-off documentado (Product)

* **Qué se sacrificó:** El uso de un único motor de estado/caché (ej. solo TanStack Query con persistencia) para toda la aplicación.
* **Por qué:** TanStack Query es ideal para vistas analíticas paginadas del administrador, pero Dexie.js (`useLiveQuery`) ofrece consultas indexadas por `(trabajador_id, fecha_trabajo)` y transacciones atómicas en IndexedDB indispensables para dispositivos de gama baja con cientos de bultos locales.