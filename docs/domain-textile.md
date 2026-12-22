# Dominio textil: glosario y reglas de negocio

Recoge las reglas que existen hoy en el SQL, el código o los documentos vigentes.

## 1. Glosario

| Término | Significado en LamkSew | Dónde vive |
| --- | --- | --- |
| Destajo | Pago por operación completada, no por hora | `registros_produccion`, `operaciones.precio_fijo` |
| Prenda | Modelo que se confecciona; tiene `codigo` único (por ejemplo `POL-001`) y `activo` | `prendas` |
| Operación | Paso de costura de una prenda, con tarifa `precio_fijo` y `tiempo_estimado_minutos` | `operaciones` |
| Bulto | Un registro de producción: operario, operación, color, talla, lote y cantidad de piezas | `registros_produccion` |
| Ticket | Un bulto tal como se muestra al operario en su equipo, con su estado de envío | Dexie (`RegistroLocal`) |
| Pieza | Unidad contada en `cantidad` (entero mayor que 0) | `registros_produccion.cantidad` |
| Lote | Texto libre de hasta 100 caracteres que identifica la orden (por ejemplo `OP-100`); el servidor lo guarda en mayúsculas, sin espacios en los extremos y con vacío como nulo | `registros_produccion.lote` |
| Talla | `Única`, `XS`, `S`, `M`, `L`, `XL` o `XXL` | `CHECK` en `registros_produccion` |
| Color | Nombre único con código `#RRGGBB` opcional | `colores` |
| Tarifa / precio fijo | Pago por pieza de una operación, con dos decimales | `operaciones.precio_fijo` |
| Precio aplicado | Copia de la tarifa vigente que el servidor guarda al insertar el bulto | `registros_produccion.precio_aplicado` |
| Importe de un bulto | `cantidad × precio_aplicado` | Vistas y funciones SQL; el equipo lo calcula con su propio precio |
| Importe estimado | Importe calculado en el equipo del operario con la tarifa del catálogo local, que puede diferir de la tarifa que fije el servidor | Pantallas del operario (se muestra con «≈») |
| Importe confirmado | Importe calculado con el `precio_aplicado` fijado por PostgreSQL | Panel de administración y bultos que solo existen en el servidor |
| Por enviar | Tickets del equipo que no están «En el servidor»: incluye los «En este equipo», «Enviando» y «No se pudo enviar» | Filtro «Por enviar» de Historial |
| Turno / jornada | Periodo de trabajo de un operario con hora de inicio y fin | `turnos` |
| Turno abierto / cerrado | Estado del turno; solo puede existir un turno abierto por operario | `turnos.estado`, `uq_turno_abierto_por_trabajador` |
| Turno anómalo | Turno cerrado con duración `<= 0`, `< 0.1 h` (6 minutos) o `> 12 h`, o con fin más de 30 minutos en el futuro | `turnos.es_anomalo` |
| Día cerrado | Día con al menos un turno y todos sus turnos cerrados | `admin_resumen_operarios` |
| Hora de taller | Zona `America/Lima`; define «hoy» y la fecha de trabajo | `hoy_taller()`, `hoyLima` |
| Semana | De lunes a domingo | `v_resumen_semanal`; «desde el lunes» en Rendimiento |
| Liquidación | Hoy es el resumen de importes por rango, operario y filtros, con exportación a Excel y PDF. No existe un cierre semanal ni un estado «liquidado» | Panel de administración |

Las reglas de cierre semanal, descuentos, bonos, horas extra y pago mínimo no existen en el SQL ni en el código. Su definición está en [ROADMAP.md](../ROADMAP.md).

## 2. Cómo se calcula el pago

1. El operario guarda un bulto en su equipo con una tarifa **estimada** tomada del catálogo local.
2. **La tarifa se fija cuando el bulto se inserta en el servidor**: el disparador asigna el `precio_aplicado` vigente de la operación en ese momento. Un bulto capturado sin conexión antes de un cambio de tarifa y enviado después puede recibir la tarifa nueva.
3. El importe del servidor es `cantidad × precio_aplicado`; las sumas por día, semana y operario del administrador se hacen en PostgreSQL.
4. Un cambio de tarifa en el catálogo no modifica los bultos ya insertados en el servidor.
5. Un bulto guardado no se puede modificar ni borrar desde la API por parte del operario.

**Lo que ve el operario.** Todas las pantallas del operario calculan el importe en el equipo con el `precio_aplicado` local, que es la tarifa estimada y no se actualiza con la del servidor. Un ticket «En el servidor» sigue mostrando ese importe, sin «≈». La excepción son los bultos de otro equipo que Rendimiento trae del servidor, que sí llevan la tarifa confirmada. La diferencia entre lo estimado y lo confirmado se explica en [sync.md](./sync.md), D-01.

**Operaciones inactivas.** Una operación desactivada deja de ofrecerse al operario tras la siguiente descarga de catálogos. El servidor no rechaza bultos de operaciones inactivas.

## 3. Tarifa por hora

Hay tres cálculos con alcances distintos; no son la misma cifra.

| Dónde | Cálculo | Alcance |
| --- | --- | --- |
| Vista SQL `v_tarifa_horaria` | Importe del día ÷ horas de los turnos cerrados de ese día, sin redondeo | Por operario y fecha. Cuenta los turnos cerrados aunque ese día haya otro turno abierto. El cliente no consulta esta vista |
| Panel de administración | `importe_cerrado ÷ horas_cerradas`, calculado en la aplicación sin redondeo | Por operario y para el taller, sobre los días cerrados del rango. Un día cerrado sin producción suma horas y ningún importe |
| Rendimiento del operario | Importe ÷ horas, redondeado a 2 decimales | Últimos 7 días; solo días con horas, con importe y sin turno abierto. Se calcula en el equipo con datos locales y del servidor |

## 4. Reglas de jornada

| Regla | Detalle |
| --- | --- |
| Un solo turno abierto | El segundo turno abierto del mismo operario falla con `23505` |
| Horas del turno | El servidor las calcula al cerrar y las redondea a 2 decimales |
| Marca de anomalía | Ver el glosario. No es una marca inalterable (ver [security.md](./security.md)) |
| Duración en el equipo | El cliente calcula las horas en coma flotante hasta que el servidor confirma el turno |
| Aviso de turno largo | La pantalla Turno muestra una escala de 0 a 12 horas y avisa que, pasadas las 12 h, el turno queda marcado para revisión |

## 5. Reglas de visibilidad

* El operario ve solo sus turnos y bultos; el administrador ve los de todos.
* El administrador tiene solo lectura sobre bultos y turnos por la API.
* El ranking y la eficiencia por operario son del administrador.