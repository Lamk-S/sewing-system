# Runbook operativo

Guía para operar y diagnosticar LamkSew. No contiene claves ni correos.

## 1. Reglas que no se rompen

* Nunca usar ni distribuir la clave `service_role`. El cliente solo usa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` ([security.md](./security.md)).
* `00_borrado_total` y `04_data` **destruyen datos**. No se ejecutan en un proyecto que tenga o vaya a tener pagos reales, y solo después de confirmar el proyecto (sección 4.1).
* No cerrar sesión ni entregar el equipo a otro operario con tickets en «Por enviar» (incluye los «No se pudo enviar») sin resolverlos antes (sección 7).
* No borrar los datos del sitio, no limpiar los datos de navegación del dominio de la aplicación y no desinstalar la PWA mientras haya tickets pendientes o rechazados: IndexedDB puede perderse junto con ellos, según el navegador (sección 7).

## 2. Verificación local

```bash
pnpm lint
pnpm test:run
pnpm test:e2e
pnpm build
```

* La primera vez que se ejecute `pnpm test:e2e`, instalar los navegadores con `pnpm exec playwright install`.
* `pnpm build` ejecuta `tsc -b` y es la comprobación de tipos efectiva. `pnpm typecheck` ejecuta `tsc --noEmit` sobre un `tsconfig.json` de tipo solución (`files: []`) y no revisa ningún archivo, por lo que no detecta errores de tipos.
* `pnpm check` encadena `typecheck`, `lint`, `test:run` y `build`; no ejecuta Playwright.
* CI ejecuta `pnpm typecheck`, `pnpm lint`, `pnpm test:run` y `pnpm build`; no ejecuta Playwright.

## 3. Variables de entorno

`.env.example` define `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. Se copia como `.env` y se completan los valores. Vite incorpora esas variables **al compilar**: después de cambiarlas hay que volver a ejecutar `pnpm build` o reiniciar `pnpm dev`.

## 4. Preparar una base de Supabase (desarrollo o demo)

> Los scripts SQL 00 a 05 están versionados en [supabase/sql](../supabase/sql). El esquema que producen está descrito en [database-dictionary.md](./database-dictionary.md).

Orden de ejecución:

| Orden | Script | Efecto | Precauciones |
| --- | --- | --- | --- |
| 1 | `00_borrado_total` | Borra y recrea el esquema `public` y reasigna privilegios | **Destruye todos los datos de negocio**, incluida la tabla `perfiles`. Los usuarios de `auth` se conservan |
| 2 | `01_sql_maestro` | Tipos, tablas, índices, funciones, disparadores, RLS y vistas | |
| 3 | `02_trigger_profile` | Crea perfiles para los usuarios de `auth` que no tengan uno y redefine `handle_new_user()` | Requiere que las cuentas existan antes en Supabase Auth |
| 4 | `03_update_profile` | **Plantilla.** Asigna rol y nombre a cuentas concretas por `id` (UUID) | Reemplazar los marcadores `<...>`; requiere que las cuentas existan antes en Supabase Auth |
| 5 | `04_data` | **Plantilla.** Vacía con `TRUNCATE ... CASCADE` registros, turnos, operaciones, prendas y colores; carga el catálogo de ejemplo (12 colores, 7 prendas, 31 operaciones), turnos y producción | **Destruye todos los datos de negocio.** Reemplazar `<id_operario_1>` y `<id_operario_2>`; si no existen ambos `id` en `perfiles`, omite en silencio los turnos y la producción |
| 6 | `05_admin` | Funciones `admin_resumen_operarios` y `admin_registros` (sin `EXECUTE` para `PUBLIC`/`anon`); regla de turno `< 0.1 h` y reevaluación de turnos cerrados previos | Usa `CREATE OR REPLACE`; puede repetirse |

### 4.1 Confirmar el proyecto antes de ejecutar `00_borrado_total` o `04_data`

1. En el panel de Supabase, confirmar el nombre y la referencia del proyecto abierto, y que es un proyecto **desechable** de desarrollo o demo, no uno con pagos reales. Comparar con el `VITE_SUPABASE_URL` de ese entorno. Si no es desechable, no ejecutar el script salvo que exista una copia de respaldo verificada (ver sección 5.10).
2. Ejecutar primero una consulta de solo lectura:

```sql
SELECT (SELECT count(*) FROM public.registros_produccion) AS registros,
       (SELECT count(*) FROM public.turnos) AS turnos;
```

3. Si el proyecto no es desechable, detenerse. Si ambos conteos son mayores que cero y no hay certeza de que sean datos de prueba, detenerse también.
4. Dejar constancia de quién ejecutó el script, en qué proyecto y cuándo.

### 4.2 Historial y migraciones

* No se ejecuta `00_borrado_total` como parte de una migración.
* No se marca ninguna migración como aplicada sin verificar antes el historial remoto del proyecto.

## 5. Procedimientos

### 5.1 Dar rol de administrador (por id de cuenta)

`handle_new_user` crea todas las cuentas como `trabajador`. `perfiles.email` **no es único**, así que la promoción se hace por `id`, no por correo.

1. Obtener el `id` de la cuenta en el panel de Supabase (Authentication → Users) o con:

```sql
SELECT id, email, created_at FROM auth.users WHERE email = '<correo de la cuenta>';
```

   Debe devolver una sola fila. Si devuelve más de una, detenerse.

2. Promover por `id` y comprobar que se actualizó una sola fila:

```sql
UPDATE public.perfiles SET rol = 'admin' WHERE id = '<id de la cuenta>' RETURNING id, nombres, apellidos, rol;
```

La política «Usuario edita su perfil» impide que un usuario cambie su propio `rol` desde la API. Las plantillas `03_update_profile.sql` y `04_data.sql` identifican las cuentas por `id` (UUID) y no por `email`, evitando actualizar varias filas si existieran correos repetidos.

### 5.2 Ticket de producción «No se pudo enviar»

El cliente marca el ticket con ese estado (`error`) cuando el servidor responde con un código que empieza por `22`, `23`, `42` o `LK`; el ticket sale del envío automático. En Historial, el operario dispone de «Reintentar». El filtro «Por enviar» incluye estos tickets. La aplicación no muestra el código de error: para conocerlo, usar las herramientas del navegador (pestaña Red).

| Código | Causa | Acción sugerida |
| --- | --- | --- |
| `LK001` | Cantidad nula o `<= 0` | Registrar de nuevo el bulto con una cantidad válida (sección 5.3) |
| `LK002` | Operación inexistente | Esperar la actualización de catálogos (se renuevan solos con conexión) y, si cambia la operación, registrar un bulto nuevo (sección 5.3) |
| `LK003` | Tarifa `<= 0` | Con el `CHECK` actual de `operaciones` no debería ocurrir; si aparece, revisar la tarifa de la operación |
| `LK004` | Intento de modificar un bulto guardado | El cliente actual no actualiza bultos; si aparece, revisar la versión del cliente |
| `22xxx` | Dato inválido, por ejemplo un identificador que no es UUID | Revisar que la aplicación se sirva por HTTPS o desde `localhost` y registrar un issue |
| `23503` | `color_id` u otra referencia inexistente | Revisar que el color siga en el catálogo; si cambia, registrar un bulto nuevo (sección 5.3) |
| `42501` | La política RLS rechazó el envío | Suele indicar un ticket de otro trabajador enviado con otra sesión (sección 7). Iniciar sesión con la cuenta del operario dueño del ticket y pulsar «Reintentar». **No** registrar un bulto nuevo |

* No existe una bandeja del administrador para revisar estos rechazos; está en [ROADMAP.md](../ROADMAP.md).
* El comportamiento del envío y sus limitaciones están en [sync.md](./sync.md).

### 5.3 Corregir un ticket rechazado registrando un bulto nuevo

Aplica solo cuando la corrección cambia datos del bulto (cantidad, operación o color). Si la causa era externa (catálogo desactualizado, otra sesión), basta «Reintentar» (sección 5.2).

**Regla central:** por cada ticket rechazado se elige **una** vía, «Reintentar» o registrar un bulto nuevo, nunca las dos. Son tickets con `local_id` distintos: si se registra el nuevo y luego se reintenta el viejo con la causa ya resuelta, el servidor aceptaría ambos y se pagaría dos veces.

Pasos:

1. Anotar el ticket rechazado: fecha, hora, operación, color, talla, lote y cantidad. La interfaz no muestra el `local_id` ni el código de error.
2. Pedir al administrador que confirme que el servidor **no** tiene ese bulto. Un `INSERT` rechazado por el disparador no crea fila. Consulta de ejemplo, con los datos anotados (la hora es la que muestra el ticket, en hora de taller):

```sql
SELECT id, local_id, created_at, cantidad, talla, lote, color_id, precio_aplicado
FROM public.registros_produccion
WHERE trabajador_id = '<id del operario>'
  AND fecha_trabajo = '<AAAA-MM-DD>'
  AND operacion_id = <id de la operación>
  AND color_id = <id del color>
  AND cantidad = <cantidad>
  AND talla = '<talla>'
  AND lote IS NOT DISTINCT FROM NULLIF(UPPER(BTRIM('<lote o vacío>')), '')
  AND created_at >= ('<AAAA-MM-DD hh:mm>'::timestamp AT TIME ZONE 'America/Lima') - interval '1 minute'
  AND created_at <  ('<AAAA-MM-DD hh:mm>'::timestamp AT TIME ZONE 'America/Lima') + interval '2 minutes'
ORDER BY created_at DESC;
```

   Si devuelve una fila, el bulto sí llegó: no registrar uno nuevo. Si no devuelve filas, el bulto no está en el servidor. Los `id` de operación y color se obtienen del catálogo. Si falta alguno de estos datos, quitar la condición correspondiente aumenta las coincidencias posibles y hay que revisar los resultados con cuidado.

3. Registrar el bulto nuevo con los datos correctos.
4. **No** pulsar «Reintentar» en el ticket rechazado y **no** borrar los datos del sitio para «limpiarlo».
5. Avisar al administrador del ticket rechazado y del motivo.

Qué pasa hoy con el ticket rechazado:

* Permanece en el equipo como «No se pudo enviar». No se reenvía solo, pero tampoco se puede descartar ni archivar en la interfaz (D-13 en [sync.md](./sync.md)).
* **No suma en el servidor**, así que los importes del administrador no se duplican.
* **Sí suma** en «Resumen de hoy» y en Rendimiento, que cuentan los tickets locales de cualquier estado: el operario ve un total mayor mientras el ticket siga en el equipo.
* Borrarlo a mano con las herramientas del navegador no es un procedimiento aprobado.

### 5.4 Dos turnos abiertos o turno que no llega (`23505`)

El índice `uq_turno_abierto_por_trabajador` impide dos turnos abiertos del mismo operario. Hoy el cliente no muestra ese caso como error y puede marcar el turno como enviado sin que exista en el servidor (D-03 en [sync.md](./sync.md)).

Turnos abiertos:

```sql
SELECT id, local_id, trabajador_id, fecha, hora_inicio
FROM public.turnos
WHERE estado = 'abierto'
ORDER BY trabajador_id, hora_inicio;
```

Turnos abiertos de días anteriores:

```sql
SELECT id, trabajador_id, fecha, hora_inicio
FROM public.turnos
WHERE estado = 'abierto' AND fecha < public.hoy_taller()
ORDER BY fecha, trabajador_id;
```

Días con bultos y sin ningún turno:

```sql
SELECT rp.trabajador_id, rp.fecha_trabajo, count(*) AS bultos
FROM public.registros_produccion rp
WHERE rp.fecha_trabajo BETWEEN '<AAAA-MM-DD>' AND '<AAAA-MM-DD>'
  AND NOT EXISTS (
    SELECT 1 FROM public.turnos t
    WHERE t.trabajador_id = rp.trabajador_id AND t.fecha = rp.fecha_trabajo
  )
GROUP BY rp.trabajador_id, rp.fecha_trabajo
ORDER BY rp.fecha_trabajo DESC, rp.trabajador_id;
```

### 5.5 Turnos anómalos

El servidor marca `es_anomalo` al cerrar un turno con duración `<= 0`, `< 0.1 h` o `> 12 h`, o con fin más de 30 minutos en el futuro. El administrador los ve en el panel, pero solo tiene lectura sobre `turnos` por la API: no puede corregirlos desde la aplicación. No hay un procedimiento aprobado de corrección; cualquier ajuste manual en la base lo decide y ejecuta el mantenedor. La marca no es una evidencia inalterable ([security.md](./security.md)).

### 5.6 «No se pudo conectar con el servidor» al iniciar sesión

1. Confirmar que `.env` tiene ambas variables y que se recompiló después de cambiarlas (sección 3).
2. Confirmar en el panel de Supabase que el proyecto está activo; según el plan, los proyectos inactivos pueden pausarse.
3. Probar con la red del dispositivo. El inicio de sesión requiere conexión ([offline-first.md](./offline-first.md)).
4. Revisar la consola del navegador y registrar el código HTTP en un issue (plantilla «Bug en planta»).

### 5.7 Probar el modo sin conexión

En Chrome DevTools: Network → Offline. Con turno abierto se pueden guardar bultos; al volver la red se envían solos. La prueba `e2e/offline-sync.spec.ts` automatiza el caso con `setOffline` y se ejecuta con `pnpm test:e2e`.

### 5.8 Reiniciar los datos de demostración

Ejecutar `04_data` **solo** después de completar la confirmación de la sección 4.1 y reemplazar los marcadores `<id_operario_1>` y `<id_operario_2>`: vacía las tablas de negocio. No existe una limpieza automática; el plan de una demo con reinicio programado es un borrador en [drafts/demo-planning.md](./drafts/demo-planning.md).

### 5.9 Actualización de la PWA

`vite.config.ts` usa `registerType: 'autoUpdate'` con precaché de Workbox. La aplicación no muestra un aviso cuando hay una versión nueva. Antes de publicar una versión, conviene que los operarios no tengan tickets sin enviar.

### 5.10 Copias de seguridad y restauración

**Limitación operativa conocida:** no existe un procedimiento documentado ni probado de copia de seguridad y restauración de la base. Impacto: una pérdida de datos en Supabase no tiene una ruta de recuperación definida. Alternativa temporal: ejecutar los scripts destructivos solo en proyectos desechables (sección 4.1). Seguimiento: prioridad alta en [ROADMAP.md](../ROADMAP.md).

## 6. Qué mirar en planta

| Señal | Qué significa |
| --- | --- |
| «Sin conexión» en la cabecera | El navegador no tiene red; se puede seguir registrando |
| Ticket «En este equipo» | Está en el equipo; aún no llegó al servidor |
| Ticket «Enviando» | Envío en curso en esta sesión de la aplicación |
| Ticket «En el servidor» | El servidor lo recibió |
| Ticket «No se pudo enviar» | Rechazado por una regla; ver secciones 5.2 y 5.3 |

El envío corre solo mientras la aplicación está abierta con una sesión iniciada; no hay sincronización en segundo plano.

## 7. Equipos compartidos, cierre de sesión y datos del sitio

Comportamiento actual: al cerrar sesión no se borra IndexedDB, así que los tickets pendientes y rechazados se conservan en el equipo, y el envío se detiene hasta el siguiente inicio de sesión. El envío no filtra por usuario (D-06 en [sync.md](./sync.md)).

Reglas operativas:

* Antes de cerrar sesión o de entregar el equipo a otro operario, abrir Historial → «Por enviar» y esperar, con conexión, a que el filtro quede en cero. Si quedan tickets «No se pudo enviar», resolverlos primero con las secciones 5.2 o 5.3 y avisar al administrador.
* Si un operario inicia sesión en un equipo que tiene tickets de otro, esos tickets pueden quedar marcados «No se pudo enviar» por un problema ajeno. El dueño puede pulsar «Reintentar» al iniciar sesión con su cuenta.
* No borrar los datos del sitio, no limpiar los datos de navegación y no desinstalar la PWA con tickets pendientes o rechazados.

Más contexto: [security.md](./security.md), sección 5.