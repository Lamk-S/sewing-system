type GanttItem = {
  perfil: { id: string; nombres: string; apellidos: string };
  turno: { hora_inicio: string; hora_fin: string | null; estado: string; total_horas: number | string | null } | null;
};
function getLimaHour(dateStr: string): number {
  const d = new Date(dateStr);
  const lima = new Date(d.toLocaleString('en-US', { timeZone: 'America/Lima' }));
  return lima.getHours() + lima.getMinutes() / 60;
}
function calcLeftWidth(inicio: string, fin: string | null, nowMs: number): { left: number; width: number } {
  const start = getLimaHour(inicio);
  const end = fin ? getLimaHour(fin) : getLimaHour(new Date(nowMs).toISOString());
  const timelineStart = 6;
  const timelineEnd = 20;
  const total = timelineEnd - timelineStart;
  const left = Math.max(0, Math.min(1, (start - timelineStart) / total)) * 100;
  const w = Math.max(2, Math.min(100 - left, ((end - start) / total) * 100));
  return { left, width: w };
}
export function GanttTurnos({ data, nowLabel, nowMs }: { data: GanttItem[]; nowLabel: string; nowMs: number }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center">
        <h3 className="font-semibold text-sm">Hoy, hora por hora</h3>
        <div className="flex items-center gap-4 text-[11px]">
          <span className="flex items-center gap-1"><span className="w-3 h-2 bg-blue-900/60 inline-block" /> Turno abierto</span>
          <span className="flex items-center gap-1"><span className="w-3 h-2 bg-blue-900 inline-block" /> Turno cerrado</span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-180">
          <div className="grid grid-cols-[160px_1fr] text-[11px] text-slate-500 border-b">
            <div className="px-4 py-2"></div>
            <div className="grid grid-cols-14 gap-0 px-2 py-2">{[6, 8, 10, 12, 14, 16, 18, 20].map((h) => (<div key={h} className="col-span-2">{String(h).padStart(2, '0')}</div>))}</div>
          </div>
          {data.map(({ perfil, turno }) => {
            const nombre = `${perfil.nombres} ${perfil.apellidos}`.trim();
            if (!turno) {
              return (<div key={perfil.id} className="grid grid-cols-[160px_1fr] border-b border-slate-50 text-sm"><div className="px-4 py-3 font-medium">{nombre}</div><div className="px-2 py-3 text-slate-400">Sin turno todavía</div></div>);
            }
            const { left, width } = calcLeftWidth(turno.hora_inicio, turno.hora_fin, nowMs);
            const durMin = turno.hora_fin ? Math.round((new Date(turno.hora_fin).getTime() - new Date(turno.hora_inicio).getTime()) / 60000) : Math.round((nowMs - new Date(turno.hora_inicio).getTime()) / 60000);
            const h = Math.floor(durMin / 60);
            const m = durMin % 60;
            const label = `${h} h ${m} min`;
            return (
              <div key={perfil.id} className="grid grid-cols-[160px_1fr] border-b border-slate-50 text-sm items-center">
                <div className="px-4 py-3"><div className="font-medium">{nombre}</div><div className="text-xs text-slate-500">{new Date(turno.hora_inicio).toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' })} · {label}</div></div>
                <div className="relative h-6 mx-2 bg-slate-50 rounded">
                  <div className={`absolute top-0 bottom-0 rounded ${turno.estado === 'abierto' ? 'bg-blue-900/70' : 'bg-blue-900'}`} style={{ left: `${left}%`, width: `${width}%` }} />
                  <div className="absolute top-0 bottom-0 w-px bg-red-500/60" style={{ left: `${((getLimaHour(new Date(nowMs).toISOString()) - 6) / 14) * 100}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="px-4 py-2 text-[11px] text-slate-500 border-t"><span className="text-red-600">|</span> Ahora, {nowLabel} . Cada marca de la cinta = 1 hora.</div>
    </div>
  );
}
export default GanttTurnos;
