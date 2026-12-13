import { useState, useEffect, useMemo } from 'react';
import { useTurnosMonitor } from '../../shared/hooks/useAdmin';
import { GanttTurnos } from './components/GanttTurnos';

function getLimaDate(): string { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' }); }
function formatFechaLarga(fechaStr: string): string { const d = new Date(fechaStr + 'T12:00:00'); return d.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }); }

export function TurnosAdmin() {
  const [fecha, setFecha] = useState(getLimaDate());
  const { ganttData, recientes, loading, error, refetch } = useTurnosMonitor(fecha);
  const [filtroAnomalo, setFiltroAnomalo] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const nowLabel = useMemo(() => new Date(nowMs).toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' }), [nowMs]);
  const turnosFiltrados = filtroAnomalo ? recientes.filter((t) => t.es_anomalo) : recientes;

  if (loading) {
    return (<div className="p-6 space-y-4 animate-pulse"><div className="h-8 bg-slate-200 rounded w-32" /><div className="h-64 bg-slate-200 rounded" /></div>);
  }
  if (error) {
    return (<div className="p-6"><div className="bg-red-50 border border-red-200 rounded-xl p-6 text-sm"><p className="font-medium text-red-800">Error</p><p className="text-red-600 mt-1">{error}</p><button onClick={() => refetch()} className="mt-4 px-4 py-2 bg-blue-900 text-white rounded-lg">Reintentar</button></div></div>);
  }

  const abiertosHoy = ganttData.filter((g) => g.turno?.estado === 'abierto').length;

  return (
    <div className="p-4 lg:p-6 max-w-300 mx-auto">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div><h1 className="text-2xl font-semibold">Turnos</h1><p className="text-sm text-slate-500 mt-1">{abiertosHoy} de {ganttData.length} operarios en turno · actualizado hace 1 min</p></div>
        <div className="flex items-center gap-2">
          <button onClick={() => setFecha((prev) => { const d = new Date(prev + 'T12:00:00'); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); })} className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center hover:bg-slate-50">{'<'}</button>
          <span className="px-4 py-1.5 text-sm border border-slate-200 rounded-full bg-white">{formatFechaLarga(fecha)}</span>
          <button onClick={() => setFecha((prev) => { const d = new Date(prev + 'T12:00:00'); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); })} className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center hover:bg-slate-50">{'>'}</button>
        </div>
      </div>

      <div className="mb-8"><GanttTurnos data={ganttData} nowLabel={nowLabel} nowMs={nowMs} /></div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center"><h3 className="font-semibold text-sm">Turnos recientes</h3><button onClick={() => setFiltroAnomalo((v) => !v)} className={`px-3 py-1 text-xs rounded-full border ${filtroAnomalo ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-white border-slate-200'}`}>Solo los que hay que revisar · {recientes.filter((t) => t.es_anomalo).length}</button></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-[11px] text-slate-400"><tr><th className="text-left font-normal px-4 py-3">OPERARIO</th><th className="text-left font-normal px-4 py-3">FECHA</th><th className="text-left font-normal px-4 py-3">ENTRADA</th><th className="text-left font-normal px-4 py-3">SALIDA</th><th className="text-left font-normal px-4 py-3">DURACIÓN</th><th className="text-left font-normal px-4 py-3">ESTADO</th></tr></thead>
            <tbody>
              {turnosFiltrados.map((t) => {
                const tid = t.trabajador_id;
                if (!tid) return null;
                const entrada = new Date(t.hora_inicio).toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' });
                const salida = t.hora_fin ? new Date(t.hora_fin).toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' }) : '—';
                const durHoras = t.total_horas ? Number(t.total_horas) : 0;
                const durLabel = durHoras < 1 ? `${Math.round(durHoras * 60)} min` : `${Math.floor(durHoras)} h ${Math.round((durHoras % 1) * 60)} min`;
                const perfil = ganttData.find((g) => g.perfil.id === tid)?.perfil;
                const nombre = perfil ? `${perfil.nombres} ${perfil.apellidos}`.trim() : tid.slice(0, 8);
                return (
                  <tr key={t.id} className="border-t border-slate-50"><td className="px-4 py-3 font-medium">{nombre}</td><td className="px-4 py-3 text-xs">{new Date(t.fecha + 'T12:00:00').toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' })}</td><td className="px-4 py-3 font-mono text-xs">{entrada}</td><td className="px-4 py-3 font-mono text-xs">{salida}</td><td className="px-4 py-3 text-xs">{durLabel}</td><td className="px-4 py-3">{t.es_anomalo ? <span className="inline-flex px-2 py-0.5 text-[11px] rounded-full bg-red-50 text-red-700 border border-red-200">⚠ Anómalo · {durHoras > 12 ? 'más de 12 h' : durHoras < 0.1 ? 'cierre inmediato' : 'revisar'}</span> : <span className={`inline-flex px-2 py-0.5 text-[11px] rounded-full border ${t.estado === 'abierto' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>{t.estado === 'abierto' ? 'Abierto' : 'Cerrado'}</span>}</td></tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
export default TurnosAdmin;
