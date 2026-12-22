# Arquitectura de seguridad

Complementa la [Política de Seguridad](../SECURITY.md) con los mecanismos técnicos que protegen la aplicación.

## 1. El frontend no es confiable

El cliente no se considera confiable. Ocultar botones o rutas en React (por ejemplo `RequireAdmin` o las guardas de `RoutesApp`) es una medida de experiencia de usuario, no de seguridad: quien controle su navegador puede alterar el código y mostrar el panel de administración. La autorización real se aplica en PostgreSQL.

## 2. Autorización (PostgreSQL RLS)

*Row Level Security* está habilitada en las seis tablas de `public`.

* **Trabajadores:** leen, insertan y actualizan solo sus registros y turnos (`trabajador_id = auth.uid()`). No existen políticas `DELETE` sobre `registros_produccion` ni `turnos`. El `UPDATE` existe para el reenvío por `local_id`; el disparador limita lo que puede cambiar.
* **Administradores:** `get_user_rol()` devuelve `'admin'`. Sus políticas cubren catálogos y perfiles. Sobre `registros_produccion` y `turnos` tienen solo lectura.
* **Funciones:** `admin_resumen_operarios` y `admin_registros` son `SECURITY INVOKER`, respetan RLS y se revocan a `PUBLIC` y `anon`. `get_user_rol`, `handle_new_user` y los disparadores de validación son `SECURITY DEFINER` con `search_path` fijo.
* **Vistas:** las vistas estadísticas usan `security_invoker = true`, de modo que RLS también se aplica al leerlas.

### Alcance de las validaciones del servidor

| Control | Qué hace | Qué no hace |
| --- | --- | --- |
| `tr_validar_precio_produccion` | Fija el precio al insertar, normaliza el lote, rechaza cantidad `<= 0` (`LK001`), operación inexistente (`LK002`) y cambios de datos de un bulto (`LK004`) | No valida `fecha_trabajo` ni `created_at`, que envía el cliente; no valida que la operación esté activa |
| `tr_validar_turno` | Calcula las horas y marca anomalías al cerrar un turno | No valida `hora_inicio`; no protege la marca `es_anomalo` frente a su propio operario |

### Limitaciones conocidas

* **Fechas enviadas por el cliente.** El servidor no acota `fecha_trabajo` ni `created_at`, así que un cliente modificado podría registrar fechas distintas de las reales. Mitigación actual: la revisión del administrador. Seguimiento: [ROADMAP.md](../ROADMAP.md).
* **Marca de turno anómalo.** La marca `es_anomalo` no es una evidencia inalterable: el operario puede modificar sus propios turnos y el disparador no garantiza que la marca se conserve. La revisión del administrador no debe tratarla como definitiva. El detalle se gestiona en seguimiento privado.
* **Privilegios amplios.** El script 00 concede a `anon`, `authenticated` y `service_role` todos los privilegios sobre las tablas, funciones y secuencias de `public`, y los fija como privilegios por defecto. Las políticas actuales están definidas para `authenticated`, de modo que un usuario anónimo no obtiene filas, pero la protección descansa en RLS y no sigue el principio de mínimo privilegio. Seguimiento: [ROADMAP.md](../ROADMAP.md).

## 3. Gestión de secretos

`.env.example` solo expone las credenciales públicas de Supabase:

* `VITE_SUPABASE_URL`
* `VITE_SUPABASE_ANON_KEY`

La clave `anon` es pública por diseño y se incluye en el paquete de JavaScript. Es segura de distribuir solo mientras las políticas RLS y los privilegios sean correctos: por sí sola no protege nada. El proyecto no usa la clave `service_role` y no debe usarla en el cliente; no aparece en `src/`. `.gitignore` excluye `.env` y `.env.*` (salvo `.env.example`).

## 4. Riesgos asumidos de IndexedDB (PWA)

Los datos offline se guardan en IndexedDB sin cifrado.

* **Riesgo:** quien tenga acceso físico a un dispositivo desbloqueado puede leer los catálogos y la producción local.
* **Mitigación actual:** bloqueo del dispositivo y políticas físicas del taller.
* **Cierre de sesión:** `signOut` limpia el estado de sesión, la copia local del perfil y la caché de consultas, y **no** purga IndexedDB: los tickets pendientes se conservan. Borrar los datos del sitio también elimina los tickets sin enviar.

## 5. Equipos compartidos y cierre de sesión

**Situación.** En un mismo dispositivo pueden quedar tickets `pending` o `error` de un trabajador cuando inicia sesión otra persona (otro operario o un administrador).

**Comportamiento actual.**

* La cola de `useSyncCatalogs` toma todos los registros y turnos `pending` sin filtrar por el usuario de la sesión.
* Un registro de otro trabajador es rechazado por RLS (`42501`) y el cliente lo marca `error`, por un problema que no es del registro.
* Un turno de otro trabajador no llega a `error`: `enviarTurno` lo deja `pending` ante cualquier fallo distinto de `23505`, y se reintenta en cada ciclo.
* Cerrar sesión detiene el envío; los tickets esperan al siguiente inicio de sesión.

Seguimiento: [sync.md](./sync.md), limitaciones D-06, D-11 y D-13. Procedimiento operativo: [runbook.md](./runbook.md), §7.