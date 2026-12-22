# Diccionario de datos

> Alcance: describe el comportamiento actual.

## 1. Alcance

* Esquema `public` de Supabase/PostgreSQL: tablas, índices, restricciones, funciones, disparadores, políticas RLS y vistas (script 01), y funciones de administración y regla de turnos de menos de 6 minutos (script 05).
* Base local `SewingDB` de Dexie (`src/shared/lib/db.ts`).
* No se documenta el esquema `auth`, salvo su relación con `perfiles`.
* `src/types/supabase.ts` contiene los tipos generados de la base de datos. Se regenera con la CLI de Supabase (`supabase gen types`) y no se edita a mano; está excluido de ESLint.

## 2. Tipos, funciones y disparadores

| Objeto | Tipo | Descripción |
| --- | --- | --- |
| `rol_usuario` | Enum | Valores `admin` y `trabajador`. |
| `hoy_taller()` | Función SQL, `STABLE` | Devuelve `(now() AT TIME ZONE 'America/Lima')::date`. La zona está escrita dentro de la función. |
| `get_user_rol()` | Función SQL, `SECURITY DEFINER`, `STABLE` | Devuelve el `rol` del perfil de `auth.uid()`. Se usa en las políticas RLS. |
| `handle_new_user()` | Función de disparador, `SECURITY DEFINER` | Crea la fila de `perfiles` con rol `trabajador` y nombres por defecto `Nuevo` y `Usuario`. El disparador `on_auth_user_created` (sobre `auth.users`, `AFTER INSERT`) la ejecuta. |
| `validar_integridad_turno()` | Función de disparador, `SECURITY DEFINER` | Ver §4.2. Definida en el script 01 y redefinida en el 05. |
| `validar_precio_produccion()` | Función de disparador, `SECURITY DEFINER` | Ver §4.1. |
| `admin_resumen_operarios(date, date)` | Función SQL, `SECURITY INVOKER`, `STABLE` | Ver §7.1. |
| `admin_registros(...)` | Función SQL, `SECURITY INVOKER`, `STABLE` | Ver §7.2. |

## 3. Tablas

### 3.1 `perfiles`

| Columna | Tipo | Nulo | Defecto | Restricciones / nota |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | No | | PK; FK a `auth.users(id)` con `ON DELETE CASCADE` |
| `nombres` | `TEXT` | No | | |
| `apellidos` | `TEXT` | No | | |
| `email` | `TEXT` | Sí | | Sin `UNIQUE`: no es un identificador; usar `id` |
| `telefono` | `TEXT` | Sí | | |
| `rol` | `rol_usuario` | Sí | `'trabajador'` | |
| `creado_en` | `TIMESTAMPTZ` | Sí | `NOW()` | |

### 3.2 `prendas`

| Columna | Tipo | Nulo | Defecto | Restricciones / nota |
| --- | --- | --- | --- | --- |
| `id` | `SERIAL` | No | | PK |
| `nombre` | `TEXT` | No | | |
| `codigo` | `TEXT` | No | | `UNIQUE` |
| `activo` | `BOOLEAN` | Sí | `true` | |
| `creado_en` | `TIMESTAMPTZ` | Sí | `NOW()` | |

### 3.3 `operaciones`

| Columna | Tipo | Nulo | Defecto | Restricciones / nota |
| --- | --- | --- | --- | --- |
| `id` | `SERIAL` | No | | PK |
| `prenda_id` | `INT` | No | | FK a `prendas(id)` con `ON DELETE RESTRICT` |
| `nombre` | `TEXT` | No | | |
| `precio_fijo` | `DECIMAL(10,2)` | No | | `CHECK (precio_fijo > 0)`. Tarifa vigente por pieza |
| `tiempo_estimado_minutos` | `NUMERIC(5,1)` | No | `0` | `CHECK (tiempo_estimado_minutos >= 0)` |
| `activo` | `BOOLEAN` | Sí | `true` | |
| `creado_en` | `TIMESTAMPTZ` | Sí | `NOW()` | |

Índice `ix_operaciones_prenda` sobre `prenda_id`.

### 3.4 `colores`

| Columna | Tipo | Nulo | Defecto | Restricciones / nota |
| --- | --- | --- | --- | --- |
| `id` | `SERIAL` | No | | PK |
| `nombre` | `TEXT` | No | | `UNIQUE` |
| `codigo_hex` | `TEXT` | Sí | | `CHECK` nulo o `^#[0-9A-Fa-f]{6}$` |
| `activo` | `BOOLEAN` | Sí | `true` | |
| `creado_en` | `TIMESTAMPTZ` | Sí | `NOW()` | |

### 3.5 `registros_produccion` (bulto)

| Columna | Tipo | Nulo | Defecto | Restricciones / nota |
| --- | --- | --- | --- | --- |
| `id` | `SERIAL` | No | | PK |
| `local_id` | `UUID` | No | | `UNIQUE`. Identificador generado en el cliente |
| `trabajador_id` | `UUID` | No | | FK a `perfiles(id)`, `ON DELETE RESTRICT` |
| `operacion_id` | `INT` | No | | FK a `operaciones(id)`, `ON DELETE RESTRICT` |
| `color_id` | `INT` | No | | FK a `colores(id)`, `ON DELETE RESTRICT` |
| `cantidad` | `INT` | No | | `CHECK (cantidad > 0)` |
| `talla` | `VARCHAR(20)` | No | `'Única'` | `CHECK` en `Única, XS, S, M, L, XL, XXL` |
| `lote` | `VARCHAR(100)` | Sí | | El disparador lo normaliza (§4.1) |
| `precio_aplicado` | `DECIMAL(10,2)` | No | `0.00` | Lo fija el disparador al insertar (§4.1) |
| `fecha_trabajo` | `DATE` | No | `public.hoy_taller()` | Lo envía el cliente; el disparador no lo valida |
| `created_at` | `TIMESTAMPTZ` | Sí | `NOW()` | El cliente envía la hora de registro; el disparador no la valida |

Índices: `ix_registros_fecha (fecha_trabajo)`, `ix_registros_trabajador_fecha (trabajador_id, fecha_trabajo)` e `ix_registros_operacion (operacion_id)`.

### 3.6 `turnos`

| Columna | Tipo | Nulo | Defecto | Restricciones / nota |
| --- | --- | --- | --- | --- |
| `id` | `SERIAL` | No | | PK |
| `local_id` | `UUID` | No | | `UNIQUE` |
| `trabajador_id` | `UUID` | No | | FK a `perfiles(id)`, `ON DELETE RESTRICT` |
| `fecha` | `DATE` | No | `public.hoy_taller()` | |
| `hora_inicio` | `TIMESTAMPTZ` | No | | |
| `hora_fin` | `TIMESTAMPTZ` | Sí | | |
| `total_horas` | `DECIMAL(5,2)` | Sí | | Lo calcula el disparador al cerrar |
| `estado` | `TEXT` | No | `'abierto'` | `CHECK` en `abierto, cerrado` |
| `es_anomalo` | `BOOLEAN` | Sí | `false` | Lo calcula el disparador al cerrar |
| `server_sync_time` | `TIMESTAMPTZ` | Sí | `NOW()` | El disparador lo fija a `NOW()` en cada `INSERT` y `UPDATE` |

Restricción `turno_cerrado_con_fin`: `estado = 'abierto' OR hora_fin IS NOT NULL`. Índice único parcial `uq_turno_abierto_por_trabajador` sobre `(trabajador_id) WHERE estado = 'abierto'`: un segundo turno abierto del mismo operario falla con `23505`. Otros índices: `ix_turnos_fecha (fecha)` e `ix_turnos_trabajador_fecha (trabajador_id, fecha)`.

## 4. Disparadores y códigos de error

### 4.1 `tr_validar_precio_produccion` (`BEFORE INSERT OR UPDATE` sobre `registros_produccion`)

| Evento | Comportamiento | Código |
| --- | --- | --- |
| `INSERT` | `lote` pasa a `NULLIF(UPPER(BTRIM(lote)), '')`. | |
| `INSERT` | `cantidad` nula o `<= 0` se rechaza. | `LK001` |
| `INSERT` | `operacion_id` nulo o inexistente se rechaza. | `LK002` |
| `INSERT` | Una tarifa de la operación `<= 0` se rechaza. Con el `CHECK (precio_fijo > 0)` de `operaciones`, esta rama no debería alcanzarse. | `LK003` |
| `INSERT` | `precio_aplicado` toma el `precio_fijo` vigente de la operación en ese momento. | |
| `UPDATE` con sesión (`auth.uid()` no nulo) | Si cambia `trabajador_id`, `operacion_id`, `color_id`, `cantidad`, `talla`, `fecha_trabajo` o `lote` (normalizado), se rechaza. | `LK004` |
| `UPDATE` con sesión | Si solo cambian otros campos, se restauran sin error `precio_aplicado`, `local_id`, `created_at` y `lote`. | |
| `UPDATE` sin sesión (editor SQL) | Se permite y se respeta lo escrito, incluido el precio. | |

El disparador no valida `fecha_trabajo`, `created_at` ni que la operación esté activa. Un `color_id` inexistente falla por la clave foránea (`23503`).

### 4.2 `tr_validar_turno` (`BEFORE INSERT OR UPDATE` sobre `turnos`)

| Regla | Detalle |
| --- | --- |
| `server_sync_time` | Se fija a `NOW()` en cada `INSERT` y `UPDATE`. |
| Cálculo de horas | Solo si `estado = 'cerrado'` y `hora_fin` no es nula: `total_horas = ROUND(horas, 2)`. |
| Anomalía por duración | `es_anomalo = true` si `total_horas <= 0` (se guarda `0`), `total_horas > 12` o, desde el script 05, `total_horas < 0.1` (6 minutos). |
| Anomalía por reloj | `es_anomalo = true` si `hora_fin > NOW() + 30 minutos`. |
| Marca | `es_anomalo` solo se recalcula cuando el turno queda cerrado con `hora_fin`. No es una marca inalterable (ver [security.md](./security.md)). |

## 5. Seguridad a nivel de fila (RLS)

RLS está habilitado en las seis tablas.

| Tabla | SELECT | INSERT | UPDATE | DELETE |
| --- | --- | --- | --- | --- |
| `perfiles` | Propio o administrador | Administrador (política `FOR ALL`); el perfil de cada cuenta nueva lo crea `handle_new_user` | Propio, sin cambiar `rol`; administrador | Administrador |
| `prendas`, `operaciones`, `colores` | Cualquier usuario autenticado | Administrador | Administrador | Administrador |
| `registros_produccion` | Propio o administrador | Propio (`trabajador_id = auth.uid()`) | Propio (política «Trabajador actualiza sus registros (Upsert)») | Ninguna |
| `turnos` | Propio o administrador | Propio | Propio | Ninguna |

Notas:

* El administrador no tiene políticas de escritura sobre `registros_produccion` ni `turnos`.
* Las políticas de administrador usan `get_user_rol() = 'admin'`.
* El script 00 concede privilegios amplios a `anon` y `authenticated`; las funciones `admin_*` se revocan a `PUBLIC` y `anon` en el script 05. Ver [security.md](./security.md).

## 6. Vistas

Todas con `security_invoker = true`. El cliente no las consulta: el panel de administración usa las funciones del §7.

| Vista | Contenido | Nota |
| --- | --- | --- |
| `v_resumen_diario` | Piezas e importe (`SUM(cantidad * precio_aplicado)`) por trabajador y `fecha_trabajo` | |
| `v_resumen_semanal` | Lo mismo por semana (`DATE_TRUNC('week')`, texto `AAAA-MM-DD`) | La semana de PostgreSQL empieza el lunes |
| `v_tarifa_horaria` | Importe del día dividido entre las horas de los turnos cerrados | División `NUMERIC` sin redondeo |
| `v_ranking_trabajadores` | Piezas e importe por operario y fecha | Solo perfiles con rol `trabajador` |
| `v_eficiencia_trabajadores` | Horas, importe y eficiencia por operario y fecha | Solo turnos cerrados |

## 7. Funciones de administración (script 05)

### 7.1 `admin_resumen_operarios(p_desde date, p_hasta date)`

* Devuelve una fila por perfil con rol `trabajador`, incluso sin producción: `trabajador_id, nombres, apellidos, piezas, importe, horas_cerradas, importe_cerrado, dias_cerrados`.
* **Día cerrado:** día con al menos un turno y todos sus turnos en estado `cerrado`. Solo esos días suman a `horas_cerradas`, `importe_cerrado` y `dias_cerrados`.
* El `$/hora` no se calcula en SQL: la aplicación divide `importe_cerrado` entre `horas_cerradas`.
* Orden: importe descendente, luego apellidos y nombres.

### 7.2 `admin_registros(p_desde, p_hasta, p_operario, p_prenda, p_color, p_buscar, p_limit, p_offset)`

* Filtra por rango de `fecha_trabajo`, operario, prenda y color. `p_buscar` busca en lote, nombre de operación y nombre del operario, con los comodines `%`, `_` y `\` escapados.
* `p_limit` se limita a 1–1000 y `p_offset` no baja de 0.
* Cada fila repite `total_filas`, `total_piezas` y `total_importe` del filtro completo. Una página fuera de rango no devuelve filas.
* Orden: `fecha_trabajo`, `created_at` e `id`, todos descendentes.
* Permisos: `REVOKE` a `PUBLIC` y `anon`; `GRANT EXECUTE` a `authenticated` y `service_role`.

## 8. Tipos generados (`supabase.ts`)

* `numeric` y `DECIMAL` se tipan como `number`; el código tolera cadenas con `toNumber` (`format.ts`).
* `rol` es `rol_usuario | null` y `activo` es `boolean | null`.
* Las funciones expuestas son `admin_registros`, `admin_resumen_operarios`, `get_user_rol` y `hoy_taller`.

## 9. Base local Dexie (`SewingDB`)

Una sola versión declarada: `version(1)`. Solo se declaran índices simples; no hay índices compuestos.

| Tabla local | Clave primaria e índices | Interfaz |
| --- | --- | --- |
| `registros_produccion` | `local_id`; índices `trabajador_id`, `fecha_trabajo`, `sync_status`, `created_at` | `RegistroLocal` |
| `turnos` | `local_id`; índices `trabajador_id`, `fecha`, `estado`, `sync_status` | `TurnoLocal` |
| `prendas` | `id`; índices `codigo`, `activo` | `CatalogItem` |
| `operaciones` | `id`; índices `prenda_id`, `activo` | `CatalogItem` |
| `colores` | `id`; índice `activo` | `CatalogItem` |

Valores de `SyncStatus` declarados: `pending`, `sending`, `synced` y `error`. El código actual solo escribe `pending`, `synced` y `error`; `sending` se lee pero ningún flujo lo persiste.

| Interfaz | Campos | Diferencias con el servidor |
| --- | --- | --- |
| `RegistroLocal` | `local_id`, `trabajador_id?`, `operacion_id`, `color_id`, `cantidad`, `talla`, `lote`, `precio_aplicado`, `fecha_trabajo`, `created_at`, `sync_status` y nombres de apoyo (`prenda_nombre`, `operacion_nombre`, `color_nombre`, `color_hex`) | `lote` es `string` (en el servidor puede ser nulo y se normaliza). `precio_aplicado` es la tarifa **estimada** del catálogo local y no se reemplaza por la del servidor. `trabajador_id` es opcional |
| `TurnoLocal` | `local_id`, `trabajador_id?`, `fecha`, `hora_inicio`, `hora_fin?`, `total_horas?`, `estado`, `sync_status` | Sin `es_anomalo`. `total_horas` local es un cálculo del cliente (`time.ts`); el del servidor es `ROUND(...,2)` |
| `CatalogItem` | `id`, `nombre`, `codigo?`, `codigo_hex?`, `prenda_id?`, `precio_fijo?`, `tiempo_estimado_minutos?`, `activo`, `creado_en?`, `server_sync?` | `precio_fijo` como `number` |

Observaciones:

* Añadir campos **no indexados** a los objetos guardados no exige subir la versión de Dexie; un índice nuevo sí exige `version(2)`.
* No existen campos `error_code`, `error_message` ni `es_anomalo` en las interfaces locales.
* Los catálogos locales se reemplazan completos con `clear()` y `bulkPut()` por tabla, solo cuando la respuesta del servidor es válida y solo con filas `activo = true`.

## 10. Convención monetaria

* **Servidor:** `precio_aplicado` y `precio_fijo` son `DECIMAL(10,2)`, `cantidad` es `INT` y las sumas de vistas y funciones son `NUMERIC` exactas.
* **Cliente:** los importes son `number` (coma flotante) con redondeos locales a 2 decimales. Seguimiento: [ROADMAP.md](../ROADMAP.md).