# ADR-002: Idempotencia con identificadores locales (`local_id`)

## Estado

Aceptada. Implementada parcialmente: el servidor evita duplicados con `local_id` único, pero el cliente trata algunos conflictos de forma incompleta (ver «Estado de implementación»).

## Contexto

En la sincronización asíncrona el cliente puede enviar un registro y perder la conexión antes de recibir la confirmación. Al no saber si el servidor lo recibió, lo reenvía. Sin una clave estable, el reenvío duplica el registro y se paga dos veces al operario.

## Decisión

No depender de identificadores incrementales generados por PostgreSQL para lo que nace sin conexión. El cliente genera un `local_id` (UUID v4) al crear cada bulto y cada turno, y la base de datos lo declara `UNIQUE`. Un reenvío con el mismo `local_id` no puede crear un segundo registro.

## Consecuencias

* **Positivo:** reenviar un mismo bulto no lo duplica en el servidor, aunque el cliente reintente varias veces.
* **Negativo:** `registros_produccion` y `turnos` necesitan una columna adicional única (`local_id`, tipo `uuid`).
* **Negativo:** el cliente debe interpretar la respuesta del servidor ante un reenvío (error `23505`), y esa interpretación es donde hoy hay limitaciones.

## Estado de implementación

* **Bultos:** el cliente usa `insert` y pide de vuelta el `precio_aplicado`. Si el servidor responde `23505`, consulta el precio por `local_id` antes de darlo por enviado.
* **Turnos:** el cliente consulta por `local_id`, inserta y actualiza al cerrar. Ante `23505` vuelve a consultar por `local_id`; si el servidor no tiene ese turno (choque con otro turno abierto del operario), queda `pending`. El cierre solo se da por enviado si modificó una fila.
* **`upsert`:** la redacción original de este ADR proponía `upsert` con `onConflict: 'local_id'`. No es lo que se ejecuta; se probó en base y se descartó (ver [ADR-004](./ADR-004-server-price-reconciliation.md)).
* La garantía es «el servidor no duplica por `local_id`» y el cliente no da por enviado lo que el servidor no tiene.

El mecanismo vigente está en [ADR-004](./ADR-004-server-price-reconciliation.md) y en [Sincronización](../sync.md).