# Arquitectura offline-first

## 1. Decisión

**La captura del operario no depende de la red: turnos y bultos se guardan primero en IndexedDB (`SewingDB`, Dexie.js) y se envían después.**

## 2. Problema que resuelve

Un operario de costura tiene las manos ocupadas con paquetes de piezas (bultos) y no puede esperar a la red ni perder un bulto si el router del taller se reinicia. El registro está diseñado para hacerse con pocos toques y sin consultar al servidor. Ese objetivo de diseño no se ha medido: no hay una medición del tiempo de registro.

## 3. Flujo y estados

```mermaid
flowchart TD
    A[Inicio de sesión con conexión] --> B[Descarga de catálogos a Dexie]
    B --> C{¿Turno abierto?}
    C -- No --> D[Iniciar turno: se guarda en Dexie como pending]
    C -- Sí --> E[Registrar bulto]
    D --> E
    E --> F[Se guarda en Dexie con local_id, tarifa estimada y sync_status pending]
    F --> G[El historial local se actualiza]
    F --> H{¿Hay conexión?}
    H -- Sí --> I[Envío inmediato]
    H -- No --> J[Queda pending]
    J --> K[Ciclo de envío: montaje, 30 s o evento online]
    K --> I
    I --> L{Respuesta de Supabase}
    L -- aceptado --> M[synced: En el servidor]
    L -- rechazo por reglas --> N[error: No se pudo enviar]
    L -- red u otro fallo --> J
    N --> O[Reintentar manual: vuelve a pending]
    O --> I
```

1. **Descarga de catálogos.** Con sesión y conexión, la aplicación reemplaza las prendas, operaciones y colores activos en Dexie: al iniciar, cada 30 segundos y al volver la red. Sin conexión se usa la última descarga válida. En el primer uso se necesita conexión para tener catálogos.
2. **Escritura local.** Iniciar un turno o guardar un bulto escribe en Dexie con `local_id` y `sync_status = 'pending'`. La fecha y la hora salen del reloj del dispositivo, en la zona `America/Lima`. El bulto guarda la tarifa estimada del catálogo local.
3. **Envío.** Si hay conexión, se intenta de inmediato al guardar un bulto, al iniciar un turno y al terminarlo. Además, el ciclo de envío repite el intento mientras la aplicación esté abierta con una sesión iniciada. Detalle en [sync.md](./sync.md).
4. **Resultado.** El servidor acepta el ticket (`synced`, «En el servidor»), lo rechaza por una regla (`error`, «No se pudo enviar») o no responde (sigue `pending`). Un ticket en `error` solo vuelve a la cola con «Reintentar».

**Lectura local.** Los hooks no usan `useLiveQuery`: releen Dexie. `useRegistrosLocales` y `useRendimiento` se actualizan con el evento interno `lamksew:sync` que emiten los módulos de envío; `useTurno` carga el turno al montar y después de las acciones del propio usuario. `dexie-react-hooks` figura en `package.json`, pero ningún archivo de `src/` lo importa.

### Capacidades según la conexión

| Capacidad | Sin conexión | Con conexión |
| --- | --- | --- |
| Iniciar sesión o cambiar de usuario | No disponible: la pantalla de acceso lo bloquea | Autenticación con Supabase Auth |
| Recargar con la sesión ya iniciada | Funciona con la sesión conservada por el navegador y la copia local del perfil; sin esa copia, la aplicación muestra «No pudimos cargar tu perfil» | Consulta el perfil al servidor y actualiza la copia |
| Cerrar sesión | Cierra la sesión local; no borra IndexedDB | Igual |
| Iniciar y terminar turno | Total, con la hora del dispositivo | Igual, y el servidor recalcula `total_horas` y `es_anomalo` al cerrar |
| Registrar bultos | Total, contra el catálogo local | Igual, y el servidor fija la tarifa al insertar |
| Catálogos | Lectura de la última descarga válida | Reemplazo automático |
| Historial | Lee solo Dexie | Igual |
| Rendimiento (7 días) | Usa solo los datos del equipo | Combina Dexie con datos del servidor |
| Panel de administración y exportación | No disponible | Consultas con TanStack Query y funciones SQL |

El comportamiento cuando el token de acceso venció mientras no había red lo define `supabase-js` y no se describe aquí.

### Historial local, Rendimiento y panel de administración

* **Historial** (pantalla «Historial», rotulada «Solo en este equipo»): lee únicamente Dexie. No incluye bultos registrados desde otro equipo.
* **Rendimiento:** une los datos de Dexie y del servidor de los últimos 7 días por `local_id`; si un bulto existe en ambos lados, prevalece el dato del equipo, que conserva la tarifa estimada. Los bultos registrados desde otro equipo solo aparecen aquí si hay conexión.
* **Panel de administración:** lee solo del servidor, con importes confirmados.

Las definiciones de importe estimado y confirmado están en [domain-textile.md](./domain-textile.md).

### Estados de la pantalla de registro

* **Cargando:** se lee el turno desde Dexie y, si no hay uno abierto, se consulta el servidor.
* **Sin turno:** el formulario aparece deshabilitado, con el aviso «Primero inicia tu turno» y la acción «Iniciar turno».
* **Con turno:** el formulario está activo y la cabecera muestra «Con conexión» o «Sin conexión»; la captura no se bloquea.
* **Catálogo vacío:** ocurre en el primer uso sin conexión.
* **Ticket guardado:** aparece de inmediato en la lista «Por enviar» con el estado «En este equipo».
* **Ticket rechazado:** aparece como «No se pudo enviar» con la opción «Reintentar».

## 4. Interfaz

* **Componentes del operario:** `TurnoManager`, `TurnoCard`, `RegistroBultoForm`, `TallaSelector`, `SelectorColor`, `HistorialTicket` y `SyncBadge`.
* **Adaptación a pantalla:** móvil con navegación inferior, tableta con riel lateral y escritorio con barra lateral.

## 5. Accesibilidad

* **Áreas táctiles:** el selector de tallas y las acciones principales usan una altura de 48 px (`h-12`).
* **Teclado:** `SelectorColor` es un `radiogroup` con navegación por flechas.
* **Estados de envío:** cada ticket muestra icono y texto, no solo color.
* **Medición:** no hay mediciones de contraste ni de foco registradas.

## 6. Trade-off

* **Qué se sacrificó:** que el operario edite o elimine bultos ya guardados.
* **Por qué:** editar o borrar bultos históricos abre la puerta al fraude y al borrado accidental. En PostgreSQL no existe política `DELETE` para trabajadores y el disparador rechaza con `LK004` los cambios de datos de un bulto.
* **Consecuencia:** si el operario se equivoca al digitar un bulto, debe avisar al administrador. No hay un procedimiento definido para corregirlo (ver [ROADMAP.md](../ROADMAP.md)).
* **Equipos compartidos y datos del sitio:** cerrar sesión no borra los datos locales, y borrar los datos del sitio o desinstalar la PWA con tickets `pending` o `error` los pierde. Ver [security.md](./security.md) y [runbook.md](./runbook.md).