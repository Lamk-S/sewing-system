# Arquitectura del sistema

Describe la arquitectura actual de LamkSew. La sincronización está en [sync.md](./sync.md), la seguridad en [security.md](./security.md) y el esquema de datos en [database-dictionary.md](./database-dictionary.md).

## 1. Decisión

**Arquitectura híbrida: captura transaccional local para el operario y consulta consolidada en línea para el administrador.**

## 2. Problema que resuelve

Los equipos de la línea de producción tienen conectividad intermitente. La oficina necesita reportes con totales exactos, detección de turnos anómalos y exportación contable, sin que eso interfiera con la captura en planta.

## 3. Estructura y flujo

```mermaid
flowchart TD
    subgraph Client [PWA cliente - React 19 + TypeScript]
        UI[Pantallas: WorkerLayout / AdminLayout]
        AUTH[AuthProvider / Supabase Auth]
        DEXIE[(SewingDB - Dexie / IndexedDB)]
        SYNC[Módulos de envío: useSyncCatalogs, registrosSync, turnosSync]
        TQ[TanStack Query v5]
        EXP[Exportación: ExcelJS / jsPDF]
    end

    subgraph Backend [Supabase / PostgreSQL]
        API[PostgREST + JWT]
        RLS[Políticas RLS + get_user_rol]
        TRG[Disparadores: tr_validar_turno / tr_validar_precio_produccion]
        FN[Funciones: hoy_taller / admin_resumen_operarios / admin_registros]
    end

    UI --> AUTH
    AUTH <--> API
    UI -- "Captura y lectura local" --> DEXIE
    DEXIE --> SYNC
    SYNC -- "local_id" --> API
    UI -- "Panel admin y Rendimiento" --> TQ
    TQ <--> API
    UI -- "Exportación bajo demanda" --> EXP
    API --> RLS --> TRG
    API --> FN
```

### Capas de `src/`

| Carpeta | Contenido |
| --- | --- |
| `src/app/` | `App.tsx` (proveedores y ejecución del envío) y `RoutesApp.tsx` (rutas y guardas por rol). |
| `src/shared/auth/` | `AuthProvider`, `auth-context` y `useAuth`: sesión, perfil y cierre de sesión. |
| `src/features/production/` | Flujo del operario: pantallas (`RegistroTrabajador`, `TurnoManager`, `ProduccionHistory`, `RendimientoTrabajador`), `components/`, hooks (`useTurno`, `useRegistrosLocales`, `useRendimiento`), `services/operarioService.ts` y `utils/`. |
| `src/features/admin/` | Panel de administración: Taller (`AdminDashboard`), `OperariosAdmin`, `TurnosAdmin`, `HistorialGlobal` (Registros), catálogos (`PrendasAdmin`, `OperacionesAdmin`, `ColoresAdmin`), `services/adminService.ts` y exportación (`utils/exportLiquidacion.ts`, `utils/libroLiquidacion.ts`). |
| `src/shared/lib/` | `db.ts` (Dexie), `supabase.ts`, envío (`registrosSync.ts`, `turnosSync.ts`), `queryClient.ts`, `format.ts` y `exportUtils.ts`. |
| `src/shared/hooks/` | `useSyncCatalogs.ts` (descarga de catálogos y ciclo de envío), `useAdmin.ts` (consultas del panel), `useEstadoRed.ts` y `useReloj.ts`. |
| `src/shared/components/` | `layout/` (`AdminLayout`, `WorkerLayout`, `BotonCerrarSesion`) y `ui/`. |
| `src/types/supabase.ts` | Tipos generados de la base de datos. No se edita a mano. |

### Responsabilidades

| Pieza | Papel actual |
| --- | --- |
| Dexie (`SewingDB`) | Origen de lectura y escritura de turnos y bultos del operario, y copia local de los catálogos. |
| `useTurno`, `useRegistrosLocales` | Leen Dexie. `useRegistrosLocales` se actualiza con el evento interno `lamksew:sync` que emiten los módulos de envío. |
| `useRendimiento` | Combina datos de Dexie con consultas al servidor (`operarioService.ts`) mediante TanStack Query. Sin conexión usa solo lo guardado en el equipo. |
| TanStack Query | Consultas del panel de administración (`useAdmin`) y la vista Rendimiento del operario. No se persiste en disco y se vacía al cerrar sesión. Configuración: sin recarga al volver el foco ni la red, un reintento y datos frescos durante 2 minutos. |
| `adminService.ts` | Consultas y escrituras del administrador, incluidas las funciones SQL `admin_resumen_operarios` y `admin_registros`. |
| `operarioService.ts` | Lecturas del operario al servidor (registros, turnos y turno abierto). Devuelve vacío si no hay conexión. |
| Módulos de envío | `registrosSync.ts` y `turnosSync.ts` envían un ticket o un turno; `useSyncCatalogs.ts` descarga catálogos y ejecuta el ciclo. Ver [sync.md](./sync.md). |
| `AuthProvider` | Sesión de Supabase y perfil. Guarda una copia del perfil en `localStorage` para decidir la pantalla sin conexión; los permisos los aplica Supabase. |

### Reglas de negocio aplicadas en PostgreSQL

1. **Fecha de taller (`public.hoy_taller()`):** la fecha operativa se calcula en `America/Lima`; la zona está escrita dentro de la función.
2. **Un turno abierto por operario:** el índice único parcial `uq_turno_abierto_por_trabajador` rechaza un segundo turno abierto con `23505`.
3. **Turnos anómalos (`tr_validar_turno`):** al cerrar un turno, calcula `total_horas` y marca `es_anomalo` si la duración es `<= 0`, `< 0.1 h` o `> 12 h`, o si la hora de fin supera en más de 30 minutos la hora del servidor. La marca no es inalterable: ver [security.md](./security.md).
4. **Integridad de producción (`tr_validar_precio_produccion`):** al insertar un bulto fija `precio_aplicado` con la tarifa vigente de la operación y normaliza `lote` (mayúsculas, sin espacios en los extremos, vacío como nulo). Con sesión de usuario, un `UPDATE` que cambie trabajador, operación, color, cantidad, talla, fecha o lote se rechaza con `LK004`; los demás campos se restauran. No valida `fecha_trabajo`, `created_at` ni que la operación esté activa.
5. **Agregaciones del administrador:** `admin_resumen_operarios` y `admin_registros` suman en el servidor porque Supabase devuelve como máximo 1000 filas por consulta. Son `SECURITY INVOKER` y respetan RLS.

**La tarifa se fija cuando el bulto se inserta en el servidor, no cuando se registra en el equipo.** Un bulto capturado sin conexión antes de un cambio de tarifa y enviado después recibe la tarifa vigente en el momento del envío.

## 4. Limitaciones conocidas

- **Accesos directos a datos desde componentes visuales.** `RegistroTrabajador.tsx` consulta Supabase para los catálogos y escribe en Dexie, y `ProduccionHistory.tsx` actualiza Dexie. Los accesos de hooks, servicios, `AuthProvider` y módulos de envío son los previstos. `RegistroBultoForm` y `SelectorColor` solo importan el tipo `CatalogItem`.
- **Código sin uso:** `useCrud.ts`, `usePersistentTab.ts` y `DataTable.tsx` no los importa ningún archivo de `src/`.
- **Importes en el cliente:** se calculan con `number` y redondeo local; el servidor usa `DECIMAL`.

Seguimiento: [ROADMAP.md](../ROADMAP.md), prioridad alta (capa de servicios y cálculo de dinero).

## 5. Interfaz

* **Tokens (Tailwind CSS v4):** definidos en `src/index.css`. Varios componentes usan también valores hexadecimales directos.
* **Componentes base** (`src/shared/components/ui/`): `AdminTable`, `AppSkeleton`, `ColorDot`, `ConfirmDialog`, `DataTable`, `LamkSewLogo`, `Switch`, `SyncBadge`, `TallaSelector`, `TicketPerforation` y los componentes `badge`, `button`, `card`, `dialog`, `input`, `label`, `table` y `tabs`.
* **Adaptación a pantalla:** `WorkerLayout` usa barra inferior en móvil, riel lateral en tableta y barra lateral en escritorio. `AdminLayout` usa navegación lateral y tablas de alta densidad.

## 6. Accesibilidad

* **Estructura:** `WorkerLayout` y `AdminLayout` declaran `<aside>`, `<nav>` y `<main>`, con enlace para saltar al contenido.
* **Tablas del administrador:** `AdminTable` usa encabezados `<th>`; en pantallas estrechas se muestra como bloques y desde el ancho `md` con desplazamiento horizontal.
* **Diálogos:** `dialog.tsx` y el menú móvil del administrador usan Radix UI. `ConfirmDialog` es propio: declara `role="dialog"` y `aria-modal`, enfoca el botón de confirmar al abrirse y se cierra con `Escape`; no implementa trampa de foco.
* **Medición:** no hay mediciones registradas de contraste ni de foco. `lighthouserc.cjs` define los umbrales de Lighthouse (accesibilidad 0.9 y rendimiento 0.7 como advertencia, PWA 1 como error); se ejecuta con `pnpm lighthouse` y no forma parte de CI.

## 7. Trade-off

* **Qué se sacrificó:** un único motor de estado para toda la aplicación.
* **Por qué:** Dexie permite consultas por índices simples y transacciones sobre IndexedDB para la captura local (ver ADR-001), y TanStack Query resuelve las consultas paginadas del administrador y la vista Rendimiento.