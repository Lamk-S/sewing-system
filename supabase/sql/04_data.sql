-- =======================================================
-- LAMKSEW - 04 DATOS DE EJEMPLO (PLANTILLA)
-- Ejecutar al final, DESPUÉS de 03_update_profile.sql y ANTES de 05_admin.sql.
-- Orden de ejecución: 00, 01, 02, 03, 04, 05 (ver supabase/sql/README.md).
--
-- ADVERTENCIA: este script VACÍA las tablas de negocio (registros_produccion,
-- turnos, operaciones, prendas y colores) antes de cargar los datos de ejemplo.
-- Ejecutar solo en un proyecto de Supabase desechable (desarrollo o demo) o con
-- una copia de seguridad verificada. Ver docs/runbook.md, sección 4.1.
--
-- ESTA ES UNA PLANTILLA. No la ejecutes tal cual. Antes de ejecutarla:
--   1. Haz que existan dos cuentas de operario (ver 03_update_profile.sql).
--   2. Reemplaza <id_operario_1> y <id_operario_2> (una sola vez cada uno, en la
--      sección 6) por el id de esas cuentas, conservando las comillas simples.
-- Mientras queden marcadores <...>, la ejecución falla con un error de sintaxis
-- de UUID y, al ir dentro de una transacción, no cambia nada.
--
-- Qué carga:
--   * Catálogo: 12 colores, 7 prendas y 31 operaciones (CAS-001 y CAM-001 quedan sin
--     operaciones a propósito).
--   * Dos operarios con turnos de los últimos días y su producción. Los turnos de hoy
--     quedan abiertos.
--   * El precio de cada bulto no se escribe: lo fija el servidor desde la operación.
-- Horas del taller en America/Lima.
-- =======================================================

BEGIN;

-- 1. LIMPIEZA TOTAL
TRUNCATE TABLE public.registros_produccion RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.turnos RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.operaciones RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.prendas RESTART IDENTITY CASCADE;
TRUNCATE TABLE public.colores RESTART IDENTITY CASCADE;

-- 2. PERFILES
--    Los roles y nombres se preparan en 03_update_profile.sql.

-- 3. CATÁLOGO DE COLORES (12)
INSERT INTO public.colores (nombre, codigo_hex, activo) VALUES
('Blanco Óptico', '#FFFFFF', true),     -- 1
('Negro Reactivo', '#1A1A1A', true),    -- 2
('Azul Marino', '#000080', true),       -- 3
('Gris Melange', '#9E9E9E', true),      -- 4
('Rojo Carmesí', '#DC143C', true),      -- 5
('Verde Olivo', '#556B2F', true),       -- 6
('Palo Rosa', '#F4C2C2', true),         -- 7
('Acero', '#4682B4', true),             -- 8
('Mostaza', '#FFDB58', true),           -- 9
('Vino Tinto', '#800000', true),        -- 10
('Beige Arena', '#F5F5DC', true),       -- 11
('Turquesa', '#40E0D0', true);          -- 12

-- 4. CATÁLOGO DE PRENDAS (7)
INSERT INTO public.prendas (codigo, nombre, activo) VALUES
('POL-001', 'Polo Cuello Redondo M/C (Algodón)', true), -- 1
('POL-002', 'Polo Camisero Piqué M/C', true),           -- 2
('SUD-001', 'Polera con Capucha (Hoodie)', true),       -- 3
('PAN-001', 'Pantalón Buzo Jogger', true),              -- 4
('CAS-001', 'Casaca Cortavientos con Cierre', true),    -- 5 (sin operaciones, a propósito)
('SHR-001', 'Short Deportivo Microfibra', true),        -- 6
('CAM-001', 'Camisa de Vestir Manga Larga', true);      -- 7 (sin operaciones, a propósito)

-- 5. CATÁLOGO DE OPERACIONES
-- POL-001 (IDs 1 al 7)
INSERT INTO public.operaciones (prenda_id, nombre, precio_fijo, tiempo_estimado_minutos, activo) VALUES
(1, 'Cerrar Hombros', 0.05, 0.5, true),
(1, 'Pegar Cuello (Rib)', 0.08, 1.0, true),
(1, 'Pegar Mangas', 0.10, 1.5, true),
(1, 'Cerrar Costados (Remalle)', 0.12, 1.5, true),
(1, 'Basta de Mangas (Recubridora)', 0.08, 1.0, true),
(1, 'Basta de Faldón (Recubridora)', 0.09, 1.0, true),
(1, 'Atracar y Limpiar', 0.03, 0.5, true);

-- POL-002 (IDs 8 al 14)
INSERT INTO public.operaciones (prenda_id, nombre, precio_fijo, tiempo_estimado_minutos, activo) VALUES
(2, 'Preparar y Pegar Pechera', 0.35, 3.0, true),
(2, 'Pegar Cuello Tejido', 0.25, 2.0, true),
(2, 'Cerrar Hombros', 0.05, 0.5, true),
(2, 'Pegar Mangas', 0.10, 1.5, true),
(2, 'Cerrar Costados', 0.12, 1.5, true),
(2, 'Basta Inferior', 0.09, 1.0, true),
(2, 'Hacer Ojales y Pegar Botones', 0.15, 2.0, true);

-- SUD-001 (IDs 15 al 20)
INSERT INTO public.operaciones (prenda_id, nombre, precio_fijo, tiempo_estimado_minutos, activo) VALUES
(3, 'Armar Capucha', 0.20, 2.0, true),
(3, 'Pegar Bolsillo Canguro', 0.25, 2.5, true),
(3, 'Pegar Capucha a Cuerpo', 0.20, 2.0, true),
(3, 'Pegar Mangas', 0.15, 1.5, true),
(3, 'Cerrar Costados', 0.18, 2.0, true),
(3, 'Pegar Puños y Pretina (Rib)', 0.30, 3.0, true);

-- PAN-001 (IDs 21 al 26)
INSERT INTO public.operaciones (prenda_id, nombre, precio_fijo, tiempo_estimado_minutos, activo) VALUES
(4, 'Armar Bolsillos Laterales', 0.30, 3.0, true),
(4, 'Cerrar Tiro (Delantero y Espalda)', 0.15, 1.5, true),
(4, 'Cerrar Entrepierna', 0.15, 1.5, true),
(4, 'Cerrar Costados', 0.18, 2.0, true),
(4, 'Pegar Elástico y Pretina', 0.40, 4.0, true),
(4, 'Pegar Puños de Pierna', 0.25, 2.0, true);

-- SHR-001 (IDs 27 al 31)
INSERT INTO public.operaciones (prenda_id, nombre, precio_fijo, tiempo_estimado_minutos, activo) VALUES
(6, 'Armar Bolsillos Ocultos', 0.25, 2.5, true),
(6, 'Cerrar Tiro y Entrepierna', 0.20, 2.0, true),
(6, 'Pegar Elástico (Cinturera)', 0.35, 3.5, true),
(6, 'Basta de Piernas', 0.12, 1.5, true),
(6, 'Pasar Cordón', 0.05, 1.0, true);

-- 6. TURNOS Y PRODUCCIÓN
DO $$
DECLARE
    tz text := 'America/Lima';
    v_operario_1 uuid := '<id_operario_1>';
    v_operario_2 uuid := '<id_operario_2>';
    fecha_hoy date := public.hoy_taller();
    fecha_ayer date := public.hoy_taller() - 1;
    fecha_ant_ayer date := public.hoy_taller() - 2;
    fecha_hace_3 date := public.hoy_taller() - 3;
BEGIN
    IF EXISTS (SELECT 1 FROM public.perfiles WHERE id = v_operario_1)
       AND EXISTS (SELECT 1 FROM public.perfiles WHERE id = v_operario_2) THEN

        -- TURNOS OPERARIO 1: días anteriores cerrados; hoy ABIERTO
        INSERT INTO public.turnos (trabajador_id, fecha, hora_inicio, hora_fin, estado, local_id) VALUES
        (v_operario_1, fecha_hace_3,   (fecha_hace_3   + time '08:00') AT TIME ZONE tz, (fecha_hace_3   + time '18:00') AT TIME ZONE tz, 'cerrado', gen_random_uuid()),
        (v_operario_1, fecha_ant_ayer, (fecha_ant_ayer + time '08:15') AT TIME ZONE tz, (fecha_ant_ayer + time '18:30') AT TIME ZONE tz, 'cerrado', gen_random_uuid()),
        (v_operario_1, fecha_ayer,     (fecha_ayer     + time '07:50') AT TIME ZONE tz, (fecha_ayer     + time '18:00') AT TIME ZONE tz, 'cerrado', gen_random_uuid()),
        (v_operario_1, fecha_hoy,      LEAST((fecha_hoy + time '08:05') AT TIME ZONE tz, NOW() - INTERVAL '1 hour'), NULL, 'abierto', gen_random_uuid());

        -- PRODUCCIÓN OPERARIO 1 (el precio lo fija el servidor desde la operación)
        INSERT INTO public.registros_produccion (trabajador_id, operacion_id, color_id, talla, lote, cantidad, fecha_trabajo, local_id) VALUES
        (v_operario_1, 1, 1, 'S', 'OP-100', 120, fecha_hace_3, gen_random_uuid()),
        (v_operario_1, 2, 1, 'S', 'OP-100', 120, fecha_hace_3, gen_random_uuid()),
        (v_operario_1, 3, 1, 'M', 'OP-101', 150, fecha_hace_3, gen_random_uuid()),
        (v_operario_1, 4, 1, 'M', 'OP-101', 150, fecha_hace_3, gen_random_uuid()),

        (v_operario_1, 8, 3, 'L', 'PQ-200', 80, fecha_ant_ayer, gen_random_uuid()),
        (v_operario_1, 9, 3, 'L', 'PQ-200', 80, fecha_ant_ayer, gen_random_uuid()),
        (v_operario_1, 8, 2, 'XL', 'PQ-201', 75, fecha_ant_ayer, gen_random_uuid()),

        (v_operario_1, 5, 1, 'M', 'OP-101', 150, fecha_ayer, gen_random_uuid()),
        (v_operario_1, 6, 1, 'M', 'OP-101', 150, fecha_ayer, gen_random_uuid()),
        (v_operario_1, 29, 2, 'M', 'SH-500', 100, fecha_ayer, gen_random_uuid()),

        (v_operario_1, 30, 2, 'M', 'SH-500', 100, fecha_hoy, gen_random_uuid()),
        (v_operario_1, 31, 2, 'M', 'SH-500', 100, fecha_hoy, gen_random_uuid());

        -- TURNOS OPERARIO 2: días anteriores cerrados; hoy ABIERTO
        INSERT INTO public.turnos (trabajador_id, fecha, hora_inicio, hora_fin, estado, local_id) VALUES
        (v_operario_2, fecha_hace_3,   (fecha_hace_3   + time '08:30') AT TIME ZONE tz, (fecha_hace_3   + time '18:30') AT TIME ZONE tz, 'cerrado', gen_random_uuid()),
        (v_operario_2, fecha_ant_ayer, (fecha_ant_ayer + time '08:00') AT TIME ZONE tz, (fecha_ant_ayer + time '18:00') AT TIME ZONE tz, 'cerrado', gen_random_uuid()),
        (v_operario_2, fecha_ayer,     (fecha_ayer     + time '08:10') AT TIME ZONE tz, (fecha_ayer     + time '18:15') AT TIME ZONE tz, 'cerrado', gen_random_uuid()),
        (v_operario_2, fecha_hoy,      LEAST((fecha_hoy + time '08:00') AT TIME ZONE tz, NOW() - INTERVAL '1 hour'), NULL, 'abierto', gen_random_uuid());

        -- PRODUCCIÓN OPERARIO 2
        INSERT INTO public.registros_produccion (trabajador_id, operacion_id, color_id, talla, lote, cantidad, fecha_trabajo, local_id) VALUES
        (v_operario_2, 15, 4, 'M', 'HD-300', 60, fecha_hace_3, gen_random_uuid()),
        (v_operario_2, 16, 4, 'M', 'HD-300', 60, fecha_hace_3, gen_random_uuid()),
        (v_operario_2, 17, 4, 'M', 'HD-300', 60, fecha_hace_3, gen_random_uuid()),

        (v_operario_2, 21, 2, 'L', 'JG-400', 70, fecha_ant_ayer, gen_random_uuid()),
        (v_operario_2, 22, 2, 'L', 'JG-400', 70, fecha_ant_ayer, gen_random_uuid()),
        (v_operario_2, 23, 2, 'L', 'JG-400', 70, fecha_ant_ayer, gen_random_uuid()),

        (v_operario_2, 25, 2, 'L', 'JG-400', 70, fecha_ayer, gen_random_uuid()),
        (v_operario_2, 26, 2, 'L', 'JG-400', 70, fecha_ayer, gen_random_uuid()),
        (v_operario_2, 20, 10, 'S', 'HD-301', 50, fecha_ayer, gen_random_uuid()),

        (v_operario_2, 16, 10, 'S', 'HD-301', 50, fecha_hoy, gen_random_uuid()),
        (v_operario_2, 18, 10, 'S', 'HD-301', 50, fecha_hoy, gen_random_uuid());

    END IF;
END $$;

-- Recalcular horas de los turnos cerrados (el trigger ya lo hace al insertar; esto lo audita)
UPDATE public.turnos
SET total_horas = ROUND((EXTRACT(EPOCH FROM (hora_fin - hora_inicio)) / 3600)::numeric, 2)
WHERE estado = 'cerrado' AND hora_fin IS NOT NULL;

COMMIT;

NOTIFY pgrst, 'reload schema';