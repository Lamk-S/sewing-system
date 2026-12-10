import { SyncBadge, type SyncState } from '../../../shared/components/ui/SyncBadge';

export type FiltroHistorial = 'todo' | 'por_enviar' | 'enviados' | 'error';

export interface TicketHistorial {
  id: string | number;
  operacion: string;
  prenda?: string;
  color: string;
  colorHex?: string;
  talla: string;
  lote: string;
  cantidad: number;
  precio: number;
  importe: number;
  estado: SyncState;
  hora: string;
  fechaLabel: string;
}

interface Props {
  tickets: TicketHistorial[];
  filter: FiltroHistorial;
  onFilterChange: (f: FiltroHistorial) => void;
  counts: { por_enviar: number; total: number };
  onRetry: (id: string | number) => void;
}

export function HistorialTicketList({ tickets, filter, onFilterChange, counts, onRetry }: Props) {
  const grouped = tickets.reduce<Record<string, TicketHistorial[]>>((acc, t) => {
    if (!acc[t.fechaLabel]) acc[t.fechaLabel] = [];
    acc[t.fechaLabel].push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[22px] font-semibold tracking-tight">Historial</h2>
        <span className="text-[12px] font-mono text-[#5A6478]">{counts.total} tickets</span>
      </div>

      <div className="flex gap-2">
        {[
          { key: 'todo' as const, label: `Todos · ${counts.total}` },
          { key: 'por_enviar' as const, label: `Por enviar · ${counts.por_enviar}` },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => onFilterChange(f.key)}
            className={`h-8 px-3 rounded-lg border text-[13px] font-medium ${filter === f.key ? 'bg-[#1E3A5F] border-[#1E3A5F] text-white' : 'bg-white border-[#D6D1C2] text-[#475569] hover:border-[#1E3A5F]'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {Object.entries(grouped).map(([fecha, lista]) => (
        <div key={fecha} className="space-y-3">
          <h3 className="text-[13px] font-bold text-[#0F172A] border-b border-[#D6D1C2] pb-1">{fecha}</h3>
          <div className="space-y-2">
            {lista.map((t) => (
              <div key={String(t.id)} className="rounded-xl border border-[#D6D1C2] bg-white p-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold leading-tight truncate">{t.operacion} · {t.prenda}</p>
                  <p className="text-[12px] text-[#5A6478]">{t.color} · {t.talla} · {t.lote} · {t.cantidad} pzs · ${t.precio.toFixed(2)}/pz</p>
                  <p className="mt-1 text-[11px] font-mono text-[#5A6478]">{t.hora} · ≈ ${t.importe.toFixed(2)}</p>
                </div>
                <div className="shrink-0 flex flex-col items-end gap-1">
                  <SyncBadge state={t.estado} />
                  {t.estado === 'error' && (
                    <button onClick={() => onRetry(t.id)} className="text-[11px] underline text-[#B91C1C]">Reintentar</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {tickets.length === 0 && <p className="text-[14px] text-[#5A6478] py-8 text-center">No hay tickets en este filtro.</p>}
    </div>
  );
}
