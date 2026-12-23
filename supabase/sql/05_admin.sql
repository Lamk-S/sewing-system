-- =======================================================
-- LAMKSEW - 05 ADMIN (panel del administrador)
-- Ejecutar DESPUÉS de 04_data.sql. Orden de ejecución: 00, 01, 02, 03, 04, 05.
--
-- Qué agrega:
--   1. admin_resumen_operarios(desde, hasta)  -> pantallas Taller y Operarios
--   2. admin_registros(...)                   -> pantalla Registros y exportaciones
--   3. Turnos de menos de 6 minutos pasan a ser "anómalos" (cierre inmediato)
--
-- Por qué funciones y no consultas desde la app:
--   Supabase devuelve como máximo 1000 filas por consulta. Sumando en el servidor,
--   los totales y el $/hora salen completos aunque haya miles de bultos.
--   Ambas funciones son SECURITY INVOKER: respetan RLS (el administrador ve todo,
--   un operario solo vería lo suyo).
-- =======================================================

-- -------------------------------------------------------
-- 1. RESUMEN POR OPERARIO
--    "Día cerrado" = día con al menos un turno y TODOS sus turnos cerrados.
--    Solo esos días entran en horas_cerradas, importe_cerrado y dias_cerrados.
--    $/hora = importe_cerrado / horas_cerradas (se calcula en la app).
--    Devuelve todos los operarios, también los que no produjeron (piezas = 0).
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_resumen_operarios(p_desde date, p_hasta date)
RETURNS TABLE (
  trabajador_id   uuid,
  nombres         text,
  apellidos       text,
  piezas          bigint,
  importe         numeric,
  horas_cerradas  numeric,
  importe_cerrado numeric,
  dias_cerrados   integer
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH prod AS (
    SELECT rp.trabajador_id, rp.fecha_trabajo AS fecha,
           SUM(rp.cantidad)::bigint AS piezas,
           SUM(rp.cantidad * rp.precio_aplicado) AS importe
    FROM public.registros_produccion rp
    WHERE rp.fecha_trabajo BETWEEN p_desde AND p_hasta
    GROUP BY rp.trabajador_id, rp.fecha_trabajo
  ),
  cerrados AS (
    SELECT t.trabajador_id, t.fecha, SUM(t.total_horas) AS horas
    FROM public.turnos t
    WHERE t.fecha BETWEEN p_desde AND p_hasta
    GROUP BY t.trabajador_id, t.fecha
    HAVING bool_and(t.estado = 'cerrado')
  ),
  dia AS (
    SELECT COALESCE(a.trabajador_id, b.trabajador_id) AS trabajador_id,
           a.piezas, a.importe, b.horas,
           (b.fecha IS NOT NULL) AS cerrado
    FROM prod a
    FULL JOIN cerrados b ON b.trabajador_id = a.trabajador_id AND b.fecha = a.fecha
  )
  SELECT p.id,
         p.nombres,
         p.apellidos,
         COALESCE(SUM(d.piezas), 0)::bigint,
         COALESCE(SUM(d.importe), 0),
         COALESCE(SUM(d.horas), 0),
         COALESCE(SUM(d.importe) FILTER (WHERE d.cerrado), 0),
         (COUNT(*) FILTER (WHERE d.cerrado))::integer
  FROM public.perfiles p
  LEFT JOIN dia d ON d.trabajador_id = p.id
  WHERE p.rol = 'trabajador'
  GROUP BY p.id, p.nombres, p.apellidos
  ORDER BY 5 DESC, p.apellidos, p.nombres
$$;

-- -------------------------------------------------------
-- 2. REGISTROS (bultos) con filtros, página y totales del filtro completo
--    total_filas / total_piezas / total_importe se repiten en cada fila y
--    cubren TODO el filtro, no solo la página. Si la página pedida queda
--    fuera de rango no vuelve ninguna fila (la app pide la página 1).
--    p_limit se limita a 1..1000 (para exportar, la app pide de a 1000).
--    p_buscar busca en lote, operación y nombre del operario.
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_registros(
  p_desde    date,
  p_hasta    date,
  p_operario uuid    DEFAULT NULL,
  p_prenda   integer DEFAULT NULL,
  p_color    integer DEFAULT NULL,
  p_buscar   text    DEFAULT NULL,
  p_limit    integer DEFAULT 10,
  p_offset   integer DEFAULT 0
)
RETURNS TABLE (
  id              integer,
  created_at      timestamptz,
  fecha_trabajo   date,
  trabajador_id   uuid,
  operario        text,
  prenda_codigo   text,
  prenda_nombre   text,
  operacion       text,
  color           text,
  color_hex       text,
  talla           text,
  lote            text,
  cantidad        integer,
  precio_aplicado numeric,
  importe         numeric,
  total_filas     bigint,
  total_piezas    bigint,
  total_importe   numeric
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT rp.id,
         rp.created_at,
         rp.fecha_trabajo,
         rp.trabajador_id,
         btrim(p.nombres || ' ' || p.apellidos),
         pr.codigo,
         pr.nombre,
         o.nombre,
         c.nombre,
         c.codigo_hex,
         rp.talla::text,
         rp.lote::text,
         rp.cantidad,
         rp.precio_aplicado::numeric,
         (rp.cantidad * rp.precio_aplicado)::numeric,
         COUNT(*) OVER (),
         (SUM(rp.cantidad) OVER ())::bigint,
         (SUM(rp.cantidad * rp.precio_aplicado) OVER ())::numeric
  FROM public.registros_produccion rp
  JOIN public.perfiles    p  ON p.id  = rp.trabajador_id
  JOIN public.operaciones o  ON o.id  = rp.operacion_id
  JOIN public.prendas     pr ON pr.id = o.prenda_id
  JOIN public.colores     c  ON c.id  = rp.color_id
  CROSS JOIN LATERAL (
    -- Texto de búsqueda con los comodines (%, _, \) escapados: se busca literal.
    SELECT '%' || replace(replace(replace(btrim(COALESCE(p_buscar, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%' AS patron,
           btrim(COALESCE(p_buscar, '')) = '' AS sin_busqueda
  ) s
  WHERE rp.fecha_trabajo BETWEEN p_desde AND p_hasta
    AND (p_operario IS NULL OR rp.trabajador_id = p_operario)
    AND (p_prenda   IS NULL OR pr.id = p_prenda)
    AND (p_color    IS NULL OR rp.color_id = p_color)
    AND (s.sin_busqueda
         OR rp.lote ILIKE s.patron
         OR o.nombre ILIKE s.patron
         OR (p.nombres || ' ' || p.apellidos) ILIKE s.patron)
  ORDER BY rp.fecha_trabajo DESC, rp.created_at DESC, rp.id DESC
  LIMIT  LEAST(GREATEST(COALESCE(p_limit, 10), 1), 1000)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0)
$$;

-- Los permisos por defecto del esquema public (script 00) dan EXECUTE a anon:
-- se quitan y solo se permite a usuarios con sesión.
REVOKE ALL ON FUNCTION public.admin_resumen_operarios(date, date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_registros(date, date, uuid, integer, integer, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_resumen_operarios(date, date) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_registros(date, date, uuid, integer, integer, text, integer, integer) TO authenticated, service_role;

-- -------------------------------------------------------
-- 3. TURNOS: cierre casi instantáneo = anómalo
--    Misma función que el script 01 con una regla más: menos de 0.1 h (6 min).
--    Reglas que se mantienen: 0 h o menos, fin en el futuro (+30 min) y más de 12 h.
--    Una anomalía ya marcada no se puede quitar desde la API.
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION public.validar_integridad_turno()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  horas_calculadas DECIMAL(5,2);
  anomalo BOOLEAN := false;
BEGIN
    NEW.server_sync_time := NOW();
    IF NEW.estado = 'cerrado' AND NEW.hora_fin IS NOT NULL THEN
        horas_calculadas := ROUND((EXTRACT(EPOCH FROM (NEW.hora_fin - NEW.hora_inicio)) / 3600)::numeric, 2);
        IF horas_calculadas <= 0 THEN horas_calculadas := GREATEST(horas_calculadas, 0); anomalo := true; END IF;
        NEW.total_horas := horas_calculadas;
        IF horas_calculadas < 0.1 THEN anomalo := true; END IF;
        IF NEW.hora_fin > (NOW() + INTERVAL '30 minutes') THEN anomalo := true; END IF;
        IF horas_calculadas > 12 THEN anomalo := true; END IF;
        NEW.es_anomalo := anomalo OR (TG_OP = 'UPDATE' AND COALESCE(OLD.es_anomalo, false));
    END IF;
    RETURN NEW;
END;
$$;

-- Vuelve a evaluar los turnos cerrados que ya existían con menos de 6 minutos.
UPDATE public.turnos
SET estado = estado
WHERE estado = 'cerrado' AND total_horas < 0.1 AND es_anomalo IS NOT TRUE;

NOTIFY pgrst, 'reload schema';