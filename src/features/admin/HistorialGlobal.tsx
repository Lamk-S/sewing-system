import { useState, useEffect } from 'react';
import { useHistorialGlobal, type HistorialFiltros, getRangeForPreset, type RangePreset } from '../../shared/hooks/useAdmin';
import { supabase } from '../../shared/lib/supabase';
import { exportLiquidacionExcel } from './utils/exportLiquidacionExcel';
import type { Database } from '../../types/supabase';

type RegistroExportRow = Database['public']['Tables']['registros_produccion']['Row'] & {
  trabajador?: { nombres: string; apellidos: string } | null;
  operacion?: { nombre: string; prenda?: { nombre: string; codigo: string } | null } | null;
  color?: { nombre: string; codigo_hex: string | null } | null;
};

export function HistorialGlobal() {
  const rangeDefault = getRangeForPreset('7dias' as RangePreset);
  const [filtros, setFiltros] = useState<HistorialFiltros>({ search: '', desde: rangeDefault.desde, hasta: rangeDefault.hasta, operarioId: 'todos', prendaId: 'todos', colorId: 'todos', page: 1, pageSize: 20 });
  const [perfiles, setPerfiles] = useState<{ id: string; nombre: string }[]>([]);
  const [prendas, setPrendas] = useState<{ id: number; codigo: string; nombre: string }[]>([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [{ data: perf }, { data: pr }] = await Promise.all([
        supabase.from('perfiles').select('id, nombres, apellidos').eq('rol', 'trabajador'),
        supabase.from('prendas').select('id, codigo, nombre').eq('activo', true).order('codigo'),
      ]);
      if (!active) return;
      setPerfiles((perf ?? []).map((p: { id: string; nombres: string; apellidos: string }) => ({ id: p.id, nombre: `${p.nombres} ${p.apellidos}`.trim() })));
      setPrendas((pr ?? []) as { id: number; codigo: string; nombre: string }[]);
    };
    void load();
    return () => { active = false; };
  }, []);

  const { rows, total, totales, loading, error, refetch } = useHistorialGlobal(filtros);
  const totalPages = Math.max(1, Math.ceil(total / filtros.pageSize));

  const handleExport = async () => {
    const resumenMap = new Map<string, { nombre: string; piezas: number; importe: number }>();
    for (const r of rows) {
      const tid = r.trabajador_id;
      if (!tid) continue;
      const nombre = r.trabajador ? `${r.trabajador.nombres} ${r.trabajador.apellidos}`.trim() : tid;
      const prev = resumenMap.get(tid) ?? { nombre, piezas: 0, importe: 0 };
      const cant = Number(r.cantidad);
      const precio = Number(r.precio_aplicado);
      resumenMap.set(tid, { nombre, piezas: prev.piezas + cant, importe: prev.importe + cant * precio });
    }
    const resumen = Array.from(resumenMap.entries()).map(([trabajadorId, v]) => ({ trabajadorId, nombre: v.nombre, piezas: v.piezas, importe: v.importe, horas: 0, porHora: 0 }));
    await exportLiquidacionExcel({
      registros: rows as unknown as RegistroExportRow[],
      resumen,
      rangoLabel: `${filtros.desde}_a_${filtros.hasta}`,
      fileName: `registros-${filtros.desde}_a_${filtros.hasta}.xlsx`,
    });
  };

  return (
    <div className="p-4 lg:p-6 max-w-350 mx-auto">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-4">
        <h1 className="text-2xl font-semibold">Registros</h1>
        <div className="relative">
          <details className="relative">
            <summary className="list-none px-4 py-2 text-sm bg-blue-900 text-white rounded-lg cursor-pointer flex items-center gap-2">Exportar <span className="text-xs">▼</span></summary>
            <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg z-10 overflow-hidden">
              <button onClick={() => void handleExport()} className="w-full text-left px-4 py-3 hover:bg-slate-50 text-sm"><div className="font-medium">Liquidación en Excel</div><div className="text-xs text-slate-500">Resumen por operario y detalle de tickets</div></button>
              <button onClick={() => void handleExport()} className="w-full text-left px-4 py-3 hover:bg-slate-50 text-sm border-t border-slate-100"><div className="font-medium">Reporte en PDF</div><div className="text-xs text-slate-500">Los {total} registros del filtro actual</div></button>
            </div>
          </details>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
          <div className="md:col-span-2"><label className="text-[11px] text-slate-500 uppercase tracking-wide">Buscar</label><input value={filtros.search} onChange={(e) => setFiltros((f) => ({ ...f, search: e.target.value, page: 1 }))} placeholder="Lote, operación u operario" className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900" /></div>
          <div><label className="text-[11px] text-slate-500 uppercase">Desde</label><input type="date" value={filtros.desde} onChange={(e) => setFiltros((f) => ({ ...f, desde: e.target.value, page: 1 }))} className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg" /></div>
          <div><label className="text-[11px] text-slate-500 uppercase">Hasta</label><input type="date" value={filtros.hasta} onChange={(e) => setFiltros((f) => ({ ...f, hasta: e.target.value, page: 1 }))} className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg" /></div>
          <div><label className="text-[11px] text-slate-500 uppercase">Operario</label><select value={filtros.operarioId} onChange={(e) => setFiltros((f) => ({ ...f, operarioId: e.target.value, page: 1 }))} className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"><option value="todos">Todos</option>{perfiles.map((p) => (<option key={p.id} value={p.id}>{p.nombre}</option>))}</select></div>
          <div><label className="text-[11px] text-slate-500 uppercase">Prenda</label><select value={filtros.prendaId} onChange={(e) => setFiltros((f) => ({ ...f, prendaId: e.target.value, page: 1 }))} className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"><option value="todos">Todas</option>{prendas.map((p) => (<option key={p.id} value={String(p.id)}>{p.codigo} - {p.nombre}</option>))}</select></div>
        </div>
        <div className="mt-3 text-xs text-slate-500">{total} registros · {totales.piezas.toLocaleString()} piezas · ${totales.importe.toFixed(2)} · lo que ves ya está en el servidor; los tickets guardados en el equipo de un operario aparecen cuando se envían.</div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? <div className="p-12 text-center"><div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-blue-900 border-t-transparent" /><p className="text-sm text-slate-500 mt-2">Cargando registros...</p></div> : error ? <div className="p-8 text-center text-sm"><p className="text-red-600">{error}</p><button onClick={() => refetch()} className="mt-3 px-4 py-2 bg-blue-900 text-white rounded-lg text-sm">Reintentar</button></div> : rows.length === 0 ? <div className="p-16 text-center"><p className="text-sm text-slate-500">Sin registros para este filtro</p><p className="text-xs text-slate-400 mt-1">Prueba ampliar fechas o limpiar búsqueda</p></div> : <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-[11px] text-slate-400 bg-slate-50"><tr><th className="text-left font-normal px-4 py-2">FECHA ↓</th><th className="text-left font-normal px-4 py-2">OPERARIO</th><th className="text-left font-normal px-4 py-2">PRENDA</th><th className="text-left font-normal px-4 py-2">OPERACIÓN</th><th className="text-left font-normal px-4 py-2">COLOR</th><th className="text-left font-normal px-4 py-2">TALLA</th><th className="text-left font-normal px-4 py-2">LOTE</th><th className="text-right font-normal px-4 py-2">PIEZAS</th><th className="text-right font-normal px-4 py-2">TARIFA</th><th className="text-right font-normal px-4 py-2">IMPORTE</th></tr></thead><tbody>{rows.map((r) => { const fecha = new Date(r.fecha_trabajo + 'T12:00:00').toLocaleDateString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); const operario = r.trabajador ? `${r.trabajador.nombres} ${r.trabajador.apellidos}`.trim() : '—'; const prenda = r.operacion?.prenda ? `${r.operacion.prenda.nombre}` : '—'; const operacion = r.operacion?.nombre ?? '—'; const color = r.color; const cantidad = Number(r.cantidad); const tarifa = Number(r.precio_aplicado); const importe = cantidad * tarifa; return (<tr key={r.id} className="border-t border-slate-50 hover:bg-slate-50/50"><td className="px-4 py-2.5 text-xs whitespace-nowrap">{fecha}</td><td className="px-4 py-2.5 font-medium">{operario}</td><td className="px-4 py-2.5">{prenda}</td><td className="px-4 py-2.5">{operacion}</td><td className="px-4 py-2.5"><span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-full border border-slate-200" style={{ background: color?.codigo_hex ?? '#ccc' }} />{color?.nombre ?? '—'}</span></td><td className="px-4 py-2.5">{r.talla}</td><td className="px-4 py-2.5 font-mono text-xs">{r.lote ?? '—'}</td><td className="px-4 py-2.5 text-right">{cantidad}</td><td className="px-4 py-2.5 text-right font-mono text-xs">${tarifa.toFixed(2)}</td><td className="px-4 py-2.5 text-right font-mono font-medium">${importe.toFixed(2)}</td></tr>); })}</tbody></table></div>}

        <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-sm">
          <span className="text-xs text-slate-500">Mostrando {(filtros.page - 1) * filtros.pageSize + 1}-{Math.min(filtros.page * filtros.pageSize, total)} de {total}</span>
          <div className="flex items-center gap-2"><button disabled={filtros.page <= 1} onClick={() => setFiltros((f) => ({ ...f, page: Math.max(1, f.page - 1) }))} className="px-3 py-1 text-xs border border-slate-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50">Anterior</button><span className="text-xs">{filtros.page} / {totalPages}</span><button disabled={filtros.page >= totalPages} onClick={() => setFiltros((f) => ({ ...f, page: Math.min(totalPages, f.page + 1) }))} className="px-3 py-1 text-xs border border-slate-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50">Siguiente</button></div>
        </div>
      </div>
    </div>
  );
}
export default HistorialGlobal;
