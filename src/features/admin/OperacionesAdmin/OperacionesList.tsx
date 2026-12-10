import { useState } from 'react';
import { AdminTable, AdminTableRow, AdminTableCell } from '../../../shared/components/ui/AdminTable';

interface Operacion {
  id: number;
  nombre: string;
  precio: number;
  minutos: number;
  ppm: number;
  estado: 'Activa' | 'Inactiva';
}

interface Prenda {
  codigo: string;
  nombre: string;
  count: number;
  hasOps: boolean;
}

interface Props {
  prendas: Prenda[];
  operaciones: Operacion[];
  selectedPrenda: string;
  onSelectPrenda: (codigo: string) => void;
  onEdit: (id: number) => void;
  onToggle: (id: number) => void;
  onNew: () => void;
}

export function OperacionesList({ prendas, operaciones, selectedPrenda, onSelectPrenda, onEdit, onToggle, onNew }: Props) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editPrecio, setEditPrecio] = useState('');
  const [editMin, setEditMin] = useState('');

  const selected = prendas.find((p) => p.codigo === selectedPrenda);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight">Operaciones</h1>
          <p className="text-[13px] text-[#475569] mt-1">Cada operación pertenece a una prenda y tiene un precio fijo por pieza.</p>
        </div>
        <button onClick={onNew} className="h-9 px-4 rounded-lg bg-[#1E3A5F] text-white text-[13px] font-semibold hover:bg-[#2B4F7E]">+ Nueva operación</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
        <div>
          <h2 className="text-[13px] font-bold mb-2">Prenda</h2>
          <div className="rounded-xl border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0] overflow-hidden">
            {prendas.map((p) => (
              <button
                key={p.codigo}
                onClick={() => onSelectPrenda(p.codigo)}
                className={`w-full text-left px-4 py-3 flex items-start justify-between gap-2 hover:bg-[#F8FAFC] ${selectedPrenda === p.codigo ? 'bg-[#E1E9F3]' : ''}`}
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-[#5A6478]">{p.codigo}</p>
                  <p className="text-[13px] font-medium leading-tight text-[#0F172A] truncate">{p.nombre}</p>
                </div>
                <div className="shrink-0 flex items-center gap-2">
                  {!p.hasOps && <span className="text-[10px] px-1.5 py-0.5 rounded border border-dashed border-[#B45309] bg-[#FFFBEB] text-[#78350F]">Sin operaciones</span>}
                  <span className="text-[12px] font-mono text-[#5A6478]">{p.count}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div>
          {selected && (
            <>
              <div className="flex items-center justify-between border-b-2 border-[#0F172A] pb-2 mb-3">
                <h3 className="text-[14px] font-semibold">{selected.nombre} {selected.codigo}</h3>
                <span className="text-[12px] text-[#5A6478]">{operaciones.length} operaciones · {operaciones.filter((o) => o.estado === 'Activa').length} activas</span>
              </div>

              <AdminTable columns={[
                { key: 'op', label: 'Operación' },
                { key: 'precio', label: 'Precio por pieza' },
                { key: 'min', label: 'Minutos' },
                { key: 'ppm', label: '$ por minuto' },
                { key: 'estado', label: 'Estado' },
                { key: 'acc', label: '' },
              ]}>
                {operaciones.map((op) => (
                  <AdminTableRow key={op.id}>
                    <AdminTableCell className="font-medium">{op.nombre}</AdminTableCell>
                    <AdminTableCell mono>
                      {editingId === op.id ? (
                        <input value={editPrecio} onChange={(e) => setEditPrecio(e.target.value)} className="w-20 h-8 px-2 rounded border border-[#1E3A5F] text-[13px]" />
                      ) : (
                        `$${op.precio.toFixed(2)}`
                      )}
                    </AdminTableCell>
                    <AdminTableCell mono>
                      {editingId === op.id ? (
                        <input value={editMin} onChange={(e) => setEditMin(e.target.value)} className="w-14 h-8 px-2 rounded border border-[#1E3A5F] text-[13px]" />
                      ) : (
                        op.minutos.toString()
                      )}
                    </AdminTableCell>
                    <AdminTableCell mono>${op.ppm.toFixed(2)}</AdminTableCell>
                    <AdminTableCell>
                      {op.estado === 'Activa' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full border border-[#047857]/20 bg-[#D1FAE5] text-[11px] text-[#065F46]">✓ Activa</span>
                      ) : (
                        <span className="inline-flex px-2 py-1 rounded-full border border-dashed border-[#94A3B8] text-[11px] text-[#475569]">Inactiva</span>
                      )}
                    </AdminTableCell>
                    <AdminTableCell>
                      {editingId === op.id ? (
                        <div className="flex gap-1">
                          <button onClick={() => setEditingId(null)} className="h-7 px-3 rounded-lg bg-[#1E3A5F] text-white text-[12px]">Guardar</button>
                          <button onClick={() => setEditingId(null)} className="h-7 px-3 rounded-lg border border-[#E2E8F0] text-[12px]">Cancelar</button>
                        </div>
                      ) : (
                        <div className="flex gap-1">
                          <button onClick={() => { setEditingId(op.id); setEditPrecio(op.precio.toString()); setEditMin(op.minutos.toString()); onEdit(op.id); }} className="h-7 px-2.5 rounded-lg border border-[#E2E8F0] bg-white text-[12px] hover:bg-[#F8FAFC]">Editar</button>
                          <button onClick={() => onToggle(op.id)} className="h-7 px-2.5 rounded-lg border border-[#E2E8F0] bg-white text-[12px] hover:bg-[#F8FAFC]">{op.estado === 'Activa' ? 'Desactivar' : 'Activar'}</button>
                        </div>
                      )}
                    </AdminTableCell>
                  </AdminTableRow>
                ))}
              </AdminTable>

              <div className="mt-4 p-3 rounded-lg bg-[#F0F4F9] border border-[#E1E9F3] flex gap-2">
                <span className="text-[14px]">ⓘ</span>
                <p className="text-[12px] text-[#475569] leading-relaxed">Al guardar un precio nuevo, se aplica a los bultos que se registren desde ese momento. Una operación inactiva deja de ofrecerse a los operarios; sus registros anteriores se conservan.</p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
