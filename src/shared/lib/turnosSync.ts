// Envío de un turno guardado en el equipo. Primero se asegura de que el servidor tenga la apertura
// y después, si el turno ya terminó, registra el cierre. Se puede repetir sin duplicar nada.
import { supabase } from './supabase';
import { db, type SyncStatus, type TurnoLocal } from './db';
import { avisarCambioSync, leerRespuesta } from './registrosSync';

const enVuelo = new Set<string>();

export async function enviarTurno(turno: TurnoLocal): Promise<SyncStatus | 'omitido'> {
  if (!turno.trabajador_id || enVuelo.has(turno.local_id)) return 'omitido';
  enVuelo.add(turno.local_id);
  try {
    const existente = leerRespuesta(await supabase.from('turnos').select('id').eq('local_id', turno.local_id).maybeSingle());
    if (!existente.valida || existente.error) return 'pending';

    if (!existente.data) {
      const alta = leerRespuesta(await supabase.from('turnos').insert({
        local_id: turno.local_id,
        trabajador_id: turno.trabajador_id,
        fecha: turno.fecha,
        hora_inicio: turno.hora_inicio,
        estado: 'abierto',
      }));
      if (!alta.valida || (alta.error && alta.error.code !== '23505')) return 'pending';
    }

    if (turno.estado === 'cerrado' && turno.hora_fin) {
      const cierre = leerRespuesta(await supabase.from('turnos').update({ hora_fin: turno.hora_fin, estado: 'cerrado' }).eq('local_id', turno.local_id));
      if (!cierre.valida || cierre.error) return 'pending';
    }

    // Si mientras se enviaba el turno se cerró, queda pendiente para enviar el cierre.
    const actual = await db.turnos.get(turno.local_id);
    if (actual && actual.estado !== turno.estado) return 'pending';
    await db.turnos.update(turno.local_id, { sync_status: 'synced' });
    return 'synced';
  } catch (err) {
    console.debug('envío de turno fallido, se reintentará', err);
    return 'pending';
  } finally {
    enVuelo.delete(turno.local_id);
    avisarCambioSync();
  }
}