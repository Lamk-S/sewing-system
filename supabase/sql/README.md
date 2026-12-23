# Scripts SQL de Supabase

Scripts que crean el backend de LamkSew (esquema, funciones, disparadores y políticas RLS) en un proyecto de Supabase. Se ejecutan a mano en el editor SQL del proyecto, en el orden indicado. Este directorio no es `supabase/migrations/`: la CLI de Supabase no los aplica.

## Antes de ejecutar

* `00_borrado_total` y `04_data` **destruyen datos**. Ejecútalos solo en un proyecto desechable (desarrollo o demo) o con una copia de seguridad verificada. Sigue la confirmación del [Runbook](../../docs/runbook.md#4-preparar-una-base-de-supabase-desarrollo-o-demo), sección 4.1.
* `03_update_profile` y `04_data` son **plantillas**: llevan marcadores `<...>` que debes reemplazar por valores reales antes de ejecutarlos.
* Mientras queden marcadores, ambas plantillas fallan con un error de sintaxis de UUID y no cambian nada.

## Orden de ejecución

| Orden | Script | Qué hace |
| --- | --- | --- |
| 1 | `00_borrado_total.sql` | Borra y recrea el esquema `public` y reasigna privilegios. Conserva `auth` |
| 2 | `01_sql_maestro.sql` | Tipos, tablas, índices, funciones, disparadores, políticas RLS y vistas |
| 3 | `02_trigger_profile.sql` | Crea el perfil de las cuentas de `auth` que no lo tengan |
| 4 | `03_update_profile.sql` | **Plantilla.** Asigna rol y nombre a cuentas concretas, por id |
| 5 | `04_data.sql` | **Plantilla.** Vacía las tablas de negocio y carga datos de ejemplo |
| 6 | `05_admin.sql` | Funciones del panel de administración y regla de turnos de menos de 6 minutos |

Las cuentas deben existir en Supabase Auth (Authentication > Users) antes de ejecutar `02` y `03`. Los ids de cuenta se copian de esa misma pantalla.

## Comprobar el esquema

`verificar_esquema.sql` solo contiene `SELECT`. Devuelve una línea por objeto del esquema `public` y permite comparar un proyecto de Supabase con una base creada solo con estos scripts. Las instrucciones están en el encabezado del archivo.

## Más información

* [Diccionario de datos](../../docs/database-dictionary.md)
* [Runbook](../../docs/runbook.md)
* [Seguridad](../../docs/security.md)