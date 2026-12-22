<!-- Plantilla de Pull Request de LamkSew. Ver CONTRIBUTING.md -->

## Qué problema resuelve

<!-- Una o dos frases. Enlaza el issue si existe. -->

## Qué cambia

<!-- Lista breve de archivos o módulos tocados. -->

## Verificación local

Marca solo lo que ejecutaste y terminó sin errores:

- [ ] `pnpm lint`
- [ ] `pnpm test:run`
- [ ] `pnpm test:e2e` (obligatorio si toca el flujo del operario o la sincronización)
- [ ] `pnpm build` (incluye la comprobación de tipos)

## Offline-first

- [ ] Probé la funcionalidad con la red apagada (DevTools → Network → Offline), o no aplica
- [ ] Las escrituras nuevas del operario generan `local_id` y se guardan con `sync_status: 'pending'`, o no aplica
- [ ] No cambié valores persistidos de `sync_status` ni índices de Dexie sin subir la versión
- [ ] No añado nuevos accesos directos a Supabase o Dexie desde componentes visuales

## Datos y dinero

- [ ] No toca importes ni tarifas, o describo aquí cómo verifiqué los cálculos
- [ ] Si cambia el esquema de Supabase: indiqué los scripts y su orden, actualicé `docs/database-dictionary.md` y regeneré `src/types/supabase.ts`
- [ ] No incluyo claves, tokens, correos ni datos personales

## Documentación

- [ ] Actualicé la documentación afectada y `CHANGELOG.md` (sección Unreleased), o no aplica

## Evidencia visual

<!-- Capturas si afecta la interfaz (móvil y escritorio). -->