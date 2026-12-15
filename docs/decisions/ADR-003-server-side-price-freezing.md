# ADR-003: Congelamiento de Tarifa (`precio_aplicado`) en Servidor vs. Estimación Local

## 1. Decisión / Componente
**Mecanismo de Integridad Financiera (`tr_validar_precio_produccion` + Reconciliación Dexie)**

## 2. Problema que resuelve (Research)
En talleres de confección, el administrador actualiza tarifas de operaciones entre lotes o temporadas. Si un operario trabaja en zona sin Wi-Fi con un catálogo cacheado desactualizado:
- **Riesgo A (Manipulación o desfase):** Si el servidor confía en el `precio_aplicado` enviado por el cliente, un dispositivo sin sincronizar liquida con tarifas obsoletas o manipuladas.
- **Riesgo B (Desconfianza del operario):** Si el servidor cambia el precio al sincronizar y la app no actualiza el registro local en IndexedDB, el operario ve un monto en su celular (`HistorialTicket`) y recibe otro en su boleta de liquidación semanal.

## 3. Flujo y Estados (Architect)

```mermaid
flowchart TD
    A[Operario registra bulto en planta] --> B[Dexie guarda precio_aplicado estimado del catálogo local]
    B --> C{¿Hay conexión?}
    C -- No --> D[Estado: sync-pending / Muestra monto estimado]
    C -- Sí --> E[Upsert a Supabase por local_id]
    E --> F[Trigger BEFORE INSERT fija precio_fijo vigente de BD]
    F --> G[Supabase retorna fila insertada con precio_aplicado real]
    G --> H[Dexie actualiza precio_aplicado + sync_status = synced]
    H --> I[Estado: success / Monto conciliado]

```

**Matriz de Estados del Registro Financiero:**

* **default:** Bulto confirmado en pantalla antes de guardar; muestra subtotal estimado (`cantidad * precio_fijo_local`).
* **loading:** Escritura atómica en IndexedDB (<15ms en Android gama baja).
* **empty:** Sin bultos registrados en la jornada actual (`hoy_taller()`).
* **offline:** Guardado local exitoso con `sync_status = 'pending'`. Etiqueta visible de monto sujeto a validación de tarifa vigente.
* **error:** Rechazo determinístico del servidor (`LK001` cantidad <= 0, `LK002` operación inexistente/eliminada, `LK003` tarifa <= 0, `LK004` intento de alterar bulto inmutable). Detiene reintento automático y alerta al operario.
* **success:** `sync_status = 'synced'` con `precio_aplicado` sobrescrito desde la respuesta `.select()` del `upsert` de Supabase.

## 4. Especificación UI (UI + Design System)

* **Tokens semánticos:**
* Sincronizado y conciliado: `bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30` (via `SyncBadge`).
* Pendiente de red (tarifa local): `bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30`.
* Error de validación (`LK00x`): `bg-destructive/15 text-destructive border-destructive/30`.


* **Componentes impactados:** `SyncBadge.tsx`, `HistorialTicket.tsx`, `RegistroTrabajador.tsx`.
* **Variante responsive:** En pantallas `< 380px` (Android gama baja), el precio unitario y el subtotal se apilan verticalmente con tipografía `tabular-nums` para evitar truncamiento.

## 5. Checklist Accesibilidad (A11y)

* **Contraste:** Relación mínima `4.5:1` en badges de estado `pending`, `synced` y `error` sobre fondo `bg-card` y `bg-background`.
* **Semántica ARIA:** Los cambios de estado de sincronización y reajuste de tarifa anuncian mediante región `aria-live="polite"` sin robar el foco del formulario de captura rápida.
* **Touch Targets:** Botón de reintento manual en registros con error `LK00x` o red mantiene área táctil mínima de `44px x 44px`.

## 6. Trade-off documentado (Product)

* **Qué se sacrificó:** La autonomía total del cliente para fijar el precio final del destajo offline.
* **Por qué:** En planilla real, la autoridad financiera pertenece exclusivamente a la administración en PostgreSQL (`SECURITY DEFINER`). Se acepta que un operario offline vea temporalmente una tarifa desactualizada durante unas horas, pero se garantiza que al reconectar el `upsert` reconcilie el valor real en IndexedDB y bloquee mutaciones posteriores mediante `LK004`.