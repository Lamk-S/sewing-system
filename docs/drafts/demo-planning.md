# Borrador: demostración pública con reinicio automático

**Estado: borrador de diseño. No describe funcionalidad existente.** No hay `pg_cron`, política de límite diario ni bloqueo de borrado específico para una demo. Lo que sí existe es el seed manual `04_data` (catálogo de ejemplo, turnos y producción), que vacía las tablas de negocio: antes de ejecutarlo, ver [runbook.md](../runbook.md), §4.1.

Ruta anterior de este documento: `docs/demo-planning.md`.

## 1. Objetivo

Un entorno de demostración aislado y efímero, con reinicio programado y protección contra abuso.

## 2. Problema que resuelve

Exponer una base de datos de producción o desarrollo en un repositorio público compromete la integridad de las liquidaciones reales y permite que scripts automatizados agoten la cuota gratuita de Supabase. Se necesita una demo reproducible que permita evaluar el flujo sin conexión del operario y la revisión administrativa.

## 3. Diseño propuesto

```mermaid
flowchart TD
    A["Reinicio diario 00:00 America/Lima (propuesto)"] --> B[TRUNCATE registros_produccion, turnos]
    B --> C[Restaura el seed: 12 colores, 7 prendas, 31 operaciones]
    C --> D[Crea turnos históricos cerrados y turnos de hoy abiertos]
    D --> E[Demo lista para evaluación]
```

El seed descrito existe hoy como script manual (`04_data`); la automatización diaria es el objetivo.

**Estados del entorno:**

* **Con datos:** catálogo completo y dos operarios con turno abierto hoy, tras ejecutar `04_data`.
* **Sin operaciones:** las prendas `CAS-001` y `CAM-001` quedan sin operaciones a propósito, para mostrar el aviso de «prendas activas sin operaciones» de la pantalla Prendas del administrador.
* **Sin conexión:** funciona desde DevTools (Network → Offline) usando Dexie.
* **Rechazo:** se propone rechazar de forma controlada los registros que superen un límite diario por usuario demo y los borrados sobre los catálogos base.

## 4. Reglas de seguridad a evaluar

1. **Límite de inserciones diarias** por usuario demo, alineado con la fecha de taller (`public.hoy_taller()`). Dos puntos a resolver antes de implementarlo:
   * Una política `FOR INSERT` normal es *permissive* y se combina con las demás por OR, de modo que no limitaría nada sin ser `RESTRICTIVE`.
   * `fecha_trabajo` la envía el cliente y el servidor no la valida ([security.md](../security.md)), así que un límite basado en `hoy_taller()` podría eludirse enviando otras fechas.
2. **Protección de catálogos maestros:** bloquear `DELETE` sobre `prendas`, `operaciones` y `colores` en el proyecto de demostración.

## 5. Trade-off

* **Qué se sacrificaría:** el registro abierto de usuarios nuevos y el borrado real de prendas en la demo.
* **Por qué:** evita el spam en `auth.users` y garantiza que cualquier evaluador encuentre un catálogo consistente.

## 6. Seguimiento

Ver [ROADMAP.md](../../ROADMAP.md), sección «Más adelante».