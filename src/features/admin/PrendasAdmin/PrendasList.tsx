import { useState } from 'react';
import { usePrendasAdmin } from '../../../shared/hooks/useAdmin';
import { supabase } from '../../../shared/lib/supabase';

function generarCodigo(): string {
  const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const l1 = letras[Math.floor(Math.random() * letras.length)];
  const l2 = letras[Math.floor(Math.random() * letras.length)];
  const l3 = letras[Math.floor(Math.random() * letras.length)];
  const num = String(Math.floor(Math.random() * 900) + 100);
  return `${l1}${l2}${l3}-${num}`;
}

export function PrendasList() {
  const { prendas, loading, error, refetch } = usePrendasAdmin();
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ codigo: '', nombre: '', activo: true });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [editNombre, setEditNombre] = useState('');

  const prendasActivas = prendas.filter((p) => p.activo);
  const sinOperaciones = prendasActivas.filter((p) => p.operacionesCount === 0);

  const handleCreate = async () => {
    if (!form.codigo.trim() || !form.nombre.trim()) { setFormError('Completa código y nombre'); return; }
    setSaving(true); setFormError(null);
    const { error } = await supabase.from('prendas').insert({ codigo: form.codigo.trim().toUpperCase(), nombre: form.nombre.trim(), activo: form.activo });
    setSaving(false);
    if (error) setFormError(error.message);
    else { setShowNew(false); setForm({ codigo: '', nombre: '', activo: true }); void refetch(); }
  };

  const handleToggleActivo = async (id: number, activo: boolean) => {
    const { error } = await supabase.from('prendas').update({ activo: !activo }).eq('id', id);
    if (!error) void refetch();
  };

  const handleEditSave = async (id: number) => {
    if (!editNombre.trim()) return;
    const { error } = await supabase.from('prendas').update({ nombre: editNombre.trim() }).eq('id', id);
    if (!error) { setEditId(null); void refetch(); }
  };

  return (
    <div className="p-4 lg:p-6 max-w-300 mx-auto">
      <div className="flex justify-between items-start mb-4"><div><h1 className="text-2xl font-semibold">Prendas</h1><p className="text-sm text-slate-500 mt-1">{prendasActivas.length} prendas activas · una prenda desactivada deja de ofrecerse a los operarios.</p></div></div>
      {sinOperaciones.length > 0 && (<div className="mb-4 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-sm flex items-center gap-2"><span>⚠</span><span>{sinOperaciones.length} prendas activas no tienen operaciones ({sinOperaciones.map((p) => p.codigo).join(' y ')}). Un operario no puede registrar bultos de una prenda sin operaciones.</span><a href="/admin/operaciones" className="ml-auto text-blue-900 font-medium hover:underline text-xs">Agregar operaciones →</a></div>)}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 flex justify-between items-center"><h3 className="text-sm font-semibold">Todas las prendas</h3><span className="text-xs text-slate-400">Código y nombre</span></div>
          {loading ? <div className="p-12 text-center"><div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-blue-900 border-t-transparent" /></div> : error ? <div className="p-8 text-sm text-red-600">{error}</div> : <div className="divide-y divide-slate-50">{prendas.map((p) => (<div key={p.id} className="px-5 py-4 flex items-center justify-between"><div className="flex items-center gap-4"><div className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-[11px] font-mono">{p.codigo}</div><div>{editId === p.id ? <input value={editNombre} onChange={(e) => setEditNombre(e.target.value)} className="px-2 py-1 border border-slate-200 rounded-lg text-sm" /> : <div className="font-medium text-sm">{p.nombre}</div>}<div className="text-xs text-slate-500">{p.operacionesCount === 0 ? <span className="text-amber-700">Sin operaciones</span> : `${p.operacionesCount} operaciones`}</div></div></div><div className="flex items-center gap-2"><button onClick={() => handleToggleActivo(p.id, p.activo)} className={`relative w-11 h-6 rounded-full transition ${p.activo ? 'bg-blue-900' : 'bg-slate-200'}`}><span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition ${p.activo ? 'translate-x-5' : ''}`} /></button><span className="text-xs w-10">{p.activo ? 'Activa' : 'Inactiva'}</span>{editId === p.id ? <div className="flex gap-1"><button onClick={() => handleEditSave(p.id)} className="px-2 py-1 text-xs bg-blue-900 text-white rounded">Guardar</button><button onClick={() => setEditId(null)} className="px-2 py-1 text-xs border border-slate-200 rounded">Cancelar</button></div> : <button onClick={() => { setEditId(p.id); setEditNombre(p.nombre); }} className="px-3 py-1 text-xs border border-slate-200 rounded-lg hover:bg-slate-50">Editar</button>}</div></div>))}</div>}
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 h-fit">
          {!showNew ? (<><h3 className="font-semibold text-sm mb-4">Nueva prenda</h3><button onClick={() => setShowNew(true)} className="w-full py-2 text-sm border border-dashed border-slate-300 rounded-lg hover:bg-slate-50">+ Crear prenda</button></>) : (
            <><h3 className="font-semibold text-sm mb-4">Nueva prenda</h3><div className="space-y-4"><div><label className="text-xs font-medium">Código</label><div className="flex gap-2 mt-1"><input value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value.toUpperCase() })} placeholder="POL-003" className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20" /><button onClick={() => setForm({ ...form, codigo: generarCodigo() })} className="px-3 py-2 text-xs border border-slate-200 rounded-lg hover:bg-slate-50">Generar</button></div><p className="text-[11px] text-slate-400 mt-1">Identifica la prenda en el taller. No se puede repetir.</p></div><div><label className="text-xs font-medium">Nombre</label><input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej.: Polo Cuello Redondo M/C" className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900/20" />{form.nombre.trim() === '' && <p className="text-[11px] text-red-600 mt-1">Escribe el nombre de la prenda.</p>}</div><label className="flex items-center gap-2 cursor-pointer"><button onClick={() => setForm({ ...form, activo: !form.activo })} className={`relative w-11 h-6 rounded-full transition ${form.activo ? 'bg-blue-900' : 'bg-slate-200'}`}><span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition ${form.activo ? 'translate-x-5' : ''}`} /></button><span className="text-sm">Activa desde el inicio</span></label>{formError && <p className="text-xs text-red-600">{formError}</p>}<div className="flex gap-2"><button disabled={saving} onClick={handleCreate} className="flex-1 py-2 text-sm bg-blue-900 text-white rounded-lg hover:bg-blue-800 disabled:opacity-50">Crear prenda</button><button onClick={() => setShowNew(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50">Cancelar</button></div></div></>
          )}
        </div>
      </div>
    </div>
  );
}
export default PrendasList;
