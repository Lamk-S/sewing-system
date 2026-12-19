// Consultas del operario al servidor. Si no hay red o algo falla devuelven vacío: la app sigue con lo guardado en el equipo.
import { supabase } from '../../../shared/lib/supabase';
import type { TurnoLocal } from '../../../shared/lib/db';
import { leerRespuesta } from '../../../shared/lib/registrosSync';
import type { RegistroRend, TurnoRend } from '../utils/rendimiento';

function filas<T>(respuesta: unknown): T[] {
  const r = leerRespuesta(respuesta);
  return r.valida && !r.error && Array.isArray(r.data) ? (r.data as T[]) : [];
}

export async function obtenerRegistrosServidor(trabajadorId: string, desde: string): Promise<RegistroRend[]> {
  if (!navigator.onLine) return [];
  try {
    return filas<RegistroRend>(await supabase.from('registros_produccion').select('local_id, cantidad, precio_aplicado, fecha_trabajo').eq('trabajador_id', trabajadorId).gte('fecha_trabajo', desde));
  } catch (err) {
    console.debug('registros del servidor no disponibles', err);
    return [];
  }
}

export async function obtenerTurnosServidor(trabajadorId: string, desde: string): Promise<TurnoRend[]> {
  if (!navigator.onLine) return [];
  try {
    return filas<TurnoRend>(await supabase.from('turnos').select('local_id, fecha, hora_inicio, hora_fin, total_horas, estado').eq('trabajador_id', trabajadorId).gte('fecha', desde));
  } catch (err) {
    console.debug('turnos del servidor no disponibles', err);
    return [];
  }
}

/** Turno abierto del operario en el servidor (por ejemplo si abrió el turno desde otro equipo). */
export async function obtenerTurnoAbiertoServidor(trabajadorId: string): Promise<TurnoLocal | null> {
  if (!navigator.onLine) return null;
  try {
    const r = leerRespuesta(await supabase.from('turnos').select('*').eq('trabajador_id', trabajadorId).eq('estado', 'abierto').order('hora_inicio', { ascending: false }).limit(1).maybeSingle());
    if (!r.valida || r.error || !r.data) return null;
    const t = r.data as Partial<TurnoLocal>;
    if (!t.local_id || !t.hora_inicio || !t.fecha) return null;
    return { local_id: t.local_id, trabajador_id: t.trabajador_id, fecha: t.fecha, hora_inicio: t.hora_inicio, hora_fin: t.hora_fin ?? undefined, total_horas: t.total_horas ?? undefined, estado: 'abierto', sync_status: 'synced' };
  } catch (err) {
    console.debug('turno del servidor no disponible', err);
    return null;
  }
}