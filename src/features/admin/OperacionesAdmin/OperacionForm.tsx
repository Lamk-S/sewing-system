import { useState } from 'react';

interface PrendaOption {
  id: number;
  codigo: string;
  nombre: string;
}

interface Props {
  prendas: PrendaOption[];
  onSubmit: (data: { prenda_id: number; nombre: string; precio: number; minutos: number }) => void;
  onCancel: () => void;
}

export function OperacionForm({ prendas, onSubmit, onCancel }: Props) {
  const [prendaId, setPrendaId] = useState<number | ''>('');
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [minutos, setMinutos] = useState('');

  const canSubmit = prendaId !== '' && nombre.trim().length >= 3 && Number(precio) > 0 && Number(minutos) > 0;

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 max-w-130">
      <h2 className="text-[16px] font-bold mb-4">Nueva operación</h2>
      <form onSubmit={(e) => { e.preventDefault(); if (canSubmit) onSubmit({ prenda_id: Number(prendaId), nombre: nombre.trim(), precio: Number(precio), minutos: Number(minutos) }); }} className="space-y-4">
        <div>
          <label className="block text-[13px] font-semibold mb-1">Prenda</label>
          <select value={prendaId} onChange={(e) => setPrendaId(e.target.value ? Number(e.target.value) : '')} className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-[13px] focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 outline-none">
            <option value="">Selecciona prenda</option>
            {prendas.map((p) => <option key={p.id} value={p.id}>{p.codigo} · {p.nombre}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[13px] font-semibold mb-1">Nombre</label>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Pegar Mangas" className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-[13px] focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 outline-none" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[13px] font-semibold mb-1">Precio por pieza</label>
            <input type="number" step="0.01" value={precio} onChange={(e) => setPrecio(e.target.value)} placeholder="0.10" className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-[13px] font-mono outline-none focus:border-[#1E3A5F]" />
          </div>
          <div>
            <label className="block text-[13px] font-semibold mb-1">Minutos</label>
            <input type="number" value={minutos} onChange={(e) => setMinutos(e.target.value)} placeholder="1.5" className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-[13px] font-mono outline-none focus:border-[#1E3A5F]" />
          </div>
        </div>
        <div className="flex gap-2 pt-2">
          <button disabled={!canSubmit} type="submit" className="h-10 px-5 rounded-lg bg-[#1E3A5F] text-white text-[13px] font-semibold disabled:opacity-50 hover:bg-[#2B4F7E]">Crear operación</button>
          <button type="button" onClick={onCancel} className="h-10 px-5 rounded-lg border border-[#E2E8F0] bg-white text-[13px]">Cancelar</button>
        </div>
      </form>
    </div>
  );
}
