import { useState, useEffect, useMemo } from 'react';
import { useTallerDashboard, getRangeForPreset, type RangePreset } from '../../shared/hooks/useAdmin';
import { exportLiquidacionExcel } from './utils/exportLiquidacionExcel';
import { Link } from 'react-router-dom';

function formatRangeLabel(desde: string, hasta: string): string {
  if (desde === hasta) return new Date(desde + 'T12:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'long' });
  const d1 = new Date(desde + 'T12:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
  const d2 = new Date(hasta + 'T12:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' });
  return `${d1} al ${d2}`;
}

export function AdminDashboard() {
  const [preset, setPreset] = useState<RangePreset>('7dias');
  const range = useMemo(() => getRangeForPreset(preset), [preset]);
  const { totalOperarios, totalPiezas, totalImporte, produccionPorOperario, enTurnoAhora, paraRevisar, loading, error, refetch, lastUpdated } = useTallerDashboard(range);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const minutesAgo = useMemo(() => {
    if (!lastUpdated) return 0;
    return Math.round((nowTick - lastUpdated.getTime()) / 60000);
  }, [nowTick, lastUpdated]);

  const maxImporte = Math.max(...produccionPorOperario.map((p) => p.importe), 1);

  const handleExport = async () => {
    await exportLiquidacionExcel({
      registros: [],
      resumen: produccionPorOperario.map((p) => ({ trabajadorId: p.trabajadorId, nombre: p.nombre, piezas: p.piezas, importe: p.importe, horas: p.horas, porHora: p.porHora })),
      rangoLabel: formatRangeLabel(range.desde, range.hasta),
      fileName: `liquidacion-${range.desde}_a_${range.hasta}.xlsx`,
    });
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-32" />
          <div className="h-20 bg-slate-200 rounded" />
          <div className="grid grid-cols-3 gap-4">
            <div className="h-64 bg-slate-200 rounded col-span-2" />
            <div className="h-64 bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-sm">
          <p className="font-medium text-red-800">Error cargando taller</p>
          <p className="text-red-600 mt-1">{error}</p>
          <button onClick={() => refetch()} className="mt-4 px-4 py-2 bg-blue-900 text-white rounded-lg text-sm">Reintentar</button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 max-w-350 mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Taller</h1>
          <p className="text-sm text-slate-500 mt-1">
            {formatRangeLabel(range.desde, range.hasta)} · actualizado hace {minutesAgo} min{' '}
            <button onClick={() => refetch()} className="ml-2 px-3 py-1 text-xs border border-slate-200 rounded-full hover:bg-slate-50">Actualizar</button>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(['hoy', '7dias', '30dias'] as RangePreset[]).map((p) => (
            <button key={p} onClick={() => setPreset(p)} className={`px-3 py-1.5 text-sm rounded-full border transition ${preset === p ? 'bg-blue-900 text-white border-blue-900' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{p === 'hoy' ? 'Hoy' : p === '7dias' ? '7 días' : '30 días'}</button>
          ))}
          <button onClick={handleExport} className="ml-2 px-4 py-2 text-sm bg-blue-900 text-white rounded-lg hover:bg-blue-800 flex items-center gap-2"><span>↓</span> Exportar liquidación</button>
        </div>
      </div>

      <div className="mb-6">
        <p className="text-[15px]"><span className="font-semibold">{totalOperarios} operarios con producción</span>, <span className="font-semibold">{totalPiezas.toLocaleString()} piezas</span> confeccionadas y <span className="font-semibold bg-yellow-100 px-1">${totalImporte.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span> por pagar.</p>
        <p className="text-xs text-slate-500 mt-1">Importes con la tarifa registrada en cada ticket. Los tickets que aún están en el equipo de un operario no se cuentan.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-semibold text-sm">Producción por operario</h2>
            <Link to="/admin/operarios" className="text-xs text-blue-900 hover:underline">Ver ranking y eficiencia →</Link>
          </div>
          <div className="p-2">
            {produccionPorOperario.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-500">Sin producción en este período</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-[11px] text-slate-400">
                    <tr><th className="text-left font-normal px-3 py-2">#</th><th className="text-left font-normal px-3 py-2">OPERARIO</th><th className="text-left font-normal px-3 py-2">IMPORTE</th><th className="text-right font-normal px-3 py-2">PIEZAS</th><th className="text-right font-normal px-3 py-2">$/HORA</th></tr>
                  </thead>
                  <tbody>
                    {produccionPorOperario.map((op, idx) => {
                      const width = (op.importe / maxImporte) * 100;
                      return (
                        <tr key={op.trabajadorId} className="border-t border-slate-50">
                          <td className="px-3 py-3 text-slate-500">{idx + 1}</td>
                          <td className="px-3 py-3 font-medium">{op.nombre}</td>
                          <td className="px-3 py-3"><div className="flex items-center gap-3"><div className="h-2 bg-blue-900 rounded" style={{ width: `${Math.max(8, width)}%`, maxWidth: 160 }} /><span className="font-mono text-xs">${op.importe.toFixed(2)}</span></div></td>
                          <td className="px-3 py-3 text-right">{op.piezas.toLocaleString()}</td>
                          <td className="px-3 py-3 text-right font-mono">${op.porHora.toFixed(2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-[11px] text-slate-500 px-5 py-3">Cada marca de la cinta equivale a $50. $/hora = lo ganado en el día ÷ horas de turnos cerrados; los días con turno abierto no entran.</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex justify-between items-center mb-4"><h3 className="font-semibold text-sm">En turno ahora</h3><span className="text-xs text-slate-500">{enTurnoAhora.length} de {totalOperarios || 0}</span></div>
            {enTurnoAhora.length === 0 ? <p className="text-sm text-slate-500">Nadie en turno</p> : <div className="space-y-4">{enTurnoAhora.map((t) => (<div key={t.trabajadorId} className="flex justify-between"><div><p className="text-sm font-medium">{t.nombre}</p><p className="text-xs text-slate-500">desde {t.desdeLabel}</p></div><span className="text-xs font-mono">{t.duracionLabel}</span></div>))}</div>}
            <Link to="/admin/turnos" className="inline-block mt-4 text-xs text-blue-900 hover:underline">Abrir monitor de turnos →</Link>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex justify-between items-center mb-4"><h3 className="font-semibold text-sm">Para revisar</h3><span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">{paraRevisar.length}</span></div>
            {paraRevisar.length === 0 ? <p className="text-sm text-slate-500">Todo en orden</p> : <div className="space-y-3">{paraRevisar.map((r) => (<div key={r.id} className="text-sm"><p className={`text-xs ${r.motivo === 'mas_12h' ? 'text-amber-700' : 'text-red-700'} flex items-center gap-1`}><span>⚠</span> {r.label}</p><p className="text-xs text-slate-600 mt-1">{r.detalle}</p></div>))}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
export default AdminDashboard;
