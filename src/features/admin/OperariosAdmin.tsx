import { useState, useMemo } from 'react';
import { useOperariosRanking, getRangeForPreset, type RangePreset } from '../../shared/hooks/useAdmin';

export function OperariosAdmin() {
  const [preset, setPreset] = useState<RangePreset>('7dias');
  const range = useMemo(() => getRangeForPreset(preset), [preset]);
  const { produccionPorOperario, totalPiezas, totalImporte, mediana, diasCerrados, totalHoras, loading, error, refetch } = useOperariosRanking(range);

  const maxHora = Math.max(...produccionPorOperario.map((p) => p.porHora), 9);
  const minHora = Math.min(...produccionPorOperario.map((p) => p.porHora), 5);

  if (loading) {
    return (
      <div className="p-6 animate-pulse space-y-4">
        <div className="h-8 bg-slate-200 rounded w-40" />
        <div className="h-32 bg-slate-200 rounded" />
        <div className="h-64 bg-slate-200 rounded" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-sm">
          <p className="font-medium text-red-800">Error</p>
          <p className="text-red-600 mt-1">{error}</p>
          <button onClick={() => refetch()} className="mt-4 px-4 py-2 bg-blue-900 text-white rounded-lg">Reintentar</button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 max-w-300 mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">Operarios</h1>
        <div className="flex gap-2">
          {(['hoy', '7dias', '30dias'] as RangePreset[]).map((p) => (
            <button key={p} onClick={() => setPreset(p)} className={`px-3 py-1.5 text-sm rounded-full border ${preset === p ? 'bg-blue-900 text-white border-blue-900' : 'bg-white border-slate-200'}`}>{p === 'hoy' ? 'Hoy' : p === '7dias' ? '7 días' : '30 días'}</button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
        <div className="flex justify-between items-start mb-4">
          <div><h2 className="font-semibold text-sm">Lo que gana cada operario por hora</h2><p className="text-xs text-slate-500 mt-1">Mediana del taller: ${mediana.toFixed(2)} por hora. Más piezas no siempre significa más por hora.</p></div>
          <span className="text-xs text-slate-400">{new Date(range.desde).toLocaleDateString()} - {new Date(range.hasta).toLocaleDateString()} · solo turnos cerrados</span>
        </div>
        <div className="relative mt-8">
          <div className="flex justify-between text-[11px] text-slate-400 mb-2 ml-32 mr-16"><span>$5</span><span>$6</span><span>$7</span><span>$8</span><span>$9</span></div>
          <div className="relative">
            {produccionPorOperario.map((op) => {
              const leftPct = ((op.porHora - minHora) / (maxHora - minHora || 1)) * 100;
              const medianLeft = ((mediana - minHora) / (maxHora - minHora || 1)) * 100;
              return (
                <div key={op.trabajadorId} className="flex items-center gap-4 py-2 border-b border-slate-50 last:border-0">
                  <div className="w-28 text-sm font-medium truncate">{op.nombre}</div>
                  <div className="flex-1 relative h-6 bg-slate-50 rounded">
                    <div className="absolute top-0 bottom-0 w-px border-l border-dashed border-slate-400" style={{ left: `${medianLeft}%` }} />
                    <div className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-blue-900 border-2 border-white shadow" style={{ left: `calc(${leftPct}% - 8px)` }} />
                  </div>
                  <div className="w-16 text-right font-mono text-sm">${op.porHora.toFixed(2)}</div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500 mt-3">Línea discontinua: mediana del taller. Cada marca de la cinta = $0.50.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between"><h3 className="font-semibold text-sm">Ranking del periodo</h3><span className="text-xs text-slate-400">Ordenado por importe, de mayor a menor</span></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-[11px] text-slate-400"><tr><th className="text-left font-normal px-4 py-3">#</th><th className="text-left font-normal px-4 py-3">OPERARIO</th><th className="text-right font-normal px-4 py-3">PIEZAS</th><th className="text-right font-normal px-4 py-3">IMPORTE ↓</th><th className="text-right font-normal px-4 py-3">HORAS</th><th className="text-right font-normal px-4 py-3">$/HORA</th><th className="text-right font-normal px-4 py-3">DÍAS CERRADOS</th></tr></thead>
            <tbody>
              {produccionPorOperario.map((op, idx) => (
                <tr key={op.trabajadorId} className="border-t border-slate-50"><td className="px-4 py-3">{idx + 1}</td><td className="px-4 py-3 font-medium">{op.nombre}</td><td className="px-4 py-3 text-right">{op.piezas.toLocaleString()}</td><td className="px-4 py-3 text-right font-mono">${op.importe.toFixed(2)}</td><td className="px-4 py-3 text-right">{op.horas.toFixed(1)}</td><td className="px-4 py-3 text-right font-mono">${op.porHora.toFixed(2)}</td><td className="px-4 py-3 text-right text-xs">{diasCerrados.get(op.trabajadorId) ?? 0} de 7</td></tr>
              ))}
              <tr className="border-t-2 border-slate-900 font-semibold bg-slate-50"><td className="px-4 py-3"></td><td className="px-4 py-3">Taller</td><td className="px-4 py-3 text-right">{totalPiezas.toLocaleString()}</td><td className="px-4 py-3 text-right">${totalImporte.toFixed(2)}</td><td className="px-4 py-3 text-right">{totalHoras.toFixed(1)}</td><td className="px-4 py-3 text-right">${(totalHoras > 0 ? totalImporte / totalHoras : 0).toFixed(2)}</td><td className="px-4 py-3"></td></tr>
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-500 px-6 py-3">$/hora cuenta solo los días con turno cerrado, así que puede no coincidir con importe ÷ horas. La fila Taller es el promedio ponderado.</p>
      </div>
    </div>
  );
}
export default OperariosAdmin;
