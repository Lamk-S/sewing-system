// Envío de un ticket guardado en el equipo hacia Supabase. Lo usan el registro (envío inmediato)
// y la sincronización periódica, así los dos aplican las mismas reglas.
import { supabase } from './supabase';
import { db, type RegistroLocal, type SyncStatus } from './db';

/** Tickets que se están enviando en este momento (en memoria: evita enviar dos veces el mismo a la vez). */
const enVuelo = new Set<string>();

/** Evento que avisa a las pantallas que cambió el estado de envío de algún ticket o turno. */
export const EVENTO_SYNC = 'lamksew:sync';
export function avisarCambioSync(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_SYNC));
}
/** ¿Este ticket se está enviando ahora mismo? (para mostrar "Enviando") */
export function estaEnVuelo(localId: string): boolean {
  return enVuelo.has(localId);
}

/**
 * Lee el resultado de una consulta de Supabase. `valida` es false si lo recibido no tiene la forma
 * `{ error }` (por ejemplo una respuesta incompleta): en ese caso no se debe dar nada por enviado.
 */
export function leerRespuesta(r: unknown): { valida: boolean; error: { code?: string; message?: string } | null; data: unknown } {
  if (typeof r !== 'object' || r === null || !('error' in r)) return { valida: false, error: null, data: null };
  const { error, data } = r as { error: { code?: string; message?: string } | null; data?: unknown };
  return { valida: true, error: error ?? null, data: data ?? null };
}

/** Errores que no se arreglan reintentando (datos inválidos, permisos, reglas del taller). */
const ERROR_DEFINITIVO = /^(22|23|42|LK)/;

async function marcar(localId: string, estado: SyncStatus): Promise<void> {
  await db.registros_produccion.update(localId, { sync_status: estado });
}

export async function enviarRegistro(reg: RegistroLocal): Promise<SyncStatus | 'omitido'> {
  if (!reg.trabajador_id) {
    console.warn('Registro sin trabajador_id, omitido', reg.local_id);
    return 'omitido';
  }
  if (enVuelo.has(reg.local_id)) return 'omitido';
  enVuelo.add(reg.local_id);
  avisarCambioSync();
  try {
    const respuesta: unknown = await supabase.from('registros_produccion').insert({
      local_id: reg.local_id,
      trabajador_id: reg.trabajador_id,
      operacion_id: reg.operacion_id,
      color_id: reg.color_id,
      cantidad: reg.cantidad,
      talla: reg.talla,
      lote: reg.lote,
      fecha_trabajo: reg.fecha_trabajo,
      created_at: reg.created_at,
    });
    const { valida, error } = leerRespuesta(respuesta);
    if (!valida) return 'pending';
    if (error === null || error.code === '23505') {
      await marcar(reg.local_id, 'synced');
      return 'synced';
    }
    if (error.code && ERROR_DEFINITIVO.test(error.code)) {
      await marcar(reg.local_id, 'error');
      return 'error';
    }
    return 'pending';
  } catch (err) {
    console.debug('envío de ticket fallido, se reintentará', err);
    return 'pending';
  } finally {
    enVuelo.delete(reg.local_id);
    avisarCambioSync();
  }
}