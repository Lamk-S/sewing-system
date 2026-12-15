# Estrategia de Sincronización

## 1. Decisión / Componente
**Motor Bidireccional de Sincronización (`useSyncCatalogs` + Sync Worker de Producción y Turnos)**

## 2. Problema que resuelve (Research)
En naves industriales con techos metálicos y maquinaria pesada, la señal Wi-Fi sufre microcortes constantes. Si el sistema pierde paquetes durante el envío o entra en bucles de reintento cuando una operación fue desactivada/inválida, el dispositivo Android de gama baja agota batería, bloquea el hilo principal y deja bultos sin liquidar.

## 3. Flujo y Estados (Architect)

### Sync Down (Catálogos: Prendas, Operaciones, Colores)
- Ejecutado al iniciar sesión y al recuperar evento `online`.
- Transacción atómica `rw` en Dexie (`clear()` + `bulkAdd()`). Si falla la red, IndexedDB ejecuta rollback automático para no dejar catálogos vacíos.

### Sync Up (Turnos y Registros de Producción)

```mermaid
sequenceDiagram
    participant UI as Operario (UI)
    participant DB as Dexie (IndexedDB)
    participant SYNC as Sync Worker
    participant SUPA as Supabase (PostgreSQL)

    UI->>DB: Guarda turno/bulto con local_id (UUIDv4)
    DB-->>DB: sync_status = 'pending'
    Note over SYNC: Detecta navegador 'online'
    SYNC->>DB: Consulta registros con sync_status = 'pending'
    SYNC->>SUPA: upsert(records, { onConflict: 'local_id' }).select()
    alt HTTP 200 / 201 (Éxito)
        SUPA-->>SYNC: Retorna filas consolidadas (precio_aplicado, total_horas, es_anomalo)
        SYNC->>DB: Actualiza campos reales y marca sync_status = 'synced'
    else Error Determinístico (LK001..LK004 / 23505)
        SUPA-->>SYNC: Error SQL con código específico
        SYNC->>DB: Marca sync_status = 'error' + error_code + error_message
    else Error Transitorio (Timeout / 5xx / NetworkError)
        SYNC->>DB: Mantiene sync_status = 'pending' (Backoff exponencial)
    end

```

**Matriz de Estados de Sincronización:**

* **default:** Cola vacía; último timestamp de sincronización visible en cabecera.
* **loading:** Envío en curso (`isSyncing = true`); badge muestra estado activo sin bloquear captura de nuevos bultos.
* **empty:** Sin registros locales pendientes (`pending === 0 && error === 0`).
* **offline:** Navegador sin red (`navigator.onLine === false`); los registros permanecen en `pending` sin disparar peticiones fallidas.
* **error:** Registro rechazado por regla de negocio en PostgreSQL (`LK001`–`LK004` o `23505`). Excluido de reintentos automáticos hasta intervención.
* **success:** Confirmado en PostgreSQL y reconciliado en Dexie (`sync_status = 'synced'`).

### Tabla de Errores Determinísticos del Servidor

| Código SQL | Causa en Planta | Acción en Cliente (Dexie / UI) |
| --- | --- | --- |
| `23505` | Doble turno abierto simultáneo en dos dispositivos (`uq_turno_abierto_por_trabajador`). | Marcar turno local como `'error'`, sincronizar el turno abierto real desde servidor y notificar al operario. |
| `LK001` | Cantidad `<= 0` o nula. | Marcar `'error'`; permitir corrección local generando nuevo `local_id`. |
| `LK002` | `operacion_id` inexistente. | Marcar `'error'`; forzar *Sync Down* de catálogos y pedir re-selección de operación. |
| `LK003` | Operación con tarifa `<= 0`. | Marcar `'error'`; bloquear registro hasta que Admin asigne tarifa. |
| `LK004` | Intento de modificar un bulto ya guardado desde la API. | Reconciliar registro local con la versión inmutable del servidor y marcar `'synced'`. |

## 4. Especificación UI (UI + Design System)

* **Tokens semánticos:**
* `synced`: `text-emerald-700 bg-emerald-500/15 border-emerald-500/30`
* `pending`: `text-amber-800 bg-amber-500/15 border-amber-500/30`
* `error`: `text-destructive bg-destructive/15 border-destructive/30`


* **Componentes:** `SyncBadge.tsx` (soporta estados `synced`, `pending`, `error`, `syncing`), `TicketPerforation.tsx` (agrupación visual del comprobante local).
* **Variante responsive:** En móvil, `SyncBadge` muestra ícono + etiqueta corta (`Pendiente`, `Listo`, `Revisar`); en escritorio (`md:`), muestra hora exacta de sincronización.

## 5. Checklist Accesibilidad (A11y)

* **Contraste:** Todos los estados de `SyncBadge` cumplen `>= 4.5:1` en modo claro y oscuro.
* **Movimiento:** El ícono de sincronización activa respeta `motion-reduce:animate-none`.
* **Lectores de pantalla:** Cada badge incluye `role="status"` y descripción textual explícita (nunca depender solo del color).

## 6. Trade-off documentado (Product)

* **Qué se sacrificó:** El reintento infinito automático para todos los errores HTTP.
* **Por qué:** Reintentar errores de validación SQL (`LK001`–`LK004` o `23505`) drena batería y bloquea la sincronización de bultos válidos posteriores. Separar `'error'` de `'pending'` permite que la cola siga fluyendo mientras se aísla el registro conflictivo.