# ADR-004: Reconciliación del precio fijado por el servidor mediante `insert` y lectura de `precio_aplicado`

## Estado

Aceptada. Sustituye el mecanismo de reconciliación previsto en ADR-003 y el de reenvío de ADR-002. Deja vigentes sus objetivos: el servidor fija la tarifa y no duplica por `local_id`.

## Contexto

ADR-003 establece que el servidor fija el `precio_aplicado` al insertar el bulto, pero el cliente no pedía la fila de vuelta: el importe que veía el operario seguía siendo la estimación del catálogo local aunque el ticket figurara «En el servidor». ADR-002 proponía `upsert` con `onConflict: 'local_id'` para el reenvío; el cliente nunca lo usó.

Se compararon dos opciones.

| Opción | Cómo funciona | Observación |
| --- | --- | --- |
| A. `insert` y lectura del precio | `insert … select('precio_aplicado')`; si el servidor responde `23505`, `select` del `precio_aplicado` por `local_id` | No intenta modificar filas existentes. |
| B. `upsert` con `onConflict: 'local_id'` | Un solo paso para alta y reenvío | Pasa por la política `UPDATE` y por el disparador de precio; si el contenido difiere, falla con `LK004`. |

## Pruebas realizadas

En una base PostgreSQL local con el esquema de los scripts, con el rol `authenticated`, RLS activo y la tarifa de la operación subida de 0,05 a 1,05 después de guardar el bulto:

* `insert … returning` devuelve el precio guardado (0,05).
* Repetir el `insert` falla con `23505` sobre `registros_produccion_local_id_key`; un `select` por `local_id` devuelve 0,05.
* Un `upsert` con el mismo contenido devuelve 0,05; con una cantidad distinta falla con `LK004`.

No se probó contra un PostgREST real. El cliente se probó con un cliente de Supabase simulado (pruebas unitarias) y con respuestas HTTP simuladas (prueba de extremo a extremo).

## Decisión

Se adopta la opción A.

1. El `insert` pide de vuelta `precio_aplicado`; al confirmar, el equipo reemplaza su `precio_aplicado` local por el del servidor y marca el ticket `synced`.
2. Ante `23505`, el cliente consulta el `precio_aplicado` por `local_id` y lo guarda del mismo modo.
3. Si el precio no se puede leer, el ticket queda `pending` y se reintenta en el siguiente ciclo: no se da por confirmado.
4. Los errores que empiezan por `22`, `23`, `42` o `LK` siguen marcando el ticket `error` y conservan el precio local.

Se descarta la opción B porque añade un camino de escritura sobre filas ya guardadas que la regla `LK004` está pensada para bloquear, sin aportar nada que la opción A no resuelva.

## Consecuencias

* **Positivo:** un ticket «En el servidor» muestra el importe oficial; el operario ve lo mismo que se liquida.
* **Negativo:** un envío exige un viaje de ida y vuelta con lectura; si la respuesta llega sin el precio, el ticket permanece `pending` hasta que se pueda leer.
* **Pendiente de validar:** el comportamiento contra PostgREST real, con la política de lectura del operario sobre sus propios registros.

Relacionado: [Sincronización](../sync.md), [ADR-002](./ADR-002-idempotency-local-id.md), [ADR-003](./ADR-003-server-side-price-freezing.md).