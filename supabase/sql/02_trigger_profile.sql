-- =======================================================
-- LAMKSEW - 02 PERFILES AUTOMÁTICOS
-- Ejecutar DESPUÉS de 01_sql_maestro.sql y ANTES de 03_update_profile.sql.
-- Orden de ejecución: 00, 01, 02, 03, 04, 05 (ver supabase/sql/README.md).
-- El disparador on_auth_user_created sobre auth.users se crea en el script 01.
-- =======================================================

-- =======================================================
-- 1. RECUPERAR USUARIOS EXISTENTES
-- =======================================================
-- Insertamos los usuarios que están en auth.users pero faltan en public.perfiles
INSERT INTO public.perfiles (id, nombres, apellidos, email, rol)
SELECT 
    id, 
    COALESCE(raw_user_meta_data->>'nombres', 'Usuario'), 
    COALESCE(raw_user_meta_data->>'apellidos', 'Registrado'), 
    email, 
    'trabajador'::rol_usuario 
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.perfiles);

-- =======================================================
-- 2. AUTOMATIZAR FUTUROS REGISTROS (TRIGGER)
-- =======================================================
-- Creamos la función que se ejecutará automáticamente
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.perfiles (id, nombres, apellidos, email, rol)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'nombres', 'Nuevo'),
    COALESCE(new.raw_user_meta_data->>'apellidos', 'Usuario'),
    new.email,
    'trabajador'::rol_usuario
  );
  RETURN new;
END;
$$;