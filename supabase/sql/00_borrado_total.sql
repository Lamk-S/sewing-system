-- =======================================================
-- LAMKSEW - 00 BORRADO TOTAL
--
-- ADVERTENCIA: elimina TODO el esquema public (tablas, funciones, vistas y
-- datos). El esquema auth se conserva, pero la tabla perfiles se borra.
-- Ejecutar solo en un proyecto de Supabase desechable (desarrollo o demo) o
-- con una copia de seguridad verificada. Ver docs/runbook.md, sección 4.1.
-- Orden de ejecución: 00, 01, 02, 03, 04, 05 (ver supabase/sql/README.md).
-- =======================================================

DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres, anon, authenticated, service_role;
NOTIFY pgrst, 'reload schema';