export interface TurnoGantt {
  operario: string;
  entrada?: string;
  duracion?: string;
  estado: 'sin_turno' | 'abierto' | 'cerrado' | 'anomalo';
  inicioHour: number;
  finHour?: number;
}

interface Props {
  turnos: TurnoGantt[];
  ahoraHour: number;
}

export function GanttTurnos({ turnos, ahoraHour }: Props) {
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
      <div className="px-6 py-4 border-b border-[#E2E8F0]">
        <h3 className="text-[15px] font-bold">Hoy, hora por hora</h3>
      </div>

      <div className="grid grid-cols-[180px_1fr] border-b border-[#E2E8F0] bg-[#F8FAFC]">
        <div className="px-4 py-2" />
        <div className="grid grid-cols-8">
          {[6, 8, 10, 12, 14, 16, 18, 20].map((h) => (
            <div key={h} className="px-2 py-2 text-[11px] font-mono text-[#5A6478] border-l border-[#E2E8F0] first:border-l-0">{h.toString().padStart(2, '0')}</div>
          ))}
        </div>
      </div>

      <div className="divide-y divide-[#E2E8F0]">
        {turnos.map((t, i) => (
          <div key={`${t.operario}-${i}`} className="grid grid-cols-[180px_1fr] min-h-11">
            <div className="px-4 py-2 flex flex-col justify-center">
              <p className="text-[13px] font-semibold text-[#0F172A] leading-tight">{t.operario}</p>
              <p className="text-[11px] font-mono text-[#5A6478]">{t.entrada ? `${t.entrada}` : 'Sin turno todavía'}</p>
            </div>
            <div className="relative grid grid-cols-8">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="border-l border-[#F1F5F9] first:border-l-0" />
              ))}
              {t.estado !== 'sin_turno' && (
                <div
                  className={`absolute top-2 bottom-2 rounded-sm ${t.estado === 'abierto' ? 'bg-[#1E3A5F]' : t.estado === 'cerrado' ? 'bg-[#334155]' : 'bg-[#B91C1C]'}`}
                  style={{
                    left: `${((t.inicioHour - 6) / 14) * 100}%`,
                    width: t.finHour ? `${((t.finHour - t.inicioHour) / 14) * 100}%` : '2px',
                  }}
                />
              )}
              {i === 0 && (
                <div className="absolute top-0 bottom-0 w-px bg-[#B91C1C]" style={{ left: `${((ahoraHour - 6) / 14) * 100}%` }} />
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="px-4 py-2 bg-[#F8FAFC] border-t border-[#E2E8F0] text-[11px] font-mono text-[#5A6478]">
        Ahora, <span className="font-semibold text-[#0F172A]">11:17</span> · Cada marca de la cinta = 1 hora.
      </div>
    </div>
  );
}
