# LamkSew: Sistema de Producción y Destajo Offline-First

Un sistema web progresivo (PWA) diseñado para la gestión de producción, control de asistencia y liquidación de pagos a destajo en la industria de la confección. Construido para operar en entornos industriales con **conectividad intermitente o nula**, garantizando que los operarios nunca pierdan un registro de producción.

![Estado: Production Ready](https://img.shields.io/badge/Estado-Production_Ready-047857)
![Arquitectura: Offline First](https://img.shields.io/badge/Arquitectura-Offline_First-1E3A5F)
![Stack: React 19 + Supabase](https://img.shields.io/badge/Stack-React_19_|_Vite_|_Supabase-646CFF)
![CI Pipeline](https://github.com/Lamk-S/sewing-system/actions/workflows/ci.yml/badge.svg)

![LamkSew - Registrar bulto](./docs/images/1-worker-register.png)

## Capturas del Sistema

### Módulo del Operario (Offline-First)

| Registrar bulto (Escritorio) | Rendimiento (Móvil) |
| :---: | :---: |
| ![Registrar bulto](./docs/images/1-worker-register.png) | <img src="./docs/images/2-worker-performance-mobile.png" alt="Rendimiento móvil" width="280" /> |
| Menú lateral, formulario de prenda, operación, color, talla, lote y piezas, junto al panel de turno abierto, **Por enviar** y resumen de hoy. | Importe estimado de hoy, producción de los últimos 7 días, gráfico de barras y navegación inferior táctil. |

### Panel Administrativo

| Taller (Dashboard) | Turnos (Monitor) |
| :---: | :---: |
| ![Taller](./docs/images/3-admin-workshop.png) | ![Turnos](./docs/images/5-admin-shifts.png) |
| Filtros por período (**Hoy**, **7 días**, **30 días**), botón **Exportar liquidación** y tabla de producción por operario. | Sección **Hora por hora**, línea de tiempo de actividad y tabla de turnos recientes. |

| Registros (Historial Global) | Operaciones (Catálogo) |
| :---: | :---: |
| ![Registros](./docs/images/4-admin-records.png) | ![Operaciones](./docs/images/6-admin-operations.png) |
| Buscador por lote, operación u operario, filtros combinables por período/prenda/color y tabla de registros. | Lista de prendas a la izquierda y operaciones con precio fijo por pieza a la derecha. |

## El Problema y la Solución

**El Contexto:** En los talleres de confección textil, la remuneración a operarios se realiza comúnmente "a destajo" (por operación completada). La cobertura Wi-Fi en planta suele ser inestable, y depender de registros en papel o sistemas exclusivamente en la nube genera cuellos de botella, errores de cálculo y pérdida de trazabilidad.

**La Solución:** LamkSew es una PWA con persistencia local prioritaria. Los operarios inician su jornada y registran bultos (piezas, operaciones, colores, tallas y lotes) directamente en IndexedDB con retroalimentación instantánea. Cuando el dispositivo recupera conectividad, el motor de sincronización envía los registros pendientes a Supabase de forma idempotente y reconcilia las tarifas oficiales en servidor.

## Características Principales

- **100% Offline-First (Operarios):** Registro táctil rápido de bultos, control de turnos en tiempo real y lectura de catálogos sin conexión a internet.
- **Sincronización Resiliente e Idempotente:** Identificadores únicos locales (`local_id` UUIDv4) para evitar duplicidad durante los *upserts* asíncronos hacia PostgreSQL y aislamiento de errores determinísticos (`LK001`–`LK004`, `23505`).
- **Inmutabilidad Financiera y Anti-Fraude:** Congelamiento del precio unitario en PostgreSQL al momento de insertar el registro (`precio_aplicado`), bloqueo de edición retroactiva sobre bultos guardados y validaciones temporales contra manipulación del reloj del dispositivo (*Time Spoofing*) bajo zona horaria unificada de taller (`America/Lima`).
- **Centro de Alertas Operativas (Admin):** Detección automática de turnos abiertos de días anteriores, jornadas con duración anómala (`>12h` o `<=0h`), producción registrada sin asistencia y operaciones sin tarifa asignada.
- **Liquidación y Reportes Contables:** Panel gerencial con filtros combinables por período, operario, prenda y lote, con exportación dinámica bajo demanda a **Excel estructurado** (`Resumen Liquidación` + `Detalle Producción`) y **PDF**.
- **PWA Instalable:** Caché de activos estáticos y fuentes locales para arranque inmediato en tablets y móviles de taller.
- **Seguridad Zero Trust (RBAC + RLS):** Políticas *Row Level Security* en PostgreSQL que restringen lectura y escritura según el rol autenticado (`admin` / `trabajador`).


## Arquitectura y Flujo de Datos

El sistema separa estrictamente el flujo transaccional local del operario frente al flujo analítico en tiempo real del administrador.

```mermaid
flowchart TD
    subgraph Frontend [Aplicación Cliente - PWA]
        UI[React 19 Components]
        AUTH[Supabase Auth]
        DEXIE[(Dexie.js / IndexedDB)]
        QUERY[TanStack Query v5]
    end

    subgraph Backend [Supabase]
        SUPA_API[API REST / Auth]
        DB[(PostgreSQL con RLS + Triggers)]
    end

    UI --> AUTH
    AUTH <--> SUPA_API

    %% Flujo Operario (Offline-First)
    UI -- "Escritura (Offline/Online)" --> DEXIE
    UI -- "Lectura Reactiva (useLiveQuery)" --> DEXIE
    DEXIE -- "Sync Background Idempotente (local_id)" --> SUPA_API

    %% Flujo Admin (Online)
    UI -- "Lectura Analítica (Dashboard/Historial)" --> QUERY
    QUERY -- "Fetch Cacheado" --> SUPA_API

    SUPA_API <--> DB
```

### Mecánica Offline-First

1. **Sync Down (Catálogos):** Con conexión activa, el cliente sincroniza Prendas, Operaciones y Colores en IndexedDB mediante transacciones atómicas `rw` en Dexie.
2. **Escritura Local:** El operario registra su bulto con `local_id` (UUIDv4), tarifa estimada del catálogo local y estado `sync_status = 'pending'`.
3. **Sync Up y Reconciliación:** Al detectar conectividad (`online`), el trabajador de sincronización agrupa los registros pendientes y ejecuta `upsert` en Supabase usando `onConflict: 'local_id'`. PostgreSQL fija el `precio_aplicado` oficial vigente y el cliente reconcilia el registro local marcándolo como `'synced'` (o `'error'` ante rechazos de validación `LK00x`).

## Stack Tecnológico

**Frontend & Estado:**

* [React 19](https://react.dev/) + [TypeScript 5.9](https://www.typescriptlang.org/) + [Vite](https://vitejs.dev/)
* [Dexie.js](https://dexie.org/) (Persistencia reactiva sobre IndexedDB)
* [TanStack Query v5](https://tanstack.com/query/latest) (Gestión de caché y consultas analíticas del panel administrador)
* [Vite PWA](https://vite-pwa-org.netlify.app/) (Service Worker y manifiesto instalable)

**UI, Accesibilidad & Reportes:**

* [Tailwind CSS v4](https://tailwindcss.com/) con tokens semánticos
* Componentes accesibles basados en [Radix UI](https://www.radix-ui.com/) y [Lucide Icons](https://lucide.dev/)
* Exportación con carga dinámica (`import()`) mediante `exceljs`, `jspdf` y `file-saver`

**Backend (BaaS):**

* [Supabase](https://supabase.com/) (PostgreSQL + Auth JWT)
* Políticas RLS (*Row Level Security*), Triggers de auditoría financiera/temporal (`LK001`–`LK004`) y vistas SQL con `security_invoker = true`

**Testing & CI/CD:**

* [Vitest](https://vitest.dev/) + React Testing Library + `fake-indexeddb`
* [Playwright](https://playwright.dev/) (Pruebas End-to-End con simulación de modo offline)
* GitHub Actions (Pipeline CI/CD automatizado)

## Integración Continua (CI) y Calidad

Cada Push o Pull Request hacia `main` pasa por un *Quality Gate* automatizado que valida:

1. **Typechecking (`pnpm typecheck`):** Verificación estricta de tipos en modo `strict` contra el esquema tipado de Supabase.
2. **Análisis Estático (`pnpm lint`):** Validación de reglas de ESLint y React Hooks.
3. **Pruebas Unitarias y de Integración (`pnpm test:run`):** Verificación de reglas de negocio, cálculos de destajo y mutaciones offline en IndexedDB.
4. **Build de Producción (`pnpm build`):** Empaquetado optimizado con división de código y generación del Service Worker.
5. **Pruebas End-to-End (`pnpm test:e2e`):** Validación de flujos completos de operario y administrador con Playwright.

## Requisitos e Instalación

1. Clonar el repositorio:

```bash
git clone [https://github.com/Lamk-S/sewing-system.git](https://github.com/Lamk-S/sewing-system.git)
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

## Seguridad en Base de Datos

La aplicación aplica el principio de *Zero Trust* en el cliente. Toda autorización y auditoría crítica se ejecuta en PostgreSQL:

* **Aislamiento por Usuario (RLS):** Los operarios solo pueden leer e insertar sus propios turnos y registros (`trabajador_id = auth.uid()`), sin permisos de borrado sobre historial ni turnos.
* **Control de Roles:** Las mutaciones sobre catálogos (`prendas`, `operaciones`, `colores`) están restringidas mediante la función `get_user_rol() = 'admin'`.
* **Integridad de Planilla e Inmutabilidad:** El trigger `tr_validar_precio_produccion` asigna en servidor el `precio_aplicado` vigente al insertar y bloquea cualquier alteración posterior desde la API (`ERRCODE = 'LK004'`).
* **Control de Jornada y Reloj Único:** La función `public.hoy_taller()` unifica la fecha operativa en `America/Lima` e impide turnos abiertos duplicados por operario (`23505`).

## Documentación Técnica

Para entender el diseño y las decisiones arquitectónicas del sistema, consulta la documentación interna:

* [Arquitectura del Sistema](./docs/architecture.md): Capas, flujos de datos, reglas PostgreSQL y separación de roles.
* [Arquitectura Offline-First](./docs/offline-first.md): Capacidades sin red, captura rápida en planta y almacenamiento local.
* [Sincronización de Datos](./docs/sync.md): Idempotencia (`local_id`), reconciliación y manejo de errores `LK00x`.
* [Seguridad y Auth](./docs/security.md): Modelo de amenazas, RLS y protección de datos.
* [Plan de Live Demo](./docs/demo-planning.md): Arquitectura para entorno público efímero con auto-reset.
* [ADRs (Decisiones Arquitectónicas)](./docs/decisions): Registro de decisiones técnicas (`ADR-001` Dexie/IndexedDB, `ADR-002` Idempotencia `local_id`, `ADR-003` Congelamiento de tarifas en servidor).

## Roadmap

Consulta [ROADMAP.md](./ROADMAP.md) para revisar los hitos completados y las evoluciones planificadas.

## Contribución y Licencia

Las contribuciones son bienvenidas siguiendo la [Guía de Contribución](./CONTRIBUTING.md) y el [Código de Conducta](./CODE_OF_CONDUCT.md). Todo cambio debe preservar la compatibilidad con el flujo **Offline-First**.

Distribuido bajo licencia MIT. Consulta [LICENSE](./LICENSE) para más detalles.

---

*Este proyecto está diseñado y desarrollado para resolver problemas reales de conectividad en la industria manufacturera latinoamericana.*