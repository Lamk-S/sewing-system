import { useState } from 'react';

interface Props {
  initial?: { nombre: string; hex: string; activo: boolean };
  onSubmit: (data: { nombre: string; hex: string; activo: boolean }) => void;
  onCancel: () => void;
}

export function ColorForm({ initial, onSubmit, onCancel }: Props) {
  const [nombre, setNombre] = useState(initial?.nombre ?? '');
  const [hex, setHex] = useState(initial?.hex ?? '#000000');
  const [activo, setActivo] = useState(initial?.activo ?? true);

  const isValidHex = /^#[0-9A-Fa-f]{6}$/.test(hex);
  const canSubmit = nombre.trim().length >= 2 && isValidHex;

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (canSubmit) onSubmit({ nombre: nombre.trim(), hex: hex.toUpperCase(), activo }); }} className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5 max-w-105">
      <h3 className="font-bold">{initial ? 'Editar color' : 'Nuevo color'}</h3>
      <div>
        <label className="block text-[13px] font-semibold mb-1">Nombre</label>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-[13px]" placeholder="Azul Marino" />
      </div>
      <div>
        <label className="block text-[13px] font-semibold mb-1">Código hex</label>
        <div className="flex gap-2">
          <div className="w-10 h-10 rounded-lg border" style={{ background: isValidHex ? hex : '#fff' }} />
          <input value={hex} onChange={(e) => setHex(e.target.value)} className="flex-1 h-10 px-3 rounded-lg border border-[#E2E8F0] text-[13px] font-mono" placeholder="#000080" />
        </div>
        {!isValidHex && hex && <p className="text-[11px] text-[#B91C1C] mt-1">Formato inválido, usa # + 6 dígitos.</p>}
      </div>
      <label className="flex items-center gap-2 text-[13px]">
        <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} /> Activo
      </label>
      <div className="flex gap-2">
        <button disabled={!canSubmit} type="submit" className="h-10 px-5 rounded-lg bg-[#1E3A5F] text-white text-[13px] font-semibold disabled:opacity-50">Guardar</button>
        <button type="button" onClick={onCancel} className="h-10 px-4 rounded-lg border border-[#E2E8F0] text-[13px]">Cancelar</button>
      </div>
    </form>
  );
}
