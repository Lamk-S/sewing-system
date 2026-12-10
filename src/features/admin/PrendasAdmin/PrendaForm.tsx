import { useState } from 'react';

interface Props {
  initial?: { codigo: string; nombre: string; activa: boolean };
  onSubmit: (data: { codigo: string; nombre: string; activa: boolean }) => void;
  onCancel: () => void;
}

export function PrendaForm({ initial, onSubmit, onCancel }: Props) {
  const [codigo, setCodigo] = useState(initial?.codigo ?? '');
  const [nombre, setNombre] = useState(initial?.nombre ?? '');
  const [activa, setActiva] = useState(initial?.activa ?? true);

  const canSubmit = codigo.trim().length >= 3 && nombre.trim().length >= 3;

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (canSubmit) onSubmit({ codigo: codigo.trim().toUpperCase(), nombre: nombre.trim(), activa }); }} className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5 max-w-120">
      <h3 className="font-bold">{initial ? 'Editar prenda' : 'Nueva prenda'}</h3>
      <div>
        <label className="block text-[13px] font-semibold mb-1">Código</label>
        <input value={codigo} onChange={(e) => setCodigo(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-[13px] font-mono" placeholder="POL-003" />
      </div>
      <div>
        <label className="block text-[13px] font-semibold mb-1">Nombre</label>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-[13px]" placeholder="Polo Cuello Redondo M/C" />
      </div>
      <label className="flex items-center gap-2 text-[13px]">
        <input type="checkbox" checked={activa} onChange={(e) => setActiva(e.target.checked)} /> Activa
      </label>
      <div className="flex gap-2">
        <button disabled={!canSubmit} type="submit" className="h-10 px-5 rounded-lg bg-[#1E3A5F] text-white text-[13px] font-semibold disabled:opacity-50">Guardar</button>
        <button type="button" onClick={onCancel} className="h-10 px-4 rounded-lg border border-[#E2E8F0] text-[13px]">Cancelar</button>
      </div>
    </form>
  );
}
