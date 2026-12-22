# Estrategia de sincronización

Describe cómo envía hoy la aplicación los turnos y bultos guardados en el equipo, y las limitaciones conocidas. El estado de esas limitaciones está en la sección 4.

## 1. Decisión

**Motor de envío en el cliente: `useSyncCatalogs` (descarga de catálogos y ciclo de envío), `enviarTurno` (`turnosSync.ts`) y `enviarRegistro` (`registrosSync.ts`).**

* Es un hook de React, no un Service Worker: **solo envía mientras la aplicación está abierta y hay una sesión iniciada**. Al cerrar sesión el ciclo se detiene y los tickets pendientes esperan al siguiente inicio de sesión. ADR-001 descartó Background Sync como única fuente.
* **Objetivo:** idempotencia por `local_id` (ADR-002) con reconciliación del `precio_aplicado` del servidor en el equipo (ADR-003).
* **Estado frente a ese objetivo:** el servidor ya evita duplicados con `local_id` único. La reconciliación del `precio_aplicado`, el tratamiento de `23505` en turnos y el filtrado de la cola por sesión siguen abiertos (D-01, D-03 y D-06), por lo que ADR-002 y ADR-003 no se consideran cumplidos. Los ADR históricos no se reescriben: si el mecanismo final es otro, un ADR nuevo sustituirá el mecanismo y dejará vigente el objetivo.

## 2. Problema que resuelve

En una planta con techos metálicos y maquinaria pesada, la señal Wi-Fi sufre microcortes constantes. Un envío que se interrumpe debe poder repetirse sin duplicar datos, y un registro que el servidor rechaza por una regla no debe reintentarse indefinidamente ni detener el envío de los demás.

## 3. Comportamiento actual

### 3.1 Descarga de catálogos

* Se ejecuta al montar la aplicación con sesión, cada 30 segundos y al recibir el evento `online`. Si `navigator.onLine` es falso, no hace nada. La pantalla Registrar descarga además los catálogos al abrirse.
* Descarga solo filas con `activo = true` y reemplaza cada tabla local con `clear()` y `bulkPut()` dentro de una transacción `rw`, solo si la respuesta de esa tabla es válida. Si falla, el catálogo local queda como estaba.

### 3.2 Envío de turnos y registros

El envío se dispara:

* al guardar un bulto, al iniciar un turno y al terminarlo, si hay conexión;
* en el ciclo, después de la descarga de catálogos: primero todos los turnos `pending` y luego todos los registros `pending`, uno a uno;
* con «Reintentar» sobre un ticket en `error`, que lo devuelve a `pending` y lo reenvía.

El ciclo no filtra por el usuario de la sesión y no tiene una guarda contra ciclos solapados (D-06 y D-12).

```mermaid
flowchart TD
    A[Ciclo: montaje, 30 s u online] --> B[Descarga catálogos]
    B --> C[Turnos pending: enviarTurno uno a uno]
    C --> D[Registros pending: enviarRegistro uno a uno]
    D --> R{Registro: insert sin select}
    R -- sin error o 23505 --> S[synced]
    R -- código 22, 23, 42 o LK --> E[error]
    R -- red, 5xx u otro --> P[sigue pending]
    C --> T{Turno: select por local_id}
    T -- no existe --> TI[insert]
    TI -- error distinto de 23505 --> P2[sigue pending]
    TI -- ok o 23505 --> TU{¿Turno cerrado local?}
    T -- existe --> TU
    TU -- sí --> TC[update hora_fin y estado por local_id]
    TU -- no --> TS[synced]
    TC -- error --> P2
    TC -- sin error --> TS
```

| Flujo | Qué envía | Resultado |
| --- | --- | --- |
| Registro | `insert` de `local_id`, `trabajador_id`, `operacion_id`, `color_id`, `cantidad`, `talla`, `lote`, `fecha_trabajo` y `created_at`. No pide la fila de vuelta. Un registro sin `trabajador_id` se omite y queda `pending`. | Éxito o `23505` → `synced`. Código que empieza por `22`, `23`, `42` o `LK` → `error`. Otro fallo → `pending`. No se actualiza el `precio_aplicado` local. |
| Turno | `select` por `local_id`, `insert` si no existe y `update` de `hora_fin` y `estado` si el turno local está cerrado. Un turno sin `trabajador_id` se omite. | Todo sin error, o `23505` en el `insert` → `synced`. Cualquier otro fallo → `pending`. **El turno nunca pasa a `error`.** |

Un ticket en `error` o `synced` no vuelve a la cola automática: la consulta del ciclo solo toma `pending`.

### 3.3 Estados

| Estado | Dónde existe | Significado | Quién lo escribe hoy |
| --- | --- | --- | --- |
| `pending` | Persistido (`SyncStatus`, `db.ts`) | Guardado en el equipo; falta enviarlo o confirmarlo | Al guardar, y al reintentar |
| `synced` | Persistido | Confirmado por el servidor | `enviarRegistro`, `enviarTurno` |
| `error` | Persistido | Rechazo por una regla; sale de la cola automática | `enviarRegistro` (nunca `enviarTurno`) |
| `sending` | Declarado en `SyncStatus`; `tickets.ts` lo lee | Envío en curso | Ningún flujo actual lo persiste (D-10) |
| Enviando (visual) | En memoria: `estaEnVuelo()` y un `Set` por módulo | Se está enviando en esta sesión de la aplicación | `registrosSync.ts`, `turnosSync.ts` |

* El estado visual «Enviando» se deriva de `estaEnVuelo()` o de `sync_status === 'sending'` (`tickets.ts`).
* Los valores persistidos de `sync_status` no se renombran: hacerlo exige una migración de Dexie.

### 3.4 Estados de la pantalla

* **Cola vacía:** sin registros `pending` ni `error`.
* **Enviando:** el estado «Enviando» no bloquea la captura de nuevos bultos.
* **Sin conexión:** `navigator.onLine === false`; los tickets permanecen `pending` y el ciclo no lanza peticiones.
* **Error:** el registro rechazado queda excluido del envío automático hasta «Reintentar».
* **Éxito:** el servidor confirmó el registro (`synced`). El importe del equipo sigue siendo el estimado (D-01).

### 3.5 Errores del servidor

| Código | Causa | Comportamiento actual | Limitación |
| --- | --- | --- | --- |
| `23505` en registro | `local_id` repetido: el bulto ya llegó | `synced`, sin comprobar la fila del servidor | D-01 |
| `23505` en turno | Segundo turno abierto del operario (`uq_turno_abierto_por_trabajador`) o `local_id` repetido | Se tolera; el turno queda `synced` aunque el servidor no tenga ese turno | D-03 |
| `LK001` | Cantidad nula o `<= 0` | `error` | |
| `LK002` | Operación inexistente | `error` | |
| `LK003` | Tarifa `<= 0` | `error`. Con el `CHECK` actual de `operaciones` no debería ocurrir | |
| `LK004` | Cambio de datos de un bulto guardado, solo en `UPDATE` | `error`. El cliente actual no actualiza bultos | |
| `22xxx` | Dato inválido, por ejemplo un `local_id` que no es UUID | `error` | |
| `23503` | Referencia inexistente, por ejemplo `color_id` | `error` | |
| `42501` | RLS rechazó el envío | `error` en registros; `pending` en turnos | D-06 |
| Red, 5xx u otros | Sin conexión o fallo del servidor | `pending`; se reintenta en el siguiente ciclo | D-07 |

## 4. Limitaciones conocidas

Los identificadores D-01 a D-13 se mantienen para no romper referencias. El detalle de cada solución está en la lista de issues del proyecto y en [ROADMAP.md](../ROADMAP.md).

| ID | Limitación actual | Impacto | Alternativa temporal | Seguimiento |
| --- | --- | --- | --- | --- |
| D-01 | El registro se envía sin pedir la fila de vuelta y ante `23505` se marca `synced` sin comprobarla: el `precio_aplicado` local nunca se reemplaza por el del servidor. | El importe en el equipo puede diferir del liquidado, y un ticket «En el servidor» se muestra sin «≈». | Consultar los importes confirmados en el panel de administración. | ROADMAP P1 |
| D-02 | El reenvío usa `insert`. La política `UPDATE` y el disparador (que restaura en silencio precio, `local_id`, `created_at` y `lote`) no se han probado como base de un `upsert`. | Ninguno hoy; condiciona el diseño de D-01. | No aplica. | ROADMAP P1, con D-01 |
| D-03 | Ante `23505` en un turno, el envío lo da por enviado. Si el turno local está cerrado, el `update` por `local_id` afecta cero filas sin error y el turno queda `synced` sin existir en el servidor. | Horas de turno que no llegan al servidor; el `$/hora` del administrador puede quedar incompleto. | El administrador revisa turnos abiertos y días con producción sin turno (ver [runbook.md](./runbook.md), §5.4). | ROADMAP P1 |
| D-04 | El cierre no trae de vuelta `total_horas` ni `es_anomalo`; `TurnoLocal` no tiene `es_anomalo`. | El operario ve la duración calculada en el equipo, no la del servidor. | Consultar las horas en el panel de administración. | ROADMAP P2 |
| D-05 | `error_code` y `error_message` no se guardan en el equipo y la interfaz no muestra el código. | El operario y el administrador no ven el motivo del rechazo. | Reproducir el envío con las herramientas del navegador (pestaña Red). | ROADMAP P2 |
| D-06 | La cola envía los `pending` de cualquier trabajador con la sesión actual. Los registros ajenos terminan en `error` por `42501` (el dueño puede reenviarlos con «Reintentar»). Los turnos ajenos quedan `pending`; con sesión de administrador, el cierre de un turno ya abierto en el servidor puede marcarse `synced` sin guardarse. | Tickets marcados con error por un problema ajeno; cierres de turno que no llegan. | No cambiar de usuario con tickets o turnos sin enviar ([runbook.md](./runbook.md), §7). | ROADMAP P1 |
| D-07 | Reintento con intervalo fijo de 30 segundos, sin espera creciente. | Peticiones repetidas ante fallos prolongados. | No aplica. | ROADMAP P2 |
| D-08 | Un error `LK` en un registro no bloquea el resto de la cola: cada envío captura sus errores, el bucle es secuencial y el ciclo solo toma `pending`. No hay una prueba automatizada que lo demuestre. | Una regresión no se detectaría. | No aplica. | ROADMAP P2 |
| D-09 | Un registro en `error` solo se reintenta a mano y el administrador no lo ve. | Los rechazos pasan desapercibidos hasta que el operario avisa. | El operario avisa al administrador. | ROADMAP P2 |
| D-10 | `sending` está declarado y `tickets.ts` lo muestra como «Enviando», pero la cola solo toma `pending` y ningún flujo lo escribe. Un registro que quedara persistido en `sending` no se reenviaría y mostraría «Enviando». | Posible ticket atascado; no se han observado casos. | No aplica. | ROADMAP P2 |
| D-11 | `RegistroLocal` y `TurnoLocal` admiten un `trabajador_id` vacío. Esos registros y turnos nunca se envían (quedan `pending`); los registros sí aparecen en Registrar, Historial y Rendimiento, y los turnos no se asocian a ningún usuario. | Tickets «En este equipo» que no llegan al servidor y suman en los totales del equipo. | Avisar al administrador. El código actual siempre asigna `trabajador_id`. | ROADMAP P2 |
| D-12 | Un ciclo puede solaparse con otro (montaje, 30 s, `online`) y con el de otra pestaña. El `Set` en memoria evita reenviar un ticket dentro de la misma pestaña, pero no entre pestañas ni protege el reemplazo de catálogos ni el `select` e `insert` de turnos. | Los bultos repetidos los absorbe `local_id`; un turno puede verse afectado (D-03). | Usar una sola pestaña de la aplicación. | ROADMAP P2 |
| D-13 | Un ticket en `error` no se puede descartar ni archivar en la interfaz, sigue contando en «Resumen de hoy» y en Rendimiento, y permanece en el equipo. | Si se corrige registrando un bulto nuevo, el conteo local se duplica; los importes del administrador salen del servidor y no se duplican. | Procedimiento de [runbook.md](./runbook.md), §5.3. | ROADMAP P2 |

## 5. Interfaz

* **Componentes:** `SyncBadge.tsx` (estados visuales `server`, `local`, `sending` y `error`) y `tickets.ts` (`estadoVisual`), que los deriva de `sync_status` y del envío en curso.
* **Correspondencia:** `synced` → `server` («En el servidor»), `pending` → `local` («En este equipo»), envío en curso → `sending` («Enviando») y `error` → `error` («No se pudo enviar»).
* La interfaz no muestra el código de error ni el `local_id`.

## 6. Accesibilidad

* Cada estado combina icono y texto; el estado local añade además un texto para lectores de pantalla.
* El icono de envío activo respeta `motion-reduce`.
* No hay mediciones de contraste registradas.

## 7. Trade-off

* **Qué se sacrificó:** el reintento automático indefinido de los errores de validación del registro y la sincronización en segundo plano.
* **Por qué:** reintentar errores de validación (`LK001` a `LK004`, `22xxx`, `23503`) consume recursos del equipo y retrasa los bultos válidos que siguen en la cola. Separar `error` de `pending` mantiene el flujo mientras se aísla el registro conflictivo. Hoy esto se cumple para registros y no para turnos (D-03, D-06).