interface Props {
  entrada: string;
  ahora: string;
  duracion: string;
  estado: 'abierto' | 'cerrado' | string;
  piezas: number;
  tickets: number;
  importe: number;
  offline?: boolean;
  pendingTickets?: number;
  onTerminar: () => void;
  isTerminating?: boolean;
}

export function TurnoCard({
  entrada,
  ahora,
  duracion,
  piezas,
  tickets,
  importe,
  offline,
  pendingTickets,
  onTerminar,
  isTerminating,
}: Props) {
  return (
    <div className="bg-white rounded-xl border border-[#D6D1C2] overflow-hidden">
      <div className="px-6 py-3 bg-[#F6F4EE]/60 border-b border-[#D6D1C2] flex items-center justify-between">
        <span className="text-[12px] font-mono font-semibold text-[#0F172A]">TURNO ACTIVO</span>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0F2238] text-white text-[12px] font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
          Estás en Turno
        </span>
      </div>

      <div className="p-6 md:p-7 space-y-6">
        <div className="rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] px-3 py-2">
          <p className="text-[13px] font-semibold text-[#14532D]">Estás en Turno · turno abierto desde {entrada}</p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
            <p className="text-[11px] font-mono font-semibold text-[#5A6478] uppercase tracking-wide">Hora de inicio</p>
            <p className="mt-1 text-[16px] font-mono font-semibold text-[#0F172A]">{entrada}</p>
            <p className="mt-1 text-[11px] text-[#5A6478]">Inicio de jornada</p>
          </div>

          <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
            <p className="text-[11px] font-mono font-semibold text-[#5A6478] uppercase tracking-wide">Ahora</p>
            <p className="mt-1 text-[16px] font-mono font-semibold text-[#0F172A]">{ahora}</p>
            <p className="mt-1 text-[11px] text-[#5A6478]">Hora actual</p>
          </div>

          <div className="rounded-lg bg-[#FFFBEB] border border-[#FDE68A] p-3">
            <p className="text-[11px] font-mono font-semibold text-[#78350F] uppercase tracking-wide">Transcurrido</p>
            <p className="mt-1 text-[16px] font-mono font-bold text-[#0F172A]">{duracion}</p>
            <p className="mt-1 text-[11px] text-[#92400E]">Tiempo trabajado</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-[12px] text-[#5A6478]">Tickets</p>
            <p className="text-[18px] font-mono font-semibold">{tickets}</p>
          </div>
          <div>
            <p className="text-[12px] text-[#5A6478]">Piezas</p>
            <p className="text-[18px] font-mono font-semibold">{piezas}</p>
          </div>
          <div>
            <p className="text-[12px] text-[#5A6478]">Importe</p>
            <p className="text-[18px] font-mono font-semibold">${importe.toFixed(2)}</p>
          </div>
        </div>

        {offline && (
          <p className="text-[12px] text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2">
            Sin conexión · {pendingTickets ?? 0} ticket(s) por enviar cuando vuelva la señal.
          </p>
        )}

        <button
          type="button"
          onClick={onTerminar}
          disabled={isTerminating}
          className="w-full h-12 rounded-lg bg-white border border-[#B91C1C] text-[#B91C1C] hover:bg-[#FEF2F2] text-[15px] font-semibold focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#B91C1C]/25 disabled:opacity-50"
        >
          {isTerminating ? 'Finalizando...' : 'Finalizar Turno'}
        </button>
      </div>
    </div>
  );
}
