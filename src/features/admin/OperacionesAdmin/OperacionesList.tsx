import { useState } from 'react';
import { useOperacionesAdmin, usePrendasAdmin } from '../../../shared/hooks/useAdmin';
import { supabase } from '../../../shared/lib/supabase';

type EditState = { id: number; precio: string; minutos: string } | null;

export function OperacionesList() {
  const { prendas, loading: loadingPrendas, refetch: refetchPrendas } = usePrendasAdmin();
  const [selectedPrendaId, setSelectedPrendaId] = useState<number | null>(null);
  const { operaciones, prenda, loading, error, refetch } = useOperacionesAdmin(selectedPrendaId);
  const [edit, setEdit] = useState<EditState>(null);
  const [saving, setSaving] = useState(false);
  const [newOp, setNewOp] = useState(false);
  const [newData, setNewData] = useState({ nombre: '', precio: '', minutos: '' });

  if (selectedPrendaId === null && prendas.length > 0) { setSelectedPrendaId(prendas[0].id); }

  const handleToggleActivo = async (id: number, activoActual: boolean | null) => {
    setSaving(true);
    const { error } = await supabase.from('operaciones').update({ activo: !activoActual }).eq('id', id);
    setSaving(false);
    if (!error) void refetch();
  };

  const handleSaveEdit = async () => {
    if (!edit) return;
    const precioNum = Number(edit.precio);
    const minutosNum = Number(edit.minutos);
    if (Number.isNaN(precioNum) || precioNum < 0) return;
    if (Number.isNaN(minutosNum) || minutosNum <= 0) return;
    setSaving(true);
    const { error } = await supabase.from('operaciones').update({ precio_fijo: precioNum, tiempo_estimado_minutos: minutosNum }).eq('id', edit.id);
    setSaving(false);
    if (!error) { setEdit(null); void refetch(); }
  };

  const handleCreate = async () => {
    if (!selectedPrendaId) return;
    const precioNum = Number(newData.precio);
    const minutosNum = Number(newData.minutos);
    if (!newData.nombre.trim() || Number.isNaN(precioNum) || Number.isNaN(minutosNum)) return;
    setSaving(true);
    const { error } = await supabase.from('operaciones').insert({ prenda_id: selectedPrendaId, nombre: newData.nombre.trim(), precio_fijo: precioNum, tiempo_estimado_minutos: minutosNum, activo: true });
    setSaving(false);
    if (!error) { setNewOp(false); setNewData({ nombre: '', precio: '', minutos: '' }); void refetch(); void refetchPrendas(); }
  };

  return (
    <div className="p-4 lg:p-6 max-w-350 mx-auto">
      <div className="flex justify-between items-center mb-6"><div><h1 className="text-2xl font-semibold">Operaciones</h1><p className="text-sm text-slate-500 mt-1">Cada operación pertenece a una prenda y tiene un precio fijo por pieza.</p></div><button onClick={() => setNewOp(true)} className="px-4 py-2 text-sm bg-blue-900 text-white rounded-lg hover:bg-blue-800">+ Nueva operación</button></div>
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden h-fit">
          <div className="px-4 py-3 border-b border-slate-100"><h3 className="text-sm font-semibold">Prenda</h3></div>
          <div className="divide-y divide-slate-50 max-h-[70vh] overflow-y-auto">
            {loadingPrendas ? <div className="p-4 text-sm text-slate-500">Cargando...</div> : prendas.map((p) => (<button key={p.id} onClick={() => setSelectedPrendaId(p.id)} className={`w-full text-left px-4 py-3 flex justify-between items-center hover:bg-slate-50 transition ${selectedPrendaId === p.id ? 'bg-blue-900/5 border-l-2 border-l-blue-900' : ''}`}><div><div className="text-xs font-mono text-slate-400">{p.codigo}</div><div className="text-sm font-medium">{p.nombre}</div></div><div className="text-xs">{p.operacionesCount === 0 ? <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px]">Sin operaciones</span> : <span className="text-slate-500">{p.operacionesCount}</span>}</div></button>))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {selectedPrendaId === null ? <div className="p-12 text-center text-sm text-slate-500">Selecciona una prenda</div> : loading ? <div className="p-12 text-center"><div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-blue-900 border-t-transparent" /></div> : error ? <div className="p-8 text-sm text-red-600">{error}</div> : (
            <>
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center"><div><h2 className="font-semibold">{prenda ? `${prenda.nombre} (${prenda.codigo})` : 'Prenda'} - {operaciones.length} operaciones · {operaciones.filter((o) => o.activo).length} activas</h2></div></div>
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-[11px] text-slate-400"><tr><th className="text-left font-normal px-4 py-3">OPERACIÓN</th><th className="text-right font-normal px-4 py-3">PRECIO POR PIEZA</th><th className="text-right font-normal px-4 py-3">MINUTOS</th><th className="text-right font-normal px-4 py-3">$ POR MINUTO</th><th className="text-center font-normal px-4 py-3">ESTADO</th><th className="text-right font-normal px-4 py-3"></th></tr></thead><tbody>{operaciones.map((op) => { const isEditing = edit?.id === op.id; const porMin = op.tiempo_estimado_minutos > 0 ? op.precio_fijo / op.tiempo_estimado_minutos : 0; return (<tr key={op.id} className="border-t border-slate-50"><td className="px-4 py-3 font-medium">{op.nombre}</td><td className="px-4 py-3 text-right">{isEditing ? <input value={edit.precio} onChange={(e) => setEdit({ ...edit, precio: e.target.value })} className="w-20 text-right px-2 py-1 border border-slate-200 rounded-lg text-sm" /> : <span className="font-mono">${op.precio_fijo.toFixed(2)}</span>}</td><td className="px-4 py-3 text-right">{isEditing ? <input value={edit.minutos} onChange={(e) => setEdit({ ...edit, minutos: e.target.value })} className="w-16 text-right px-2 py-1 border border-slate-200 rounded-lg text-sm" /> : <span>{op.tiempo_estimado_minutos.toFixed(1)}</span>}</td><td className="px-4 py-3 text-right font-mono text-xs">${porMin.toFixed(2)}</td><td className="px-4 py-3 text-center"><span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border ${op.activo ? 'bg-green-50 text-green-700 border-green-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>{op.activo ? '✓ Activa' : 'Inactiva'}</span></td><td className="px-4 py-3 text-right">{isEditing ? <div className="flex justify-end gap-2"><button disabled={saving} onClick={handleSaveEdit} className="px-3 py-1 text-xs bg-blue-900 text-white rounded-lg disabled:opacity-50">Guardar</button><button onClick={() => setEdit(null)} className="px-3 py-1 text-xs border border-slate-200 rounded-lg">Cancelar</button></div> : <div className="flex justify-end gap-2"><button onClick={() => setEdit({ id: op.id, precio: String(op.precio_fijo), minutos: String(op.tiempo_estimado_minutos) })} className="px-3 py-1 text-xs border border-slate-200 rounded-lg hover:bg-slate-50">Editar</button><button disabled={saving} onClick={() => handleToggleActivo(op.id, op.activo)} className="px-3 py-1 text-xs border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50">{op.activo ? 'Desactivar' : 'Activar'}</button></div>}</td></tr>); })}{newOp && (<tr className="border-t-2 border-blue-900/20 bg-blue-900/5"><td className="px-4 py-3"><input value={newData.nombre} onChange={(e) => setNewData({ ...newData, nombre: e.target.value })} placeholder="Nombre operación" className="w-full px-2 py-1 border border-slate-200 rounded-lg text-sm" /></td><td className="px-4 py-3 text-right"><input value={newData.precio} onChange={(e) => setNewData({ ...newData, precio: e.target.value })} placeholder="0.08" className="w-20 text-right px-2 py-1 border border-slate-200 rounded-lg text-sm" /></td><td className="px-4 py-3 text-right"><input value={newData.minutos} onChange={(e) => setNewData({ ...newData, minutos: e.target.value })} placeholder="1.0" className="w-16 text-right px-2 py-1 border border-slate-200 rounded-lg text-sm" /></td><td className="px-4 py-3"></td><td className="px-4 py-3"></td><td className="px-4 py-3 text-right"><div className="flex justify-end gap-2"><button disabled={saving} onClick={handleCreate} className="px-3 py-1 text-xs bg-blue-900 text-white rounded-lg">Guardar</button><button onClick={() => setNewOp(false)} className="px-3 py-1 text-xs border border-slate-200 rounded-lg">Cancelar</button></div></td></tr>)}</tbody></table></div>
              <div className="px-6 py-3 bg-blue-50/50 border-t border-slate-100 text-[11px] text-slate-600 flex gap-2"><span>ⓘ</span><span>Al guardar un precio nuevo, se aplica a los bultos que se registren desde ese momento. Una operación inactiva deja de ofrecerse a los operarios; sus registros anteriores se conservan.</span></div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
export default OperacionesList;
