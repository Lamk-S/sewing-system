# ADR-001: Dexie.js e IndexedDB para la persistencia offline

## Estado

Aceptada. Implementada.

## Contexto

El pago a destajo exige registrar la producción de forma continua. En las zonas de producción la conexión Wi-Fi se interrumpe, y un sistema que solo funciona en la nube impide guardar registros en esos momentos. Se necesitaba un almacenamiento local que permitiera guardar y consultar los registros del operario sin conexión.

## Decisión

Usar IndexedDB mediante **Dexie.js** como capa de persistencia local para el rol de trabajador. Los bultos y turnos se guardan primero en el equipo, y el operario los consulta desde ahí en el historial local. Supabase (PostgreSQL) es el repositorio oficial: allí se fija la tarifa y de allí salen los importes de liquidación del panel de administración.

## Alternativas consideradas

1. **`localStorage` (por ejemplo, con Redux Persist o Zustand):** descartada. Es síncrono, tiene un límite de unos 5 MB y obliga a recorrer en memoria todo el conjunto de registros para consultar por fecha.
2. **Background Sync del Service Worker como único mecanismo:** descartada como única fuente. No permite consultar con comodidad los registros locales para mostrar el historial antes de recuperar la conexión.

## Consecuencias

* **Positivo:** el operario guarda bultos y turnos sin conexión y los consulta por índices (por ejemplo, por `fecha_trabajo` o por `sync_status`), con transacciones sobre IndexedDB.
* **Negativo:** hay que mantener un esquema local y una lógica de envío y de reintento, y gestionar los estados de sincronización (`pending`, `synced`, `error`; `sending` está declarado pero no se persiste).
* **Negativo:** los datos locales no están cifrados. Ver [Seguridad](../security.md).

## Estado de implementación

* El esquema local es `SewingDB`, versión 1, con índices simples. No hay índices compuestos.
* El envío corre dentro de la aplicación (un hook de React), no en un Service Worker: solo envía con la aplicación abierta, la sesión iniciada y conexión. El detalle está en [Sincronización](../sync.md).
* No se han medido tiempos de escritura ni un volumen máximo de registros locales.