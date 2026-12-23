-- ==========================================
-- LAMKSEW - 01 SQL MAESTRO (esquema, funciones, disparadores y políticas RLS)
-- Ejecutar DESPUÉS de 00_borrado_total.sql y ANTES de 02_trigger_profile.sql.
-- Orden de ejecución: 00, 01, 02, 03, 04, 05 (ver supabase/sql/README.md).
-- ==========================================

-- 0. UTILIDAD
-- "Hoy" del taller. CURRENT_DATE usa la hora del servidor (UTC): a las 19:00 en Lima
-- ya sería "mañana". Si el taller no está en Lima, cambiar solo esta zona horaria.
CREATE OR REPLACE FUNCTION public.hoy_taller()
RETURNS date LANGUAGE sql STABLE AS $$
  SELECT (now() AT TIME ZONE 'America/Lima')::date
$$;

-- 1. TIPOS Y ENUMS
DO $$ BEGIN
    CREATE TYPE rol_usuario AS ENUM ('admin', 'trabajador');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. TABLAS
CREATE TABLE IF NOT EXISTS perfiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  nombres TEXT NOT NULL,
  apellidos TEXT NOT NULL,
  email TEXT,
  telefono TEXT,
  rol rol_usuario DEFAULT 'trabajador',
  creado_en TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS prendas (
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL,
  codigo TEXT UNIQUE NOT NULL,
  activo BOOLEAN DEFAULT true,
  creado_en TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS operaciones (
  id SERIAL PRIMARY KEY,
  -- RESTRICT: borrar una prenda nunca debe arrastrar operaciones ni pagos.
  prenda_id INT NOT NULL REFERENCES prendas(id) ON DELETE RESTRICT,
  nombre TEXT NOT NULL,
  -- > 0: el formulario ya lo exige y el registro de producción rechaza tarifas <= 0.
  precio_fijo DECIMAL(10,2) NOT NULL CHECK (precio_fijo > 0),
  -- NUMERIC(5,1): los datos de ejemplo (0.5, 1.5 ...), el formulario (Number())
  -- y la pantalla ("1.5 min") trabajan con decimales.
  tiempo_estimado_minutos NUMERIC(5,1) NOT NULL DEFAULT 0 CHECK (tiempo_estimado_minutos >= 0),
  activo BOOLEAN DEFAULT true,
  creado_en TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS colores (
  id SERIAL PRIMARY KEY,
  nombre TEXT UNIQUE NOT NULL,
  -- Formato #RRGGBB (la pantalla de colores avisa "seis dígitos, con #").
  codigo_hex TEXT CHECK (codigo_hex IS NULL OR codigo_hex ~ '^#[0-9A-Fa-f]{6}$'),
  activo BOOLEAN DEFAULT true,
  creado_en TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS registros_produccion (
  id SERIAL PRIMARY KEY,
  local_id UUID UNIQUE NOT NULL,
  -- RESTRICT + NOT NULL en las tres referencias: el historial de pago no se borra en cascada.
  trabajador_id UUID NOT NULL REFERENCES perfiles(id) ON DELETE RESTRICT,
  operacion_id INT NOT NULL REFERENCES operaciones(id) ON DELETE RESTRICT,
  color_id INT NOT NULL REFERENCES colores(id) ON DELETE RESTRICT,
  cantidad INT NOT NULL CHECK (cantidad > 0),
  -- Las 7 tallas que ofrece el formulario.
  talla VARCHAR(20) NOT NULL DEFAULT 'Única'
    CHECK (talla IN ('Única','XS','S','M','L','XL','XXL')),
  lote VARCHAR(100),
  precio_aplicado DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  fecha_trabajo DATE NOT NULL DEFAULT public.hoy_taller(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS turnos (
  id SERIAL PRIMARY KEY,
  local_id UUID UNIQUE NOT NULL,
  trabajador_id UUID NOT NULL REFERENCES perfiles(id) ON DELETE RESTRICT,
  fecha DATE NOT NULL DEFAULT public.hoy_taller(),
  hora_inicio TIMESTAMPTZ NOT NULL,
  hora_fin TIMESTAMPTZ,
  total_horas DECIMAL(5,2),
  estado TEXT NOT NULL CHECK (estado IN ('abierto','cerrado')) DEFAULT 'abierto',
  es_anomalo BOOLEAN DEFAULT false,
  server_sync_time TIMESTAMPTZ DEFAULT NOW(),
  -- Un turno cerrado siempre tiene hora de fin.
  CONSTRAINT turno_cerrado_con_fin CHECK (estado = 'abierto' OR hora_fin IS NOT NULL)
);

-- Regla de negocio "un solo turno abierto por operario", aplicada también en el servidor.
-- Si dos equipos intentan abrir turno a la vez, el segundo envío falla con 23505.
CREATE UNIQUE INDEX IF NOT EXISTS uq_turno_abierto_por_trabajador
  ON turnos (trabajador_id) WHERE estado = 'abierto';

-- Índices para las consultas por período del administrador.
CREATE INDEX IF NOT EXISTS ix_registros_fecha ON registros_produccion (fecha_trabajo);
CREATE INDEX IF NOT EXISTS ix_registros_trabajador_fecha ON registros_produccion (trabajador_id, fecha_trabajo);
CREATE INDEX IF NOT EXISTS ix_registros_operacion ON registros_produccion (operacion_id);
CREATE INDEX IF NOT EXISTS ix_turnos_fecha ON turnos (fecha);
CREATE INDEX IF NOT EXISTS ix_turnos_trabajador_fecha ON turnos (trabajador_id, fecha);
CREATE INDEX IF NOT EXISTS ix_operaciones_prenda ON operaciones (prenda_id);

-- 3. FUNCIONES
CREATE OR REPLACE FUNCTION get_user_rol()
RETURNS rol_usuario LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT rol FROM public.perfiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Turnos: horas, anomalías.
-- Umbral de anomalía: más de 12 h, igual que las alertas del administrador.
-- 0 h o menos también es anómalo, y una anomalía no se puede quitar desde la API.
-- (El script 05 vuelve a definir esta función y añade la regla de menos de 6 minutos.)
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
        IF NEW.hora_fin > (NOW() + INTERVAL '30 minutes') THEN anomalo := true; END IF;
        IF horas_calculadas > 12 THEN anomalo := true; END IF;
        NEW.es_anomalo := anomalo OR (TG_OP = 'UPDATE' AND COALESCE(OLD.es_anomalo, false));
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_validar_turno ON public.turnos;
CREATE TRIGGER tr_validar_turno BEFORE INSERT OR UPDATE ON public.turnos FOR EACH ROW EXECUTE FUNCTION public.validar_integridad_turno();

-- Integridad financiera
-- La tarifa queda congelada: se toma de la operación solo al INSERTAR. En un UPDATE desde la API
--   se conserva el precio guardado.
-- Un bulto guardado no se modifica desde la API (regla de negocio); un reenvío idéntico sí es válido.
--   Desde el editor SQL (sin sesión de usuario) se puede corregir a mano.
-- Mensajes en español y códigos LK00x para que la app pueda explicar el motivo del rechazo.
--   LK001 cantidad inválida | LK002 operación inexistente | LK003 tarifa inválida | LK004 bulto no modificable
CREATE OR REPLACE FUNCTION public.validar_precio_produccion()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_precio DECIMAL(10,2);
  v_lote   TEXT;
BEGIN
    v_lote := NULLIF(UPPER(BTRIM(NEW.lote)), '');

    IF TG_OP = 'UPDATE' THEN
        IF auth.uid() IS NOT NULL AND (
              NEW.trabajador_id IS DISTINCT FROM OLD.trabajador_id
           OR NEW.operacion_id  IS DISTINCT FROM OLD.operacion_id
           OR NEW.color_id      IS DISTINCT FROM OLD.color_id
           OR NEW.cantidad      IS DISTINCT FROM OLD.cantidad
           OR NEW.talla         IS DISTINCT FROM OLD.talla
           OR NEW.fecha_trabajo IS DISTINCT FROM OLD.fecha_trabajo
           OR v_lote            IS DISTINCT FROM OLD.lote
        ) THEN
            RAISE EXCEPTION 'Un bulto guardado no se puede modificar' USING ERRCODE = 'LK004';
        END IF;
        IF auth.uid() IS NOT NULL THEN
            NEW.precio_aplicado := OLD.precio_aplicado;
            NEW.local_id := OLD.local_id;
            NEW.created_at := OLD.created_at;
            NEW.lote := OLD.lote;
            RETURN NEW;
        END IF;
        -- Corrección manual desde el editor SQL: se respeta lo escrito (incluido el precio).
        NEW.lote := v_lote;
        RETURN NEW;
    END IF;

    IF NEW.cantidad IS NULL OR NEW.cantidad <= 0 THEN
        RAISE EXCEPTION 'La cantidad debe ser un entero mayor que 0' USING ERRCODE = 'LK001';
    END IF;
    IF NEW.operacion_id IS NULL THEN
        RAISE EXCEPTION 'La operación es obligatoria' USING ERRCODE = 'LK002';
    END IF;
    SELECT precio_fijo INTO v_precio FROM public.operaciones WHERE id = NEW.operacion_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'La operación % no existe', NEW.operacion_id USING ERRCODE = 'LK002';
    END IF;
    IF v_precio <= 0 THEN
        RAISE EXCEPTION 'La operación no tiene una tarifa válida' USING ERRCODE = 'LK003';
    END IF;
    NEW.precio_aplicado := v_precio;
    NEW.lote := v_lote;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_validar_precio_produccion ON public.registros_produccion;
CREATE TRIGGER tr_validar_precio_produccion BEFORE INSERT OR UPDATE ON public.registros_produccion FOR EACH ROW EXECUTE FUNCTION public.validar_precio_produccion();

-- 4. RLS
ALTER TABLE perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE prendas ENABLE ROW LEVEL SECURITY;
ALTER TABLE operaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE colores ENABLE ROW LEVEL SECURITY;
ALTER TABLE registros_produccion ENABLE ROW LEVEL SECURITY;
ALTER TABLE turnos ENABLE ROW LEVEL SECURITY;

-- Perfiles: cada persona lee solo el suyo; el administrador lee todos.
--   La app del trabajador no muestra a otros operarios (el ranking y la eficiencia son del administrador).
DROP POLICY IF EXISTS "Lectura global de perfiles" ON perfiles;
DROP POLICY IF EXISTS "Lectura de perfiles" ON perfiles;
DROP POLICY IF EXISTS "Usuario edita su perfil" ON perfiles;
DROP POLICY IF EXISTS "Admin gestiona perfiles" ON perfiles;
CREATE POLICY "Lectura de perfiles" ON perfiles FOR SELECT TO authenticated USING (id = auth.uid() OR get_user_rol() = 'admin');
CREATE POLICY "Usuario edita su perfil" ON perfiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid() AND rol = (SELECT p.rol FROM public.perfiles p WHERE p.id = auth.uid()));
CREATE POLICY "Admin gestiona perfiles" ON perfiles FOR ALL TO authenticated USING (get_user_rol() = 'admin');

DROP POLICY IF EXISTS "Lectura global prendas" ON prendas;
DROP POLICY IF EXISTS "Admin gestiona prendas" ON prendas;
CREATE POLICY "Lectura global prendas" ON prendas FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin gestiona prendas" ON prendas FOR ALL TO authenticated USING (get_user_rol() = 'admin');

DROP POLICY IF EXISTS "Lectura global operaciones" ON operaciones;
DROP POLICY IF EXISTS "Admin gestiona operaciones" ON operaciones;
CREATE POLICY "Lectura global operaciones" ON operaciones FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin gestiona operaciones" ON operaciones FOR ALL TO authenticated USING (get_user_rol() = 'admin');

DROP POLICY IF EXISTS "Lectura global colores" ON colores;
DROP POLICY IF EXISTS "Admin gestiona colores" ON colores;
CREATE POLICY "Lectura global colores" ON colores FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin gestiona colores" ON colores FOR ALL TO authenticated USING (get_user_rol() = 'admin');

DROP POLICY IF EXISTS "Trabajador lee sus registros" ON registros_produccion;
DROP POLICY IF EXISTS "Trabajador inserta sus registros" ON registros_produccion;
DROP POLICY IF EXISTS "Trabajador actualiza sus registros (Upsert)" ON registros_produccion;
CREATE POLICY "Trabajador lee sus registros" ON registros_produccion FOR SELECT TO authenticated USING (trabajador_id = auth.uid() OR get_user_rol() = 'admin');
CREATE POLICY "Trabajador inserta sus registros" ON registros_produccion FOR INSERT TO authenticated WITH CHECK (trabajador_id = auth.uid());
-- Esta política UPDATE permitiría reenviar un bulto con upsert por local_id; el cliente actual usa insert
-- (ver docs/sync.md, D-02). El disparador impide cambiar los datos del bulto.
CREATE POLICY "Trabajador actualiza sus registros (Upsert)" ON registros_produccion FOR UPDATE TO authenticated USING (trabajador_id = auth.uid()) WITH CHECK (trabajador_id = auth.uid());

-- Turnos: el operario crea y actualiza los suyos, pero no puede borrarlos.
DROP POLICY IF EXISTS "Trabajador lee sus turnos" ON turnos;
DROP POLICY IF EXISTS "Trabajador gestiona sus turnos" ON turnos;
DROP POLICY IF EXISTS "Trabajador inserta sus turnos" ON turnos;
DROP POLICY IF EXISTS "Trabajador actualiza sus turnos" ON turnos;
CREATE POLICY "Trabajador lee sus turnos" ON turnos FOR SELECT TO authenticated USING (trabajador_id = auth.uid() OR get_user_rol() = 'admin');
CREATE POLICY "Trabajador inserta sus turnos" ON turnos FOR INSERT TO authenticated WITH CHECK (trabajador_id = auth.uid());
CREATE POLICY "Trabajador actualiza sus turnos" ON turnos FOR UPDATE TO authenticated USING (trabajador_id = auth.uid()) WITH CHECK (trabajador_id = auth.uid());

-- 5. VISTAS (la app actual calcula ranking y eficiencia en el cliente y no las consulta)
CREATE OR REPLACE VIEW v_resumen_diario WITH (security_invoker = true) AS SELECT rp.trabajador_id, rp.fecha_trabajo, SUM(rp.cantidad) as total_piezas, SUM(rp.cantidad * rp.precio_aplicado) as total_ganado FROM registros_produccion rp GROUP BY rp.trabajador_id, rp.fecha_trabajo ORDER BY rp.fecha_trabajo DESC;
CREATE OR REPLACE VIEW v_resumen_semanal WITH (security_invoker = true) AS SELECT rp.trabajador_id, TO_CHAR(DATE_TRUNC('week', rp.fecha_trabajo), 'YYYY-MM-DD') as semana, SUM(rp.cantidad) as total_piezas, SUM(rp.cantidad * rp.precio_aplicado) as total_ganado FROM registros_produccion rp GROUP BY rp.trabajador_id, DATE_TRUNC('week', rp.fecha_trabajo) ORDER BY DATE_TRUNC('week', rp.fecha_trabajo) DESC;
CREATE OR REPLACE VIEW v_tarifa_horaria WITH (security_invoker = true) AS SELECT t.trabajador_id, t.fecha, SUM(t.total_horas) as total_horas, COALESCE((SELECT SUM(rp.cantidad * rp.precio_aplicado) FROM registros_produccion rp WHERE rp.fecha_trabajo = t.fecha AND rp.trabajador_id = t.trabajador_id),0) / NULLIF(SUM(t.total_horas),0) as tarifa_horaria_real FROM turnos t WHERE t.estado = 'cerrado' GROUP BY t.trabajador_id, t.fecha ORDER BY t.fecha DESC;
DROP VIEW IF EXISTS v_ranking_trabajadores; CREATE VIEW v_ranking_trabajadores WITH (security_invoker = true) AS SELECT p.id, p.nombres, p.apellidos, rp.fecha_trabajo AS fecha, SUM(rp.cantidad) AS total_piezas, SUM(rp.cantidad * rp.precio_aplicado) AS total_ganado FROM public.perfiles p JOIN public.registros_produccion rp ON p.id = rp.trabajador_id WHERE p.rol = 'trabajador' GROUP BY p.id, p.nombres, p.apellidos, rp.fecha_trabajo;
DROP VIEW IF EXISTS v_eficiencia_trabajadores; CREATE VIEW v_eficiencia_trabajadores WITH (security_invoker = true) AS SELECT p.id, p.nombres, p.apellidos, t.fecha, SUM(t.total_horas) AS total_horas, COALESCE((SELECT SUM(rp.cantidad * rp.precio_aplicado) FROM public.registros_produccion rp WHERE rp.trabajador_id = p.id AND rp.fecha_trabajo = t.fecha),0) AS total_ganado, COALESCE(COALESCE((SELECT SUM(rp.cantidad * rp.precio_aplicado) FROM public.registros_produccion rp WHERE rp.trabajador_id = p.id AND rp.fecha_trabajo = t.fecha),0) / NULLIF(SUM(t.total_horas),0),0) AS eficiencia FROM public.perfiles p JOIN public.turnos t ON p.id = t.trabajador_id AND t.estado = 'cerrado' WHERE p.rol = 'trabajador' GROUP BY p.id, p.nombres, p.apellidos, t.fecha;

NOTIFY pgrst, 'reload schema';