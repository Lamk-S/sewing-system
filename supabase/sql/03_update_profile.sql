-- =======================================================
-- LAMKSEW - 03 PERFILES (PLANTILLA)
-- Ejecutar DESPUÉS de 02_trigger_profile.sql y ANTES de 04_data.sql.
-- Orden de ejecución: 00, 01, 02, 03, 04, 05 (ver supabase/sql/README.md).
--
-- ESTA ES UNA PLANTILLA. No la ejecutes tal cual. Antes de ejecutarla:
--   1. Crea las cuentas en Supabase (Authentication > Users). El script 02
--      les crea el perfil con rol "trabajador".
--   2. Copia el id (UUID) de cada cuenta desde Authentication > Users.
--   3. Reemplaza cada marcador <...> por el valor real, conservando las
--      comillas simples. Borra los bloques que no necesites.
--
-- Las cuentas se identifican por id, no por correo.
-- Mientras queden marcadores <...>, la ejecución falla con un error de
-- sintaxis de UUID y no cambia nada.
-- =======================================================

-- 1. ADMINISTRADOR
UPDATE public.perfiles
SET rol = 'admin', nombres = '<nombres_admin>', apellidos = '<apellidos_admin>'
WHERE id = '<id_cuenta_admin>'
RETURNING id, nombres, apellidos, rol;

-- 2. OPERARIO 1 (mantiene el rol "trabajador")
UPDATE public.perfiles
SET nombres = '<nombres_operario_1>', apellidos = '<apellidos_operario_1>'
WHERE id = '<id_operario_1>'
RETURNING id, nombres, apellidos, rol;

-- 3. OPERARIO 2 (mantiene el rol "trabajador")
UPDATE public.perfiles
SET nombres = '<nombres_operario_2>', apellidos = '<apellidos_operario_2>'
WHERE id = '<id_operario_2>'
RETURNING id, nombres, apellidos, rol;

-- 4. VERIFICACIÓN
SELECT id, nombres, apellidos, rol FROM public.perfiles ORDER BY rol, apellidos;