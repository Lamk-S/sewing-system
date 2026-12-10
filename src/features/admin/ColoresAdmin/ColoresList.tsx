import { useState } from 'react';
import { Check } from 'lucide-react';

export interface Color {
  id: number;
  nombre: string;
  hex: string;
  activo: boolean;
}

interface Props {
  colores: Color[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onNew: () => void;
  onSave: (data: { id?: number; nombre: string; hex: string; activo: boolean }) => void;
}

function ColorEditor({ color, onSave, onCancel }: { color: Color | null; onSave: Props['onSave']; onCancel?: () => void }) {
  const [nombre, setNombre] = useState(color?.nombre ?? '');
  const [hex, setHex] = useState(color?.hex ?? '#000080');
  const [activo, setActivo] = useState(color?.activo ?? true);

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 h-fit">
      <h3 className="text-[14px] font-bold mb-4">{color ? 'Editar color' : 'Nuevo color'}</h3>

      {color && (
        <div className="w-full h-16 rounded-lg border border-black/5 mb-4 flex items-center justify-center text-white font-semibold text-[14px]" style={{ background: color.hex }}>
          {color.nombre}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-[12px] font-semibold mb-1">Nombre</label>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Azul Marino" className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-[13px]" />
        </div>
        <div>
          <label className="block text-[12px] font-semibold mb-1">Código de color</label>
          <div className="flex gap-2">
            <div className="w-10 h-10 rounded-lg border border-black/10 shrink-0" style={{ background: hex }} />
            <input value={hex} onChange={(e) => setHex(e.target.value)} placeholder="#000080" className="flex-1 h-10 px-3 rounded-lg border border-[#E2E8F0] text-[13px] font-mono" />
          </div>
          <p className="mt-1 text-[11px] text-[#5A6478]">Seis dígitos, con #. Ejemplo: #000080.</p>
        </div>

        <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
          <p className="text-[11px] font-semibold mb-2">Cómo se ve en la app del operario</p>
          <div className="flex items-center gap-3">
            <div className="flex-1 h-10 rounded-lg bg-[#F6F4EE] border border-[#D6D1C2] flex items-center justify-center">
              <span className="w-6 h-6 rounded-full border border-black/10" style={{ background: hex }} />
            </div>
            <span className="text-[12px] flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: hex }} /> {nombre || 'Azul Marino'}</span>
          </div>
          <p className="mt-2 text-[11px] text-[#5A6478] leading-snug">La app siempre escribe el nombre junto al color y marca el elegido con un check, así que no depende solo del tono.</p>
        </div>

        <label className="flex items-center gap-2 text-[12px]">
          <button type="button" onClick={() => setActivo(!activo)} className={`relative w-9 h-5 rounded-full transition-colors ${activo ? 'bg-[#1E3A5F]' : 'bg-[#E2E8F0]'}`}>
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${activo ? 'left-4' : 'left-0.5'}`} />
          </button>
          Activo
        </label>

        <div className="flex gap-2 pt-2">
          <button onClick={() => onSave({ id: color?.id, nombre, hex, activo })} className="flex-1 h-10 rounded-lg bg-[#1E3A5F] text-white text-[13px] font-semibold hover:bg-[#2B4F7E]">Guardar cambios</button>
          <button onClick={onCancel} className="h-10 px-4 rounded-lg border border-[#E2E8F0] bg-white text-[13px]">Cancelar</button>
        </div>
      </div>
    </div>
  );
}

export function ColoresList({ colores, selectedId, onSelect, onNew, onSave }: Props) {
  const selected = colores.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight">Colores</h1>
          <p className="text-[13px] text-[#475569] mt-1">{colores.length} colores activos · así los ve el operario al registrar un bulto.</p>
        </div>
        <button onClick={onNew} className="h-9 px-4 rounded-lg bg-[#1E3A5F] text-white text-[13px] font-semibold hover:bg-[#2B4F7E]">+ Nuevo color</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
        <div>
          <h2 className="text-[13px] font-bold border-b-2 border-[#0F172A] pb-2 mb-3">Carta de colores</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {colores.map((c) => {
              const isSelected = selectedId === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => onSelect(c.id)}
                  className={`text-left rounded-xl border bg-white p-3 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] ${isSelected ? 'border-[#1E3A5F] ring-1 ring-[#1E3A5F]' : 'border-[#E2E8F0] hover:border-[#D6D1C2]'}`}
                >
                  <div className="w-full aspect-4/3 rounded-lg border border-black/5 mb-2 relative" style={{ background: c.hex }}>
                    {isSelected && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-lg">
                        <Check size={18} className="text-white" strokeWidth={2.5} />
                      </span>
                    )}
                    {!c.activo && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#B91C1C]" />}
                  </div>
                  <p className="text-[12px] font-semibold truncate">{c.nombre}</p>
                  <p className="text-[11px] font-mono text-[#5A6478]">{c.hex}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* key fuerza remount cuando cambia selección, evita useEffect con setState */}
        <ColorEditor key={selected?.id ?? 'new'} color={selected} onSave={onSave} />
      </div>
    </div>
  );
}
