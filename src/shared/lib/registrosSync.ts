import { supabase } from './supabase';
import { db, type RegistroLocal, type SyncStatus } from './db';

/** Tickets que se están enviando en este momento (en memoria: evita enviar dos veces el mismo a la vez). */
const enVuelo = new Set<string>();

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
    if (typeof respuesta !== 'object' || respuesta === null || !('error' in respuesta)) return 'pending';
    const error = (respuesta as { error: { code?: string } | null }).error;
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
  }
}