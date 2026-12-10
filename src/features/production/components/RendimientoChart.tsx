interface Dia {
  fecha: string;
  label: string;
  importe: number;
  horas?: number;
  isToday?: boolean;
  isEmpty?: boolean;
}

interface Props {
  hoy: { importe: number; piezas: number; tickets: number; horas: string; isOpen: boolean; pendientes: number };
  semana: Dia[];
  tarifaHora: number;
}

export function RendimientoView({ hoy, semana, tarifaHora }: Props) {
  const max = Math.max(...semana.map((d) => d.importe), 1);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-[22px] md:text-[26px] font-semibold tracking-tight">Rendimiento</h2>
        <span className="text-[12px] font-mono text-[#5A6478]">{new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
      </div>

      <div className="bg-white rounded-xl border border-[#D6D1C2] p-6 md:p-7">
        <p className="text-[14px] text-[#5A6478]">Hoy llevas</p>
        <p className="mt-1 text-[36px] font-mono font-semibold leading-none tabular-nums">≈ ${hoy.importe.toFixed(2)}</p>
        <p className="mt-2 text-[13px] text-[#5A6478]">Es un estimado: se confirma cuando tus {hoy.tickets} tickets lleguen al servidor.</p>

        <div className="mt-6 grid grid-cols-3 gap-4 border-t border-dashed border-[#D6D1C2] pt-6">
          <div><p className="text-[24px] font-mono font-semibold">{hoy.piezas}</p><p className="text-[12px] text-[#5A6478]">piezas</p></div>
          <div><p className="text-[24px] font-mono font-semibold">{hoy.tickets}</p><p className="text-[12px] text-[#5A6478]">tickets</p></div>
          <div><p className="text-[24px] font-mono font-semibold">{hoy.horas}</p><p className="text-[12px] text-[#5A6478]">{hoy.isOpen ? 'turno abierto' : 'turno cerrado'}</p></div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#D6D1C2] p-6 md:p-7">
        <div className="flex items-baseline justify-between">
          <h3 className="text-[16px] font-bold">Últimos 7 días</h3>
          <span className="text-[13px] font-mono text-[#5A6478]">≈ ${semana.reduce((s, d) => s + d.importe, 0).toFixed(2)}</span>
        </div>
        <p className="text-[13px] text-[#5A6478] mt-1">Esta semana, desde el lunes: ≈ ${hoy.importe.toFixed(2)}</p>

        <div className="mt-6 flex items-end gap-2 h-30">
          {semana.map((d) => (
            <div key={d.fecha} className="flex-1 flex flex-col items-center gap-2">
              <div className="w-full flex justify-center" style={{ height: '80px' }}>
                <div
                  className={`w-full max-w-10 rounded-t-lg transition-all ${d.isToday ? 'bg-[#0F2238] border border-dashed border-[#E3B23C]' : d.isEmpty ? 'bg-[#F6F4EE] border border-dashed border-[#D6D1C2]' : 'bg-[#1E3A5F]'}`}
                  style={{ height: `${Math.max(8, (d.importe / max) * 80)}px`, alignSelf: 'flex-end' }}
                  title={`$${d.importe.toFixed(2)}`}
                />
              </div>
              <span className="text-[11px] font-mono text-[#5A6478]">{d.label}</span>
              <span className="text-[10px] font-mono text-[#5A6478] hidden md:block">{d.horas ? `${d.horas}h` : d.isEmpty ? '—' : ''}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[12px] text-[#5A6478]">Barra rayada: día en curso, importe estimado. Sábado: sin turno ni tickets.</p>
      </div>

      <div className="bg-white rounded-xl border border-[#D6D1C2] p-6 md:p-7">
        <h3 className="text-[16px] font-bold">Lo que ganas por hora</h3>
        <p className="mt-1 text-[22px] font-mono font-semibold">${tarifaHora.toFixed(2)} por hora, en tus días cerrados</p>
        <p className="mt-1 text-[13px] text-[#5A6478]">Es lo ganado en el día dividido entre las horas de tus turnos. El de hoy se calcula cuando termines el turno.</p>
      </div>
    </div>
  );
}
