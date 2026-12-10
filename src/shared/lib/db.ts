import Dexie, { type Table } from 'dexie';

export type SyncStatus = 'pending' | 'sending' | 'synced' | 'error';
export type TurnoEstado = 'abierto' | 'cerrado';

export interface RegistroLocal {
  local_id: string;
  trabajador_id?: string;
  operacion_id: number;
  color_id: number;
  cantidad: number;
  talla: string;
  lote: string;
  precio_aplicado: number;
  fecha_trabajo: string;
  created_at: string;
  sync_status: SyncStatus;
  prenda_nombre?: string;
  operacion_nombre?: string;
  color_nombre?: string;
  color_hex?: string | null;
}

export interface TurnoLocal {
  local_id: string;
  trabajador_id?: string;
  fecha: string;
  hora_inicio: string;
  hora_fin?: string;
  total_horas?: number;
  estado: TurnoEstado;
  sync_status: SyncStatus;
}

export interface CatalogItem {
  id: number;
  nombre: string;
  codigo?: string | null;
  codigo_hex?: string | null;
  prenda_id?: number | null;
  precio_fijo?: number | null;
  tiempo_estimado_minutos?: number | null;
  activo: boolean | null;
  creado_en?: string | null;
  server_sync?: boolean;
}

class LamkSewDB extends Dexie {
  registros_produccion!: Table<RegistroLocal, string>;
  turnos!: Table<TurnoLocal, string>;
  prendas!: Table<CatalogItem, number>;
  operaciones!: Table<CatalogItem, number>;
  colores!: Table<CatalogItem, number>;

  constructor() {
    super('SewingDB');
    this.version(1).stores({
      registros_produccion: 'local_id, trabajador_id, fecha_trabajo, sync_status, created_at',
      turnos: 'local_id, trabajador_id, fecha, estado, sync_status',
      prendas: 'id, codigo, activo',
      operaciones: 'id, prenda_id, activo',
      colores: 'id, activo',
    });
  }
}

export const db = new LamkSewDB();
