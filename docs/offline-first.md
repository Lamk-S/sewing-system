# Arquitectura Offline-First

## 1. Decisión / Componente
**Captura Operativa de Planta Sin Dependencia de Red (`SewingDatabase` / Dexie.js)**

## 2. Problema que resuelve (Research)
Un operario de costura tiene las manos ocupadas manipulando paquetes de piezas (bultos) entre máquinas rectas, remalladoras y recubridoras. En planta no puede esperar spinners de red de 3 segundos ni perder un bulto si el router del taller se reinicia. El registro completo debe ejecutarse en **menos de 5 segundos** y con **mínima interacción táctil**.

## 3. Flujo y Estados (Architect)

```mermaid
flowchart TD
    A[Ingreso a Vista Operario] --> B{¿Tiene turno abierto hoy?}
    B -- No --> C[Estado: Sin Turno / CTA único 'Iniciar Turno']
    C --> D[Guarda turno en Dexie con hora_inicio local]
    B -- Sí --> E[Formulario RegistroBultoForm activo]
    D --> E
    E --> F[Selecciona Prenda -> Operación -> Color -> Talla -> Cantidad]
    F --> G[Tap en 'Registrar Bulto']
    G --> H[Escribe en IndexedDB con local_id + sync_status='pending']
    H --> I[useLiveQuery actualiza HistorialTicket al instante]

```

**Capacidades por Modo de Conectividad:**

| Capacidad | Sin Conexión (Offline) | Con Conexión (Online) |
| --- | --- | --- |
| Inicio / Cierre de Turno | Total (timestamp local + cálculo de horas) | Total + auditoría temporal `server_sync_time` |
| Registro de Bultos | Total (contra catálogo cacheado en IndexedDB) | Total + congelamiento inmediato de tarifa en BD |
| Consulta de Catálogos | Solo lectura de última sincronización válida | Actualización automática en segundo plano |
| Historial del Día | Lectura reactiva desde Dexie (`hoy_taller()`) | Lectura reactiva + reconciliación de estado `synced` |
| Login / Cambio de Usuario | No disponible (requiere JWT inicial válido) | Autenticación Supabase Auth |
| Panel Administrador / Excel | No disponible (solo lectura online) | Consultas consolidadas vía TanStack Query |

**Estados de la Pantalla Operativa:**

* **default:** Turno abierto activo; formulario listo con última prenda/lote preseleccionados para acelerar lotes repetitivos.
* **loading:** Hidratación inicial de IndexedDB (`AppSkeleton`).
* **empty:** Turno iniciado pero `0` bultos registrados en la fecha `hoy_taller()`.
* **offline:** Banner discreto de estado sin red; cero bloqueo de controles de captura.
* **error:** Catálogo vacío en primer uso sin internet (requiere 1 conexión inicial) o error `LK00x` en sincronización.
* **success:** Confirmación táctil/visual inmediata en `HistorialTicket` tras cada inserción local.

## 4. Especificación UI (UI + Design System)

* **Tokens semánticos:**
* Superficie de captura: `bg-card border-border text-foreground`
* Acción primaria de registro: `bg-primary text-primary-foreground hover:bg-primary/90`
* Selector de tallas (`TallaSelector.tsx`): botones segmentados con estado activo `bg-primary text-primary-foreground` e inactivo `bg-muted text-muted-foreground`.


* **Componentes:** `TurnoManager.tsx`, `TurnoCard.tsx`, `RegistroBultoForm.tsx`, `TallaSelector.tsx`, `ColorDot.tsx`, `HistorialTicket.tsx`.
* **Variante responsive:** Mobile-first (`360px` a `768px`) en columna única; controles de entrada en la mitad inferior de la pantalla para alcance con el pulgar.

## 5. Checklist Accesibilidad (A11y)

* **Touch Targets:** Todos los botones de talla (`Única`, `XS`, `S`, `M`, `L`, `XL`, `XXL`), color y envío tienen altura mínima de `44px` (`min-h-11`) y separación mínima de `8px` (`gap-2`) para uso con dedos enguantados o transpirados.
* **Contraste:** Etiquetas y valores numéricos (`tabular-nums`) cumplen contraste `>= 4.5:1`.
* **Teclado y Focus:** Orden de tabulación secuencial lógico con anillo visible `focus-visible:ring-2 focus-visible:ring-ring`.

## 6. Trade-off documentado (Product)

* **Qué se sacrificó:** La edición o eliminación de bultos ya guardados por parte del operario.
* **Por qué:** Permitir editar o borrar bultos históricos abre brechas de fraude o borrado accidental en planta (reforzado en PostgreSQL con el trigger `LK004` y ausencia de política `DELETE` para trabajadores). Si el operario comete un error al digitar un bulto, lo reporta al administrador para su auditoría.