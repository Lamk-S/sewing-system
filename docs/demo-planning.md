# Plan de Implementación: Live Demo

## 1. Decisión / Componente
**Entorno Aislado de Demostración Efímera con Auto-Reset y Protección Anti-Abuso**

## 2. Problema que resuelve (Research)
Exponer la base de datos de producción o desarrollo en un repositorio público compromete la integridad de las liquidaciones reales y permite que scripts automatizados saturen la cuota gratuita de Supabase. Se requiere una demo reproducible que permita evaluar tanto el flujo offline-first del operario como la auditoría administrativa.

## 3. Flujo y Estados (Architect)

```mermaid
flowchart TD
    A[Cron Diario 00:00 America/Lima] --> B[TRUNCATE registros_produccion, turnos RESTART IDENTITY]
    B --> C[Restaura Seed Oficial: 12 colores, 7 prendas, 31 operaciones]
    C --> D[Crea turnos históricos cerrados + turnos de hoy ABIERTOS]
    D --> E[Demo Lista para Evaluación]

```

**Estados del Entorno Demo:**

* **default:** Catálogo completo cargado y dos operarios con turno abierto hoy para probar captura inmediata y vista "En turno ahora".
* **loading:** Ejecución del reset nocturno (<2s).
* **empty:** No aplicable tras seed; `CAS-001` y `CAM-001` se mantienen intencionalmente sin operaciones para demostrar alertas de catálogo.
* **offline:** Totalmente funcional desde DevTools (*Network -> Offline*) usando Dexie.js.
* **error:** Rechazo silencioso/controlado si se supera el límite de `150` registros diarios por usuario demo o si se intenta `DELETE` sobre catálogos base.
* **success:** Sincronización idempotente confirmada en red al volver a modo *Online*.

### Reglas Específicas de Seguridad en Demo

1. **Límite de Inserciones Diarias alineado a Zona Horaria de Taller (`public.hoy_taller()`):**

```sql
CREATE POLICY "Demo_Rate_Limit" ON public.registros_produccion
FOR INSERT TO authenticated
WITH CHECK (
  (SELECT count(*) FROM public.registros_produccion
   WHERE trabajador_id = auth.uid()
     AND fecha_trabajo = public.hoy_taller()) < 150
);

```

2. **Protección de Catálogos Maestros:** Bloqueo de `DELETE` sobre `prendas`, `operaciones` y `colores` en el proyecto demo para preservar las relaciones de prueba.

## 4. Especificación UI (UI + Design System)

* **Tokens semánticos:** Banner informativo de modo demo usando `bg-muted text-muted-foreground border-border` para no competir visualmente con los estados operativos reales (`pending` / `error`).
* **Componentes:** Reutiliza `Login.tsx`, `WorkerLayout.tsx` y `AdminLayout.tsx` sin bifurcaciones visuales.
* **Variante responsive:** Accesible tanto desde navegador de escritorio (con DevTools para simular offline) como desde móvil real.

## 5. Checklist Accesibilidad (A11y)

* **Contraste:** Credenciales de prueba y guía de simulación offline presentadas con contraste mínimo `4.5:1`.
* **Teclado:** Autocompletado o selección rápida de credenciales demo navegable 100% con teclado.

## 6. Trade-off documentado (Product)

* **Qué se sacrificó:** El registro abierto de nuevos usuarios (`Sign Up` público) y el borrado real de prendas en la demo.
* **Por qué:** Evita spam en `auth.users` y garantiza que cualquier evaluador encuentre siempre un catálogo consistente (incluyendo las 2 prendas sin operaciones que disparan las alertas del panel administrativo).