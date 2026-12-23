-- =======================================================
-- LAMKSEW - VERIFICAR ESQUEMA (solo lectura)
--
-- Genera una línea de texto por cada objeto del esquema public (columnas,
-- restricciones, índices, disparadores, políticas RLS, funciones, vistas,
-- tipos y privilegios). Sirve para comparar un proyecto de Supabase con el
-- que resulta de ejecutar los scripts 00 a 05.
--
-- No modifica nada: solo contiene SELECT. No forma parte del orden 00 a 05.
--
-- Uso:
--   1. Ejecutarlo en el editor SQL del proyecto a comprobar.
--   2. Exportar el resultado (una columna, "huella") a un archivo de texto.
--   3. Repetirlo en una base creada solo con los scripts 00 a 05 y comparar
--      ambos archivos con una herramienta de diferencias (por ejemplo, diff).
--
-- Notas:
--   * Si los dos proyectos usan versiones distintas de PostgreSQL, pueden
--     aparecer diferencias de formato en vistas o expresiones. Revisarlas
--     una a una antes de darlas por un error.
--   * Las líneas 'FUNCION' comparan el cuerpo con md5: una diferencia indica
--     que el cuerpo es distinto, no cuál es la diferencia.
--   * El resultado puede incluir objetos de extensiones o de Supabase en
--     public. Una línea que solo existe en el proyecto remoto es un hallazgo
--     que hay que explicar, no necesariamente un error.
-- =======================================================

WITH
tablas AS (
  SELECT c.oid, c.relname, c.relkind, c.relrowsecurity, c.reloptions
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind IN ('r', 'v', 'm', 'p')
),
lineas AS (
  -- Tablas y vistas, con RLS y opciones
  SELECT 'RELACION|' || t.relname || '|' || t.relkind::text || '|rls=' || t.relrowsecurity
         || '|opciones=' || COALESCE(array_to_string(t.reloptions, ','), '') AS linea
  FROM tablas t

  UNION ALL
  -- Columnas
  SELECT 'COLUMNA|' || t.relname || '|' || a.attname || '|' || format_type(a.atttypid, a.atttypmod)
         || '|notnull=' || a.attnotnull
         || '|default=' || COALESCE(pg_get_expr(d.adbin, d.adrelid), '')
  FROM tablas t
  JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum > 0 AND NOT a.attisdropped
  LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
  WHERE t.relkind IN ('r', 'p')

  UNION ALL
  -- Restricciones
  SELECT 'RESTRICCION|' || t.relname || '|' || co.conname || '|' || pg_get_constraintdef(co.oid)
  FROM tablas t
  JOIN pg_constraint co ON co.conrelid = t.oid

  UNION ALL
  -- Índices
  SELECT 'INDICE|' || i.tablename || '|' || i.indexname || '|' || i.indexdef
  FROM pg_indexes i
  WHERE i.schemaname = 'public'

  UNION ALL
  -- Disparadores sobre tablas de public y sobre auth.users
  SELECT 'DISPARADOR|' || c.relname || '|' || tg.tgname || '|' || pg_get_triggerdef(tg.oid)
  FROM pg_trigger tg
  JOIN pg_class c ON c.oid = tg.tgrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE NOT tg.tgisinternal
    AND ((n.nspname = 'public') OR (n.nspname = 'auth' AND c.relname = 'users'))

  UNION ALL
  -- Políticas RLS
  SELECT 'POLITICA|' || p.tablename || '|' || p.policyname || '|' || p.cmd
         || '|roles=' || array_to_string(p.roles, ',')
         || '|using=' || COALESCE(p.qual, '')
         || '|check=' || COALESCE(p.with_check, '')
  FROM pg_policies p
  WHERE p.schemaname = 'public'

  UNION ALL
  -- Funciones
  SELECT 'FUNCION|' || pr.proname || '(' || pg_get_function_identity_arguments(pr.oid) || ')'
         || '|security_definer=' || pr.prosecdef
         || '|config=' || COALESCE(array_to_string(pr.proconfig, ','), '')
         || '|cuerpo_md5=' || md5(pr.prosrc)
  FROM pg_proc pr
  JOIN pg_namespace n ON n.oid = pr.pronamespace
  WHERE n.nspname = 'public'

  UNION ALL
  -- Vistas (definición con md5)
  SELECT 'VISTA|' || t.relname || '|definicion_md5=' || md5(pg_get_viewdef(t.oid))
  FROM tablas t
  WHERE t.relkind = 'v'

  UNION ALL
  -- Tipos enumerados
  SELECT 'ENUM|' || ty.typname || '|' || string_agg(e.enumlabel, ',' ORDER BY e.enumsortorder)
  FROM pg_type ty
  JOIN pg_namespace n ON n.oid = ty.typnamespace
  JOIN pg_enum e ON e.enumtypid = ty.oid
  WHERE n.nspname = 'public'
  GROUP BY ty.typname

  UNION ALL
  -- Privilegios sobre tablas y vistas
  SELECT 'PRIVILEGIO_TABLA|' || g.table_name || '|' || g.grantee || '|'
         || string_agg(g.privilege_type, ',' ORDER BY g.privilege_type)
  FROM information_schema.role_table_grants g
  WHERE g.table_schema = 'public'
    AND g.grantee IN ('anon', 'authenticated', 'service_role')
  GROUP BY g.table_name, g.grantee

  UNION ALL
  -- Privilegio de ejecución sobre funciones
  SELECT 'PRIVILEGIO_FUNCION|' || r.routine_name || '|' || r.grantee || '|' || r.privilege_type
  FROM information_schema.role_routine_grants r
  WHERE r.routine_schema = 'public'
    AND r.grantee IN ('anon', 'authenticated', 'service_role')
)
SELECT huella
FROM (
  SELECT regexp_replace(linea, '\s+', ' ', 'g') AS huella
  FROM lineas
) AS resultado
ORDER BY huella COLLATE "C";