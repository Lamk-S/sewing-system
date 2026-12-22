# ADR-003: Tarifa fijada en el servidor (`precio_aplicado`) frente a la estimación local

## Estado

Aceptada. Implementada en el servidor. La reconciliación en el equipo del operario no está implementada (ver «Estado de implementación»).

## Contexto

El administrador cambia las tarifas de las operaciones entre lotes o temporadas. Un operario sin conexión trabaja con un catálogo descargado antes, que puede estar desactualizado. Dos riesgos:

* **Tarifa desactualizada o manipulada:** si el servidor aceptara el `precio_aplicado` que envía el cliente, un equipo sin sincronizar liquidaría con una tarifa obsoleta o alterada.
* **Desconfianza del operario:** si el servidor fija un precio distinto y el equipo no lo refleja, el operario ve un importe en su pantalla y recibe otro en la liquidación.

## Decisión

1. **El servidor fija la tarifa al insertar el bulto.** El disparador `tr_validar_precio_produccion` (`BEFORE INSERT OR UPDATE`, función `SECURITY DEFINER`) asigna `precio_aplicado` desde la tarifa vigente de la operación, ignorando el valor que envíe el cliente.
2. **El bulto guardado no se modifica.** Una sesión autenticada que intente cambiar los datos de un bulto recibe `LK004`; el precio, el `local_id`, `created_at` y el lote se conservan.
3. **Errores de validación con códigos propios:** `LK001` (cantidad no válida), `LK002` (operación inexistente u obligatoria), `LK003` (operación sin tarifa válida) y `LK004` (bulto no modificable). Un rechazo de este tipo no se reintenta solo.
4. **El equipo muestra un importe estimado** con el `precio_aplicado` del catálogo local mientras no haya confirmación del servidor.

## Consecuencias

* **Positivo:** el importe oficial lo decide PostgreSQL, no el dispositivo. La liquidación del panel de administración sale del servidor.
* **Negativo:** el operario ve una estimación que puede diferir del importe oficial.
* **Se sacrificó** la autonomía del cliente para fijar el precio final del trabajo hecho sin conexión.

## Estado de implementación

* Implementados: los puntos 1 a 3 en PostgreSQL y el importe estimado en el equipo (punto 4).
* **No implementado:** que el equipo reemplace su `precio_aplicado` por el fijado por el servidor. El cliente envía el bulto sin pedir la fila de vuelta, y la pantalla de historial no distingue visualmente un importe confirmado de uno estimado en los tickets «En el servidor». El diseño original de este ADR preveía esa reconciliación; no se ha construido ni se ha decidido su mecanismo.
* Seguimiento: [Sincronización](../sync.md), D-01. Hasta entonces, para conocer el importe oficial hay que consultar el panel de administración.