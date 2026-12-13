import { useState } from 'react';
import { useColoresAdmin } from '../../../shared/hooks/useAdmin';
import { supabase } from '../../../shared/lib/supabase';

export function ColoresList() {
  const { colores, loading, error, refetch } = useColoresAdmin();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ nombre: '', codigo: '', activo: true });
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({ nombre: '', codigo: '#000000', activo: true });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openEdit = (id: number) => {
    const c = colores.find((x) => x.id === id);
    if (!c) return;
    setSelectedId(id);
    setEditForm({ nombre: c.nombre, codigo: c.codigo_hex ?? '#000000', activo: Boolean(c.activo) });
  };

  const handleUpdate = async () => {
    if (!selectedId) return;
    if (!editForm.nombre.trim()) { setFormError('Nombre requerido'); return; }
    if (!/^#[0-9A-Fa-f]{6}$/.test(editForm.codigo)) { setFormError('Código debe ser #RRGGBB (6 dígitos)'); return; }
    setSaving(true); setFormError(null);
    const { error } = await supabase.from('colores').update({ nombre: editForm.nombre.trim(), codigo_hex: editForm.codigo.toUpperCase(), activo: editForm.activo }).eq('id', selectedId);
    setSaving(false);
    if (error) setFormError(error.message);
    else void refetch();
  };

  const handleCreate = async () => {
    if (!newForm.nombre.trim()) { setFormError('Nombre requerido'); return; }
    if (!/^#[0-9A-Fa-f]{6}$/.test(newForm.codigo)) { setFormError('Código debe ser #RRGGBB'); return; }
    setSaving(true); setFormError(null);
    const { error } = await supabase.from('colores').insert({ nombre: newForm.nombre.trim(), codigo_hex: newForm.codigo.toUpperCase(), activo: newForm.activo });
    setSaving(false);
    if (error) setFormError(error.message);
    else { setNewForm({ nombre: '', codigo: '#000000', activo: true }); setShowNew(false); void refetch(); }
  };

  return (
    <div className="p-4 lg:p-6 max-w-300 mx-auto">
      <div className="flex justify-between items-center mb-6"><div><h1 className="text-2xl font-semibold">Colores</h1><p className="text-sm text-slate-500 mt-1">{colores.filter((c) => c.activo).length} colores activos · así los ve el operario al registrar un bulto.</p></div><button onClick={() => setShowNew(true)} className="px-4 py-2 text-sm bg-blue-900 text-white rounded-lg hover:bg-blue-800">+ Nuevo color</button></div>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold mb-4 border-b border-slate-100 pb-3">Carta de colores</h3>
          {loading ? <div className="p-12 text-center"><div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-blue-900 border-t-transparent" /></div> : error ? <div className="text-sm text-red-600">{error}</div> : colores.length === 0 ? <div className="p-12 text-center text-sm text-slate-500">Sin colores</div> : <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">{colores.map((c) => { const isSelected = selectedId === c.id; return (<button key={c.id} onClick={() => openEdit(c.id)} className={`text-left border rounded-xl p-3 transition hover:shadow-sm ${isSelected ? 'border-blue-900 ring-1 ring-blue-900/20' : 'border-slate-200'}`}><div className="relative"><div className="w-full h-14 rounded-lg border border-slate-100" style={{ background: c.codigo_hex ?? '#fff' }} />{isSelected && <div className="absolute top-2 right-2 w-5 h-5 bg-blue-900 text-white rounded-full flex items-center justify-center text-[10px]">✓</div>}{!c.activo && <div className="absolute inset-0 bg-white/60 flex items-center justify-center text-[10px] text-slate-500">Inactivo</div>}</div><div className="mt-2"><div className="text-sm font-medium truncate">{c.nombre}</div><div className="text-[11px] text-slate-500 font-mono">{c.codigo_hex}</div></div></button>); })}</div>}
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 h-fit">
          {showNew ? (
            <><h3 className="font-semibold text-sm mb-4">Nuevo color</h3><div className="space-y-4"><div><div className="w-full h-12 rounded-lg border" style={{ background: newForm.codigo }} /></div><div><label className="text-xs font-medium">Nombre</label><input value={newForm.nombre} onChange={(e) => setNewForm({ ...newForm, nombre: e.target.value })} className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg" placeholder="Azul Marino" /></div><div><label className="text-xs font-medium">Código de color</label><div className="flex gap-2 mt-1"><input type="color" value={newForm.codigo} onChange={(e) => setNewForm({ ...newForm, codigo: e.target.value })} className="w-10 h-9 p-1 border border-slate-200 rounded-lg" /><input value={newForm.codigo} onChange={(e) => setNewForm({ ...newForm, codigo: e.target.value })} className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono" /></div><p className="text-[11px] text-slate-400 mt-1">Seis dígitos, con #. Ejemplo: #000080.</p></div><div className="bg-slate-50 rounded-lg p-3"><p className="text-xs font-medium mb-2">Cómo se ve en la app del operario</p><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-full border-2 flex items-center justify-center" style={{ background: newForm.codigo, borderColor: newForm.codigo }}><div className="w-2 h-2 bg-white rounded-full" /></div><span className="text-sm flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ background: newForm.codigo }} />{newForm.nombre || 'Color'}</span></div><p className="text-[11px] text-slate-500 mt-2">La app siempre escribe el nombre junto al color y marca el elegido con un check, así que no depende solo del tono.</p></div><label className="flex items-center gap-2"><button onClick={() => setNewForm({ ...newForm, activo: !newForm.activo })} className={`relative w-11 h-6 rounded-full transition ${newForm.activo ? 'bg-blue-900' : 'bg-slate-200'}`}><span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition ${newForm.activo ? 'translate-x-5' : ''}`} /></button><span className="text-sm">Activo</span></label>{formError && <p className="text-xs text-red-600">{formError}</p>}<div className="flex gap-2"><button disabled={saving} onClick={handleCreate} className="flex-1 py-2 text-sm bg-blue-900 text-white rounded-lg disabled:opacity-50">Crear color</button><button onClick={() => setShowNew(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">Cancelar</button></div></div></>
          ) : selectedId ? (
            <><h3 className="font-semibold text-sm mb-4">Editar color</h3><div className="space-y-4"><div className="w-full h-12 rounded-lg flex items-center justify-center text-white font-medium text-sm" style={{ background: editForm.codigo }}>{editForm.nombre || 'Color'}</div><div><label className="text-xs font-medium">Nombre</label><input value={editForm.nombre} onChange={(e) => setEditForm({ ...editForm, nombre: e.target.value })} className="w-full mt-1 px-3 py-2 text-sm border border-slate-200 rounded-lg" /></div><div><label className="text-xs font-medium">Código de color</label><div className="flex gap-2 mt-1"><input type="color" value={editForm.codigo} onChange={(e) => setEditForm({ ...editForm, codigo: e.target.value })} className="w-10 h-9 p-1 border border-slate-200 rounded-lg" /><input value={editForm.codigo} onChange={(e) => setEditForm({ ...editForm, codigo: e.target.value.toUpperCase() })} className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono" /></div><p className="text-[11px] text-slate-400 mt-1">Seis dígitos, con #. Ejemplo: #000080.</p></div><div className="bg-slate-50 rounded-lg p-3"><p className="text-xs font-medium mb-2">Cómo se ve en la app del operario</p><div className="flex items-center gap-3"><div className="w-12 h-12 rounded-full bg-[#F6F4EE] flex items-center justify-center"><div className="w-8 h-8 rounded-full border-2 border-white shadow" style={{ background: editForm.codigo }} /></div><span className="text-sm flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ background: editForm.codigo }} />{editForm.nombre || 'Color'}</span></div><p className="text-[11px] text-slate-500 mt-2">La app siempre escribe el nombre junto al color y marca el elegido con un check, así que no depende solo del tono.</p></div><label className="flex items-center gap-2"><button onClick={() => setEditForm({ ...editForm, activo: !editForm.activo })} className={`relative w-11 h-6 rounded-full transition ${editForm.activo ? 'bg-blue-900' : 'bg-slate-200'}`}><span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition ${editForm.activo ? 'translate-x-5' : ''}`} /></button><span className="text-sm">Activo</span></label>{formError && <p className="text-xs text-red-600">{formError}</p>}<div className="flex gap-2"><button disabled={saving} onClick={handleUpdate} className="flex-1 py-2 text-sm bg-blue-900 text-white rounded-lg disabled:opacity-50">Guardar cambios</button><button onClick={() => setSelectedId(null)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg">Cancelar</button></div></div></>
          ) : <div className="text-sm text-slate-500 py-12 text-center">Selecciona un color para editar</div>}
        </div>
      </div>
    </div>
  );
}
export default ColoresList;
