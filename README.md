# LamkSew: Sistema de Producción y Destajo Offline-First

Aplicación web progresiva (PWA) para registrar producción, controlar turnos y liquidar pagos a destajo en talleres de confección. Está pensada para plantas con conectividad intermitente: el operario registra en el equipo aunque no haya red, y el envío al servidor ocurre con la aplicación abierta, la sesión iniciada y conexión disponible.

![Estado: Pre-1.0](https://img.shields.io/badge/Estado-Pre--1.0-B45309)
![Arquitectura: Offline First](https://img.shields.io/badge/Arquitectura-Offline_First-1E3A5F)
![Stack: React 19 + Supabase](https://img.shields.io/badge/Stack-React_19_|_Vite_|_Supabase-646CFF)
![CI Pipeline](https://github.com/Lamk-S/sewing-system/actions/workflows/ci.yml/badge.svg)

![LamkSew: pantalla Registrar bulto en escritorio](./docs/images/1-worker-register.png)

## El problema y la solución

En los talleres de confección se suele pagar a destajo, por operación completada. Con Wi-Fi inestable en planta, los registros en papel o los sistemas que solo funcionan en la nube generan demoras, errores de cálculo y pérdida de trazabilidad.

En LamkSew el operario inicia su turno y registra bultos (operación, color, talla, lote y cantidad) directamente en IndexedDB. Cuando hay conexión, la aplicación envía los pendientes a Supabase, donde PostgreSQL fija la tarifa oficial de cada bulto.

## Características principales

- **Captura sin conexión (operario):** registro de bultos y turnos sin red. Requiere haber iniciado sesión y descargado los catálogos con conexión al menos una vez.
- **Envío con identificadores locales:** cada bulto y cada turno llevan un `local_id` con restricción `UNIQUE` en PostgreSQL, que evita duplicados al reenviar. Un bulto rechazado por datos o permisos queda en «No se pudo enviar» y no detiene al resto.
- **Tarifa fijada en el servidor:** `precio_aplicado` se asigna al insertar el bulto en Supabase y la API no permite modificar un bulto guardado.
- **Validación de turnos:** el servidor calcula las horas y marca como anómalos los turnos de más de 12 h, de menos de 6 minutos o con hora de fin a más de 30 minutos en el futuro. La fecha de taller usa `America/Lima`.
- **Panel de administración:** resumen del taller, operarios, turnos abiertos y anómalos, registros con filtros y catálogos de prendas, operaciones y colores. Requiere conexión.
- **Exportación:** liquidación a Excel (hojas `Resumen` y `Detalle`, con valores numéricos) y a PDF.
- **PWA instalable:** los archivos de la aplicación quedan en caché en el dispositivo.
- **Seguridad:** acceso por rol (`admin` / `trabajador`) con *Row Level Security* en PostgreSQL.

## Capturas

### Operario

**Registrar bulto (escritorio).** Formulario de prenda, operación, color, talla, lote y piezas, con el turno abierto, los bultos por enviar y el resumen de hoy en el panel derecho.

![Registrar bulto: formulario y panel de turno, por enviar y resumen de hoy](./docs/images/1-worker-register.png)

**Rendimiento (móvil).** Importe estimado de hoy, producción de los últimos 7 días y gráfico de barras, con la navegación inferior.

![Rendimiento en móvil: importe estimado de hoy y producción de los últimos 7 días](./docs/images/2-worker-performance-mobile.png)

### Administración

**Taller.** Resumen con los filtros Hoy, 7 días y 30 días, el botón Exportar liquidación y la producción por operario.

![Taller: filtros de período, exportación de liquidación y producción por operario](./docs/images/3-admin-workshop.png)

**Registros.** Buscador por lote, operación u operario, filtros y tabla de registros.

![Registros: buscador, filtros y tabla de registros de producción](./docs/images/4-admin-records.png)

**Turnos.** Sección Hora por hora, línea de tiempo y tabla de turnos recientes.

![Turnos: hora por hora, línea de tiempo y turnos recientes](./docs/images/5-admin-shifts.png)

**Operaciones.** Lista de prendas a la izquierda y operaciones con precio por pieza a la derecha.

![Operaciones: prendas y operaciones con precio por pieza](./docs/images/6-admin-operations.png)

## Limitaciones conocidas

| Limitación | Qué hacer mientras tanto |
| --- | --- |
| El importe que ve el operario es una estimación y el equipo no la actualiza con la tarifa fijada por el servidor | Usar el panel de administración para liquidar |
| En equipos compartidos, los pendientes de un operario se intentan enviar con la sesión de quien esté conectado | No cambiar de usuario mientras haya tickets o turnos sin enviar |
| Un conflicto de turnos puede mostrarse como enviado sin estar en el servidor | El administrador debe revisar los turnos al cierre del día |
| Un ticket rechazado no se puede descartar y sigue sumando en los totales del equipo | Ver el procedimiento en el [Runbook](./docs/runbook.md) |
| Los scripts SQL 00 a 05 todavía no están versionados: el backend no se puede reproducir por completo desde este repositorio | Solicitarlos al mantenedor |

El detalle técnico está en [Sincronización](./docs/sync.md) y el orden de trabajo en el [Roadmap](./ROADMAP.md).

## Arquitectura y flujo de datos

```mermaid
flowchart TD
    subgraph Frontend [Aplicación cliente - PWA]
        UI[Componentes React 19]
        AUTH[Supabase Auth]
        DEXIE[(Dexie / IndexedDB)]
        QUERY[TanStack Query v5]
        SYNC[Módulos de envío]
    end

    subgraph Backend [Supabase]
        API[API REST / Auth]
        DB[(PostgreSQL con RLS y disparadores)]
    end

    UI --> AUTH
    AUTH <--> API
    UI -- "Captura y lectura local" --> DEXIE
    DEXIE --> SYNC
    SYNC -- "local_id" --> API
    UI -- "Panel admin y Rendimiento" --> QUERY
    QUERY --> API
    API <--> DB
```

1. **Descarga de catálogos:** con sesión y conexión, la aplicación reemplaza en IndexedDB las prendas, operaciones y colores activos.
2. **Escritura local:** el bulto se guarda con `local_id`, la tarifa estimada del catálogo local y `sync_status = 'pending'`.
3. **Envío:** se intenta al guardar un bulto o al iniciar o terminar un turno, y se repite cada 30 segundos y al recuperar la red. PostgreSQL fija `precio_aplicado`.

## Stack tecnológico

**Frontend y estado**

* [React 19](https://react.dev/), [TypeScript 5.9](https://www.typescriptlang.org/) en modo `strict` y [Vite](https://vitejs.dev/)
* [Dexie.js](https://dexie.org/) sobre IndexedDB
* [TanStack Query v5](https://tanstack.com/query/latest) para el panel de administración y la vista Rendimiento del operario
* [Vite PWA](https://vite-pwa-org.netlify.app/) (service worker y manifiesto)

**Interfaz y reportes**

* [Tailwind CSS v4](https://tailwindcss.com/)
* [Radix UI](https://www.radix-ui.com/) en diálogos y menús, e iconos [Lucide](https://lucide.dev/)
* `exceljs`, `jspdf`, `jspdf-autotable` y `file-saver` para las exportaciones

**Backend**

* [Supabase](https://supabase.com/): PostgreSQL y autenticación
* Políticas RLS, disparadores de validación y funciones SQL de consulta para el administrador

**Pruebas e integración continua**

* [Vitest](https://vitest.dev/), React Testing Library y `fake-indexeddb`
* [Playwright](https://playwright.dev/) para el flujo sin conexión
* GitHub Actions

## Requisitos e instalación

Se necesita Node.js 22 y pnpm 9 o superior.

1. Clonar el repositorio:

```bash
git clone https://github.com/Lamk-S/sewing-system.git
cd sewing-system
```

2. Instalar dependencias:

```bash
pnpm install
```

3. Copiar `.env.example` como `.env` y completar las credenciales públicas de Supabase:

```env
VITE_SUPABASE_URL="tu_url"
VITE_SUPABASE_ANON_KEY="tu_anon_key"
```

4. Preparar la base de datos según el orden de scripts del [Runbook](./docs/runbook.md#4-preparar-una-base-de-supabase-desarrollo-o-demo). Los scripts SQL 00 a 05 todavía no están en el repositorio; se solicitan al mantenedor.

5. Levantar el proyecto:

```bash
pnpm dev       # servidor de desarrollo
pnpm build     # build de producción
pnpm preview   # sirve el build localmente
```

La aplicación debe servirse por HTTPS o desde `localhost`. Por HTTP en una dirección de red local, el navegador no genera UUID y el servidor rechaza los registros.

## Verificación

```bash
pnpm lint
pnpm test:run
pnpm test:e2e
pnpm build
```

La comprobación de tipos la realiza `pnpm build`. El script `pnpm typecheck` no revisa archivos con la configuración actual.

La integración continua (`.github/workflows/ci.yml`) se ejecuta en cada push o Pull Request hacia `main`: instala dependencias y corre `typecheck`, `lint`, `test:run` y `build`. No ejecuta las pruebas de Playwright.

## Seguridad en base de datos

El cliente no se considera confiable: la autorización se aplica en PostgreSQL.

* Los operarios leen, insertan y actualizan solo sus turnos y registros, sin permiso de borrado.
* Solo el administrador modifica catálogos y perfiles ajenos.
* Un índice único impide dos turnos abiertos del mismo operario.
* El servidor no valida las fechas de trabajo ni de creación que envía el cliente.

Más detalle en [Seguridad](./docs/security.md). Para reportar una vulnerabilidad, ver [SECURITY.md](./SECURITY.md).

## Documentación

* [Arquitectura del sistema](./docs/architecture.md)
* [Arquitectura offline-first](./docs/offline-first.md)
* [Sincronización](./docs/sync.md)
* [Seguridad](./docs/security.md)
* [Diccionario de datos](./docs/database-dictionary.md)
* [Dominio textil](./docs/domain-textile.md)
* [Runbook operativo](./docs/runbook.md)
* [Decisiones de arquitectura](./docs/decisions): ADR-001 a ADR-003

## Roadmap y cambios

Ver [ROADMAP.md](./ROADMAP.md) y [CHANGELOG.md](./CHANGELOG.md).

## Contribución y licencia

Las contribuciones siguen la [Guía de contribución](./CONTRIBUTING.md) y el [Código de conducta](./CODE_OF_CONDUCT.md).

Distribuido bajo licencia MIT. Ver [LICENSE](./LICENSE).