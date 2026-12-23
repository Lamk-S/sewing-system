# Contribuir a LamkSew

Gracias por tu interés en contribuir. LamkSew atiende un problema concreto: registrar producción en talleres con conectividad intermitente. Las reglas siguientes protegen ese caso de uso.

## Entorno de desarrollo

1. **Requisitos:** Node.js 22 y `pnpm` 9 o superior. CI usa Node 22 y pnpm 9.
2. **Clonar e instalar:**

```bash
git clone https://github.com/Lamk-S/sewing-system.git
cd sewing-system
pnpm install
```

3. **Variables de entorno:**

```bash
cp .env.example .env
```

Necesitas credenciales de tu propio proyecto de Supabase. Para preparar la base, sigue el [Runbook](./docs/runbook.md#4-preparar-una-base-de-supabase-desarrollo-o-demo). Si necesitas acceso al entorno de desarrollo, abre un issue.

4. **Levantar el proyecto:**

```bash
pnpm dev
```

## Estructura del proyecto

Revisa la [documentación técnica](./docs/) antes de modificar el código.

* `src/features/`: módulos de producción y administración.
* `src/shared/lib/db.ts`: esquema local (Dexie).
* `src/shared/lib/registrosSync.ts` y `turnosSync.ts`: envío al servidor.
* `src/shared/auth/`: sesión y roles.
* [Diccionario de datos](./docs/database-dictionary.md) y [dominio textil](./docs/domain-textile.md).

## Regla offline-first

La captura del operario no depende de la red. Las consultas al servidor son complementarias y deben degradar a los datos locales cuando aplique.

1. Lo que el operario registra se guarda primero en IndexedDB.
2. Cada escritura nueva genera un `local_id` y se marca con `sync_status: 'pending'`.
3. No renombres los valores persistidos de `sync_status` (`pending`, `sending`, `synced`, `error`). Un campo nuevo sin índice no requiere subir la versión de Dexie; un índice nuevo sí.
4. No añadas accesos directos a Supabase o Dexie desde componentes visuales: usa hooks o servicios. Algunos componentes existentes todavía lo hacen; no hace falta migrarlos para corregir un error en ellos.
5. Lee [offline-first.md](./docs/offline-first.md) y [sync.md](./docs/sync.md) antes de cambiar el manejo de datos.

## Cambios en la base de datos

Los scripts SQL `00` a `05` están versionados en [supabase/sql](./supabase/sql) y se ejecutan manualmente en el editor SQL de Supabase (no forman parte de `supabase/migrations/`). Para un cambio de esquema:

1. Abre un issue que describa el cambio y el motivo.
2. En el Pull Request, incluye o actualiza el script correspondiente dentro de `supabase/sql/` indicando su orden de ejecución respecto de los scripts existentes (y actualiza [supabase/sql/README.md](./supabase/sql/README.md) si se añade o cambia un paso). Si el script referencia cuentas o datos de ejemplo, usa marcadores `<...>` por `id` (UUID), sin correos ni datos personales.
3. En el mismo Pull Request, actualiza `docs/database-dictionary.md` y regenera `src/types/supabase.ts`. Ese archivo no se edita a mano.

Como estos scripts no se aplican automáticamente con la CLI de Supabase, fusionar el Pull Request no modifica la base de datos por sí solo: el mantenedor debe ejecutar el script manualmente en el entorno correspondiente y mantener el esquema alineado con el repositorio.

## Ramas y commits

1. Crea tu rama desde `main`: `git checkout -b feature/nueva-vista` o `fix/error-login`.
2. Usa [Conventional Commits](https://www.conventionalcommits.org/):
   * `feat: add offline production history`
   * `fix: prevent duplicate catalog sync`
   * `test: cover production payment calculation`
   * `docs: update sync flow diagram`

## Pull Request

Antes de abrirlo, ejecuta:

```bash
pnpm lint
pnpm test:run
pnpm test:e2e
pnpm build
```

La primera vez, instala los navegadores de Playwright con `pnpm exec playwright install`.

La comprobación de tipos la realiza `pnpm build`; `pnpm typecheck` no revisa archivos con la configuración actual. `pnpm check` encadena `typecheck`, `lint`, `test:run` y `build`, sin Playwright. CI tampoco ejecuta Playwright, así que esas pruebas deben pasar en tu máquina.

La [plantilla de Pull Request](./.github/PULL_REQUEST_TEMPLATE.md) contiene la lista de verificación. Incluye:

1. Qué problema resuelve.
2. Capturas si afecta la interfaz.
3. Confirmación de que probaste el cambio en modo sin conexión, si toca el flujo del operario.

## Documentación

Cada Pull Request que cambie el comportamiento, el esquema, la sincronización o el cálculo de importes actualiza la documentación afectada en el mismo Pull Request y registra el cambio en la sección `Unreleased` de [CHANGELOG.md](./CHANGELOG.md).

## Errores y seguridad

* **Errores y funciones:** abre un issue con la plantilla correspondiente.
* **Seguridad:** no abras un issue público. Sigue [SECURITY.md](./SECURITY.md).