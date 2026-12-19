// Transformaciones puras de los tickets guardados en el equipo para mostrarlos (sin tocar base de datos).
import type { RegistroLocal } from '../../../shared/lib/db';
import type { SyncState } from '../../../shared/components/ui/SyncBadge';
import { fechaLimaDe, formatDiaCorto, formatDiaSemana, formatHora, sumarDias, toNumber } from '../../../shared/lib/format';

export interface TicketVista {
  id: string;
  operacion: string;
  prenda: string;
  color: string;
  colorHex: string | null;
  talla: string;
  lote: string;
  cantidad: number;
  precio: number;
  importe: number;
  estado: SyncState;
  hora: string;
  fecha: string;
}

export interface GrupoDia {
  fecha: string;
  etiqueta: string;
  total: number;
  estimado: boolean;
  tickets: TicketVista[];
}

export function estadoVisual(r: Pick<RegistroLocal, 'sync_status'>, enVuelo: boolean): SyncState {
  if (r.sync_status === 'synced') return 'server';
  if (r.sync_status === 'error') return 'error';
  if (r.sync_status === 'sending' || enVuelo) return 'sending';
  return 'local';
}

export function aTicketVista(r: RegistroLocal, enVuelo: (id: string) => boolean = () => false): TicketVista {
  const cantidad = toNumber(r.cantidad);
  const precio = toNumber(r.precio_aplicado);
  return {
    id: r.local_id,
    operacion: r.operacion_nombre ?? 'Operación',
    prenda: r.prenda_nombre ?? '',
    color: r.color_nombre ?? 'Color',
    colorHex: r.color_hex ?? null,
    talla: r.talla,
    lote: r.lote,
    cantidad,
    precio,
    importe: Math.round(cantidad * precio * 100) / 100,
    estado: estadoVisual(r, enVuelo(r.local_id)),
    hora: formatHora(r.created_at),
    fecha: r.fecha_trabajo || fechaLimaDe(r.created_at),
  };
}

/** "Hoy · lunes 7", "Ayer · domingo 6", "mié 2 dic". */
export function etiquetaDia(fecha: string, hoy: string): string {
  if (fecha === hoy) return `Hoy · ${formatDiaSemana(fecha)}`;
  if (fecha === sumarDias(hoy, -1)) return `Ayer · ${formatDiaSemana(fecha)}`;
  return formatDiaCorto(fecha, true);
}

/** Agrupa por día de trabajo (más reciente primero) conservando el orden de los tickets. */
export function agruparPorDia(tickets: TicketVista[], hoy: string): GrupoDia[] {
  const mapa = new Map<string, TicketVista[]>();
  for (const t of tickets) {
    const lista = mapa.get(t.fecha);
    if (lista) lista.push(t); else mapa.set(t.fecha, [t]);
  }
  return [...mapa.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([fecha, lista]) => ({
      fecha,
      etiqueta: etiquetaDia(fecha, hoy),
      total: Math.round(lista.reduce((s, t) => s + t.importe, 0) * 100) / 100,
      estimado: lista.some((t) => t.estado !== 'server'),
      tickets: lista,
    }));
}