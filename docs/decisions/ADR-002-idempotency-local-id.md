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

* **Bultos:** el cliente usa `insert` sin pedir la fila de vuelta. Si el servidor responde `23505`, lo da por enviado sin comprobar la fila.
* **Turnos:** el cliente consulta por `local_id`, inserta y actualiza al cerrar. Ante `23505` también lo da por enviado; el caso de un turno cerrado localmente puede quedar marcado como enviado sin existir en el servidor.
* **`upsert`:** la redacción original de este ADR proponía `upsert` con `onConflict: 'local_id'`. No es lo que se ejecuta hoy, y la política `UPDATE` y el disparador de precio no se han probado como base de un `upsert`.
* La garantía es «el servidor no duplica por `local_id`», no «el cliente siempre queda reconciliado».

El seguimiento de estas diferencias está en [Sincronización](../sync.md) (D-01, D-02 y D-03). Si el mecanismo final cambia, un ADR nuevo sustituirá a este.