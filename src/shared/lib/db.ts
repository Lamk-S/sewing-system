import Dexie, { type Table } from 'dexie'
import type { Database } from '../../types/supabase'

type PrendaRow = Database['public']['Tables']['prendas']['Row']
type OperacionRow = Database['public']['Tables']['operaciones']['Row']
type ColorRow = Database['public']['Tables']['colores']['Row']

type RegistroProduccionInsert = Database['public']['Tables']['registros_produccion']['Insert']
type TurnoInsert = Database['public']['Tables']['turnos']['Insert']

export type RegistroProduccionLocal = RegistroProduccionInsert & {
  id?: number
  sync_status: 'pending' | 'synced'
}

export type TurnoLocal = TurnoInsert & {
  id?: number
  sync_status: 'pending' | 'synced'
}

class LamkSewDB extends Dexie {
  prendas!: Table<PrendaRow>
  operaciones!: Table<OperacionRow>
  colores!: Table<ColorRow>
  registros_produccion!: Table<RegistroProduccionLocal>
  turnos!: Table<TurnoLocal>

  constructor() {
    super('LamkSewDB')
    this.version(2).stores({
      prendas: 'id, codigo',
      operaciones: 'id, prenda_id',
      colores: 'id, nombre',
      registros_produccion: '++id, local_id, trabajador_id, fecha_trabajo, sync_status',
      turnos: '++id, local_id, trabajador_id, fecha, estado, sync_status'
    })
  }
}

export const db = new LamkSewDB()
